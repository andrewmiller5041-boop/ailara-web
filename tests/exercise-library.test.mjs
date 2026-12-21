import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const DIR = new URL("../resources/exercise-library/", import.meta.url);
const rows = readFileSync(new URL("exercises.jsonl", DIR), "utf8").trim().split("\n").map((l) => JSON.parse(l));
const ids = new Set(rows.map((r) => r.id));
const validation = JSON.parse(readFileSync(new URL("validation.json", DIR), "utf8"));

test("exercise library: 1,096 records with unique ids, matching the author's own counts", () => {
  assert.equal(rows.length, 1096);
  assert.equal(ids.size, rows.length);
  assert.equal(validation.profiles, rows.length);
  assert.equal(validation.existing_ids_preserved + validation.new_profiles, rows.length);
});

test("exercise library: the earlier edition's ids EX0001 to EX0403 are all kept", () => {
  for (let n = 1; n <= 403; n++) assert.ok(ids.has("EX" + String(n).padStart(4, "0")), "EX" + n);
  assert.equal(rows.filter((r) => r.profile_status === "retained").length, 403);
  assert.equal(rows.filter((r) => r.profile_status === "expanded").length, 693);
});

test("exercise library: parent links resolve and are not self-references", () => {
  for (const r of rows) {
    if (r.parent_id == null) continue;
    assert.ok(ids.has(r.parent_id), `${r.id} parent ${r.parent_id} is missing`);
    assert.notEqual(r.parent_id, r.id);
  }
});

test("exercise library: required fields are present", () => {
  const need = ["id", "name", "pattern", "equipment", "camera_view", "camera_observation", "abstain_if", "review_mode", "safety"];
  for (const r of rows) for (const k of need) assert.ok(typeof r[k] === "string" && r[k].length > 0, `${r.id} missing ${k}`);
  for (const r of rows) assert.ok(Array.isArray(r.aliases) && Array.isArray(r.primary_muscles), r.id);
});

test("exercise library: review modes and statuses are the documented values, and counts match", () => {
  const ok = new Set(["trainer_review", "live_coach_required", "specialist_review_only"]);
  const n = {};
  for (const r of rows) { assert.ok(ok.has(r.review_mode), `${r.id}: ${r.review_mode}`); n[r.review_mode] = (n[r.review_mode] || 0) + 1; }
  assert.deepEqual(n, validation.review_modes);
});

test("exercise library: every record is still flagged for manual review (nothing is approved)", () => {
  for (const r of rows) assert.equal(String(r.manual_review_required), "true", r.id);
});

test("exercise library: no two exercises share a name or alias", () => {
  const seen = new Map();
  for (const r of rows) for (const n of [r.name, ...r.aliases]) {
    const k = n.toLowerCase();
    assert.ok(!seen.has(k) || seen.get(k) === r.id, `"${n}" is used by ${seen.get(k)} and ${r.id}`);
    seen.set(k, r.id);
  }
});

test("exercise library: crosswalk only points at real exercises, and none are unmatched", () => {
  const lines = readFileSync(new URL("crosswalk.csv", DIR), "utf8").replace(/^\uFEFF/, "").trim().split("\n").slice(1);
  assert.ok(lines.length > 1700);
  for (const l of lines) {
    const m = l.match(/EX\d{4}/);
    assert.ok(m, `no exercise id on: ${l.slice(0, 80)}`);
    assert.ok(ids.has(m[0]), `${m[0]} in crosswalk is not in exercises.jsonl`);
  }
});
