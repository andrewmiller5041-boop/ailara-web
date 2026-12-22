import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { angle2D, measure, compareBand, session } from "../resources/camera-library/camera.mjs";

const DIR = new URL("../resources/camera-library/", import.meta.url);
const json = (f) => JSON.parse(readFileSync(new URL(f, DIR), "utf8"));
const rules = gunzipSync(readFileSync(new URL("camera-rules.jsonl.gz", DIR))).toString("utf8").trim().split("\n").map((l) => JSON.parse(l));
const lib = readFileSync(new URL("../exercise-library/exercises.jsonl", DIR), "utf8").trim().split("\n").map((l) => JSON.parse(l));
const libById = new Map(lib.map((r) => [r.id, r]));
const coverage = json("coverage.json"), metrics = json("metrics.json"), sources = json("sources.json");
const byId = new Map(rules.map((r) => [r.id, r]));

test("camera library: one record per exercise, matching the exercise library", () => {
  assert.equal(rules.length, 1096);
  assert.equal(byId.size, rules.length);
  assert.equal(coverage.records, rules.length);
  for (const r of rules) {
    const e = libById.get(r.id);
    assert.ok(e, `${r.id} is not in the exercise library`);
    assert.equal(r.name, e.name, r.id);
    assert.equal(r.review_mode, e.review_mode, r.id);
    assert.equal(r.manual_review_required, true, r.id);
  }
});

test("camera library: counts match the author's coverage file", () => {
  const tally = (f) => rules.reduce((acc, r) => { const k = f(r); acc[k] = (acc[k] || 0) + 1; return acc; }, {});
  const status = tally((r) => r.video_audit.status);
  assert.equal(status.unscreened, coverage.unscreened);
  assert.equal(rules.length - status.unscreened, coverage.sampled);
  for (const k of ["candidate_only", "excluded_variant", "uncertain_variant"]) assert.equal(status[k], coverage.new_status[k], k);
  const changes = readFileSync(new URL("changes.csv", DIR), "utf8").trim().split(/\r?\n/);
  assert.equal(changes.length - 1, coverage.changes);
});

test("camera library: nothing is claimed as validated, and no record may cue a client", () => {
  assert.equal(coverage.validated, 0);
  assert.equal(coverage.manual_review, rules.length);
  for (const r of rules) {
    assert.match(r.evidence_status, /not validated/i, r.id);
    assert.equal(r.client_cues_enabled, false, r.id);
    assert.equal(r.video_audit.manual_review_required, true, r.id);
  }
});

test("camera library: landmarks, angle codes and evidence ids all resolve", () => {
  const known = new Set(Object.values(sources).map((s) => s.id));
  for (const r of rules) {
    for (const side of ["left", "right"]) for (const [name, ix] of Object.entries(r.landmarks[side])) {
      assert.ok(Number.isInteger(ix) && ix >= 0 && ix <= 32, `${r.id} ${side} ${name}`);
      assert.equal(ix, metrics.landmarks[side][name], `${r.id} ${side} ${name} differs from the MediaPipe map`);
    }
    for (const a of r.angles) assert.ok(metrics.measures[a.code], `${r.id} uses unknown angle ${a.code}`);
    for (const id of r.evidence_ids) assert.ok(known.has(id), `${r.id} cites unknown evidence ${id}`);
    assert.ok(r.phases.length > 0 && r.phases[0].key === "p0", `${r.id} phases start at p0`);
  }
});

test("camera library: no record carries a numeric angle target", () => {
  for (const r of rules) {
    const text = JSON.stringify([r.rules, r.cue_policy, r.angle_limits]);
    assert.ok(!/\b\d+\s*(°|degrees?)\b/i.test(text), r.id);
  }
});

test("camera.mjs: angle maths and band comparison", () => {
  assert.equal(angle2D("bend", [[0, 0], [0, 5], [0, 10]], 1), 0);
  assert.equal(angle2D("included", [[0, 0], [0, 5], [5, 5]], 1), 90);
  assert.equal(angle2D("vertical", [[0, 0], [0, 10]], 1), 0);
  assert.equal(angle2D("bend", [[0, 0], [0, 0], [5, 5]], 1), null, "a zero-length segment gives no angle");
  const band = { validated: true, low: 10, high: 30, errorDeg: 5 };
  assert.equal(compareBand(22, band), "within");
  assert.equal(compareBand(34, band), "uncertain");
  assert.equal(compareBand(38, band), "above");
  assert.equal(compareBand(3, band), "below");
  assert.equal(compareBand(22, { ...band, validated: false }), "unknown");
  assert.equal(compareBand(22, null), "unknown");
});

test("camera.mjs: an occluded point gives no measurement, and the safety stop latches", () => {
  const rule = byId.get("EX0139"); // Bodyweight Squat
  const pt = (x, y) => ({ x, y, visibility: 1, occluded: false, interpolated: false });
  const points = Array.from({ length: 33 }, (_, i) => pt((i + 1) / 35, 0.1 + (i % 5) / 8));
  const config = { exerciseId: rule.id, side: "left", view: rule.view, phase: rule.focus_phase, profileId: "t", setupId: "t", maxGapMs: 120, minSegmentPx: 1, minVisibility: 0.9, dwellMs: 50, cooldownMs: 1000, validationApproved: false, bands: {} };
  const frame = (over = {}) => ({ exerciseId: rule.id, profileId: "t", setupId: "t", view: rule.view, side: "left", attemptId: "a", ms: 0, phase: "p0", stop: false, lossOfControl: false, symptoms: false, safetyClear: true, trainerPresent: true, phaseVerified: true, setupVerified: true, trackingValid: true, level: true, cameraFixed: true, sideVerified: true, subjectVerified: true, contextVisible: true, width: 1600, height: 900, points, inPlane: Object.fromEntries(rule.angles.map((a) => [a.code, true])), ...over });
  const code = rule.angles[0].code;
  assert.ok(Number.isFinite(measure(rule, frame(), config)[code]));
  const bad = points.slice();
  const ix = rule.landmarks.left[rule.angles[0].points[0].replace(/^(left|right)_/, "")];
  bad[ix] = { ...bad[ix], occluded: true };
  assert.equal(measure(rule, frame({ points: bad }), config)[code], null);
  const run = session(rule, config);
  assert.equal(run(frame()).state, "observe");
  assert.equal(run(frame({ symptoms: true, ms: 50 })).state, "stop");
  assert.equal(run(frame({ ms: 5000 })).state, "stop", "a stopped session cannot be cleared by a later frame");
  const noTrainer = session(rule, config)(frame({ trainerPresent: false }));
  assert.equal(noTrainer.state, "abstain", "no trainer means no processing");
  assert.match(session.toString(), /client_cues_enabled!==true/, "the module itself refuses client cues unless a record enables them");
});
