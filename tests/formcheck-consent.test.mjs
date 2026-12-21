import test from "node:test";
import assert from "node:assert/strict";

// A tiny stand-in for window.storage (get / set / delete, like src/storagePolyfill.js).
const mem = new Map();
globalThis.window = {
  storage: {
    async get(k) { return mem.has(k) ? { key: k, value: mem.get(k) } : null; },
    async set(k, v) { mem.set(k, v); return { key: k, value: v }; },
    async delete(k) { const had = mem.delete(k); return { key: k, deleted: had }; },
  },
};
const { CONSENT_VERSION, CONSENT_KEY, HISTORY_KEY, CONSENT_POINTS, CONSENT_AGREE, CONSENT_NOTE, loadConsent, saveConsent, withdrawConsent } = await import("../src/formcheck/consent.js");

test("no consent until it is given; then it is remembered with its version and time", async () => {
  mem.clear();
  assert.equal(await loadConsent(), null);
  const rec = await saveConsent(new Date("2026-12-21T10:00:00Z"));
  assert.deepEqual(rec, { version: CONSENT_VERSION, analysis: true, decidedAt: "2026-12-21T10:00:00.000Z" });
  assert.deepEqual(await loadConsent(), rec);
});

test("consent given for older wording is ignored, so the person is asked again", async () => {
  mem.clear();
  mem.set(CONSENT_KEY, JSON.stringify({ version: "2025-01-v0", analysis: true, decidedAt: "2025-01-01T00:00:00Z" }));
  assert.equal(await loadConsent(), null);
});

test("a corrupt or half-filled record counts as no consent", async () => {
  for (const bad of ["not json", "{}", JSON.stringify({ version: CONSENT_VERSION }), JSON.stringify({ version: CONSENT_VERSION, analysis: false })]) {
    mem.clear(); mem.set(CONSENT_KEY, bad);
    assert.equal(await loadConsent(), null, bad);
  }
});

test("withdrawing deletes the consent and every saved set, and nothing else", async () => {
  mem.clear();
  await saveConsent();
  mem.set(HISTORY_KEY, JSON.stringify([{ id: 1 }]));
  mem.set("ailara:somethingElse", "keep");
  await withdrawConsent();
  assert.equal(await loadConsent(), null);
  assert.equal(mem.has(HISTORY_KEY), false);
  assert.equal(mem.get("ailara:somethingElse"), "keep");
});

test("the wording makes no claims the app cannot back up", () => {
  const text = [...CONSENT_POINTS.map((p) => `${p.title} ${p.body}`), CONSENT_AGREE, CONSENT_NOTE].join(" ");
  assert.doesNotMatch(text, /(to|in|on) (my|your) account/i, "no account exists to save to");
  assert.match(text, /not tied to an account/);
  assert.doesNotMatch(text, /Profile\s*(→|->)\s*Privacy/);
  assert.doesNotMatch(text, /upload(ed)? (short )?clips|trainers? review|never sold/i, "no clip upload exists");
  assert.ok(!text.includes("\u2014"), "no em dash");
  assert.match(text, /not uploaded/);
  assert.match(text, /not your profile/i);
  assert.match(text, /Withdraw|withdraw/);
});
