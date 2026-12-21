// Dimensions, phase markers, new checks (tempo, stand-up, foot drift, trunk sway, pace) and the quality gate.
import test from "node:test";
import assert from "node:assert/strict";
import { analyzeSet, summarize } from "../src/formcheck/analysis.js";
import { assessQuality } from "../src/formcheck/quality.js";
import { buildSeries } from "../src/formcheck/analysis.js";
import { ALL_CHECK_LINKS, CHECK_DIM, CHECK_PHASE, DIMENSIONS, LIMITS_2D } from "../src/formcheck/config.js";
import { set, generate, POSES, generateFront, frontPose } from "./formcheck-synth.mjs";

const statusOf = (res, id, rep = 0) => res.reps[rep].checks.find((c) => c.id === id)?.status;
const ok = (frames, lift, opts = {}) => { const r = analyzeSet(frames, lift, { aspect: 1, ...opts }); assert.ok(r.ok, r.reason); return r; };

test("every check link has a dimension and a phase, and every dimension is defined", () => {
  const dims = new Set(DIMENSIONS.map((d) => d.id));
  assert.equal(DIMENSIONS.length, 6);
  for (const l of ALL_CHECK_LINKS) {
    assert.ok(dims.has(CHECK_DIM[l]), `${l} has no valid dimension`);
    assert.ok(["ecc", "con", "all"].includes(CHECK_PHASE[l]), `${l} has no valid phase`);
  }
  assert.equal(Object.keys(CHECK_DIM).length, ALL_CHECK_LINKS.length);
  assert.equal(Object.keys(CHECK_PHASE).length, ALL_CHECK_LINKS.length);
});

test("results carry the six dimensions; symmetry is unmeasured from the side", () => {
  const r = ok(set("squat"), "squat");
  assert.deepEqual(r.summary.dimensions.map((d) => d.id), DIMENSIONS.map((d) => d.id));
  const sym = r.summary.dimensions.find((d) => d.id === "symmetry");
  assert.equal(sym.measured, false);
  assert.equal(sym.score, null);
  for (const id of ["alignment", "stability", "tempo", "completeness"]) assert.equal(r.summary.dimensions.find((d) => d.id === id).score, 100);
  assert.ok(LIMITS_2D.length >= 3 && LIMITS_2D.every((t) => !t.includes("\u2014")));
});

test("front view measures symmetry and stability", () => {
  const frames = generateFront({ A: frontPose(), B: frontPose({ hipY: 0.42, kneeY: 0.45, kneeX: 0.2 }) });
  const r = ok(frames, "squat", { view: "front" });
  const d = Object.fromEntries(r.summary.dimensions.map((x) => [x.id, x]));
  assert.equal(d.symmetry.measured, true);
  assert.equal(d.stability.measured, true);
  assert.equal(statusOf(r, "trunk-sway"), "pass");
  assert.equal(statusOf(r, "foot-drift"), "pass");
});

test("squat descent time is shown as a measurement, never judged", () => {
  // for squat, "up" in the generator is the descent
  const slow = ok(set("squat", { up: 2, down: 1.5 }), "squat");
  const fast = ok(set("squat", { up: 0.3, down: 1.5 }), "squat");
  for (const r of [slow, fast]) {
    assert.equal(statusOf(r, "tempo"), "na");
    assert.ok(!r.reps[0].phases.ecc.flagged.includes("tempo"));
    assert.ok(!r.summary.issues.some((i) => i.id === "tempo"));
  }
  const tempo = (r) => r.reps[0].checks.find((c) => c.id === "tempo");
  assert.ok(tempo(fast).value < tempo(slow).value, "the measured time still tells fast from slow");
  assert.match(tempo(slow).measure, /^\d+\.\d s$/);
  assert.equal(tempo(slow).tip, undefined, "no advice is attached to a measurement");
});

test("a half stand-up at the top is flagged as incomplete", () => {
  const P = POSES.squat;
  const half = { ...P.A, hip: [0, 0.75], knee: [0.12, 0.45], shoulder: [0.05, 1.18] }; // never fully stands
  const r = ok(generate({ A: half, B: P.good }), "squat");
  assert.notEqual(statusOf(r, "stand"), "pass");
});

test("a sliding foot is a stability problem", () => {
  const post = (p, u) => { for (const k of ["ankle", "heel", "toe"]) p[k] = [p[k][0] + 0.25 * u, p[k][1]]; };
  const r = ok(generate({ A: POSES.squat.A, B: POSES.squat.good, post }), "squat");
  assert.equal(statusOf(r, "foot-drift"), "fail");
  assert.ok(r.summary.dimensions.find((d) => d.id === "stability").score < 100);
});

test("rep pace consistency is a set-level tempo check", () => {
  const rep = (sec) => ({ totalSeconds: sec, eccSeconds: sec / 2, conSeconds: sec / 2, velTorsoPerS: 1, score: 100, checks: [] });
  assert.equal(summarize([rep(3), rep(3), rep(3.1)], "Squat").setChecks[0].status, "pass");
  assert.equal(summarize([rep(2), rep(5), rep(2), rep(5)], "Squat").setChecks[0].status, "fail");
  assert.equal(summarize([rep(2), rep(4)], "Squat").setChecks.length, 0); // needs 3+ reps
});

test("flagged phases are marked per rep (temporal grounding)", () => {
  const P = POSES.squat;
  const half = { ...P.A, hip: [0, 0.75], knee: [0.12, 0.45], shoulder: [0.05, 1.18] }; // never fully stands
  const r = ok(generate({ A: half, B: P.good }), "squat");
  const ph = r.reps[0].phases;
  assert.equal(ph.con.status !== "pass", true);
  assert.ok(ph.con.flagged.includes("stand"));
  assert.ok(ph.ecc.tTo > ph.ecc.tFrom && ph.con.tFrom >= ph.ecc.tTo - 1e-9);
});

// ── quality gate ──────────────────────────────────────────────────────────────
const withLuma = (frames, v) => frames.map((f) => ({ ...f, luma: v }));
const seriesOf = (frames) => buildSeries(frames, 1);
const tagIds = (q) => q.tags.map((t) => t.id);

test("clean synthetic clip has no quality tags", () => {
  const f = withLuma(set("squat"), 140);
  assert.deepEqual(assessQuality(f, seriesOf(f), "side").tags, []);
});

test("a dim clip is flagged for lighting but still analysed", () => {
  const dim = withLuma(set("squat"), 55);
  assert.ok(tagIds(assessQuality(dim, seriesOf(dim), "side")).includes("lighting"));
  const dark = withLuma(set("squat"), 20);
  const q = assessQuality(dark, seriesOf(dark), "side");
  assert.ok(q.tags.find((t) => t.id === "lighting").message.includes("very dark"));
  assert.equal(q.blocking, false);
  assert.equal(analyzeSet(dark, "squat", { aspect: 1 }).ok, true);
});

test("partial visibility warns; low visibility blocks", () => {
  const f = set("squat");
  const part = f.map((x, i) => (i % 4 === 0 ? { ...x, lm: null } : x)); // 25% missing -> coverage 0.75
  const q = assessQuality(part, seriesOf(part), "side");
  assert.deepEqual([tagIds(q).includes("visibility"), q.blocking], [true, false]);
  const mostly = f.map((x, i) => (i % 3 ? { ...x, lm: null } : x));
  const r = analyzeSet(mostly, "squat", { aspect: 1 });
  assert.equal(r.ok, false);
  assert.match(r.reason, /couldn't see your whole body/);
  assert.equal(r.quality.blocking, true);
});

test("a camera that is not side-on is flagged", () => {
  const front = generateFront({ A: frontPose(), B: frontPose({ hipY: 0.42, kneeY: 0.45, kneeX: 0.2 }) });
  const q = assessQuality(front, seriesOf(front), "side");
  assert.ok(tagIds(q).includes("angle"));
  const side = set("squat");
  assert.equal(tagIds(assessQuality(side, seriesOf(side), "side")).includes("angle"), false);
});

test("failure messages for no reps include quality advice", () => {
  const still = withLuma(set("squat", { reps: 0 }), 40);
  const r = analyzeSet(still, "squat", { aspect: 1 });
  assert.equal(r.ok, false);
  assert.match(r.reason, /No squat reps detected/);
  assert.match(r.reason, /dark|dim/);
});

// ── equipment tracking ────────────────────────────────────────────────────────
const withPlate = (frames, joint, r = 0.06) => frames.map((f) => ({ ...f, bar: f.lm ? { x: f.lm[joint].x, y: f.lm[joint].y, r, s: 0.9 } : null }));

test("barbell: a tracked plate becomes the bar and its size gives real speed", () => {
  const frames = withPlate(set("deadlift", { up: 2, down: 2 }), 15, 0.06);
  const r = ok(frames, "deadlift", { equipment: "barbell", plateDiameterM: 0.45 });
  assert.equal(r.bar.source, "plate");
  assert.ok(Math.abs(r.bar.mPerUnit - 0.45 / 0.12) < 1e-9); // 450 mm over a 0.12 image-height diameter
  assert.ok(r.reps[0].velMps > 0.1 && r.reps[0].velMps < 1.5);
  // a bigger plate in the same pixels means a bigger real-world scale and faster speed
  const big = ok(frames, "deadlift", { equipment: "barbell", plateDiameterM: 0.5 });
  assert.ok(big.reps[0].velMps > r.reps[0].velMps);
});

test("barbell: if the plate is not followed we fall back to the wrist and say so", () => {
  const r = ok(set("deadlift", { up: 2, down: 2 }), "deadlift", { equipment: "barbell" });
  assert.equal(r.bar.source, "wrist");
  assert.ok(r.quality.tags.some((t) => t.id === "bar"));
  const sq = ok(set("squat"), "squat", { equipment: "barbell" });
  assert.equal(sq.bar.source, "shoulder");
});

test("barbell: an unstable plate radius is rejected rather than trusted", () => {
  const frames = set("deadlift", { up: 2, down: 2 }).map((f, i) => ({ ...f, bar: f.lm ? { x: f.lm[15].x, y: f.lm[15].y, r: i % 2 ? 0.04 : 0.12, s: 0.9 } : null }));
  assert.equal(ok(frames, "deadlift", { equipment: "barbell" }).bar.source, "wrist");
});

test("dumbbell and band: the grip point from the hand landmarks is tracked", () => {
  const frames = set("ohp").map((f) => {
    if (!f.lm) return f;
    const lm = f.lm.slice();
    const w = lm[15];
    for (const k of [17, 19, 21]) lm[k] = { x: w.x + 0.01, y: w.y - 0.01, v: 0.9 }; // hand points just above the wrist
    return { ...f, lm };
  });
  for (const equipment of ["dumbbell", "band"]) {
    const r = ok(frames, "ohp", { equipment });
    assert.equal(r.bar.source, "hands");
    assert.equal(r.quality.tags.some((t) => t.id === "bar"), false);
    assert.ok(Math.abs(r.series.j.bar.y[10] - (frames[10].lm[15].y - 0.01)) < 0.02);
  }
  // no hand landmarks: stays on the wrist
  assert.equal(ok(set("ohp"), "ohp", { equipment: "dumbbell" }).bar.source, "wrist");
});

test("bodyweight does not ask for a bar", () => {
  const r = ok(set("squat"), "squat", { equipment: "bodyweight" });
  assert.equal(r.quality.tags.some((t) => t.id === "bar"), false);
});

test("front view with dumbbell or band equipment does not crash (found on real clips)", () => {
  const frames = generateFront({ A: frontPose(), B: frontPose({ hipY: 0.42, kneeY: 0.45, kneeX: 0.2 }) });
  for (const equipment of ["dumbbell", "band", "barbell", "bodyweight"]) {
    const r = ok(frames, "squat", { view: "front", equipment });
    assert.equal(r.view, "front");
  }
});

test("measurement-only mode: every compensation has plain 'observed' text and the cause claims flag is off", async () => {
  const { COMPENSATIONS } = await import("../src/formcheck/corrective.js");
  const { FEATURES } = await import("../src/formcheck/config.js");
  assert.equal(FEATURES.causeClaims, false);
  for (const [id, c] of Object.entries(COMPENSATIONS)) {
    assert.ok(typeof c.observed === "string" && c.observed.length > 15, `${id} needs observed text`);
    assert.ok(!/muscle|tight|weak|overactive|underactive|glute|tendon/i.test(c.observed), `${id}.observed must not claim a cause`);
    assert.ok(!c.observed.includes("\u2014"));
  }
});

// ── 3D world-landmark angles ─────────────────────────────────────────────────
import { angleAt3, angles3D, LM } from "../src/formcheck/geometry.js";
const world = (pts, v = 0.9) => {
  const wl = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, v }));
  for (const [name, p] of Object.entries(pts)) wl[LM.L[name]] = { x: p[0], y: p[1], z: p[2], v };
  return wl;
};

test("3D angles: right angle, standing tall, and a 45 degree hinge", () => {
  assert.ok(Math.abs(angleAt3([1, 0, 0], [0, 0, 0], [0, 1, 0]) - 90) < 1e-9);
  assert.ok(Number.isNaN(angleAt3([0, 0, 0], [0, 0, 0], [0, 1, 0])));
  const tall = angles3D(world({ shoulder: [0, -0.5, 0], hip: [0, 0, 0], knee: [0, 0.45, 0], ankle: [0, 0.9, 0] }), "L");
  assert.ok(Math.abs(tall.knee - 180) < 1e-6 && Math.abs(tall.hip - 180) < 1e-6 && tall.back < 1e-6);
  const hinge = angles3D(world({ shoulder: [0.35, -0.35, 0], hip: [0, 0, 0], knee: [0, 0.45, 0], ankle: [0, 0.9, 0] }), "L");
  assert.ok(Math.abs(hinge.back - 45) < 1e-6);
  assert.ok(Math.abs(hinge.hip - 135) < 1e-6);
});

test("3D angles ignore which way the camera faces (depth is used, not only x and y)", () => {
  // same hinge, but the trunk leans along the camera axis (z) instead of sideways (x)
  const a = angles3D(world({ shoulder: [0.35, -0.35, 0], hip: [0, 0, 0], knee: [0, 0.45, 0], ankle: [0, 0.9, 0] }), "L");
  const b = angles3D(world({ shoulder: [0, -0.35, 0.35], hip: [0, 0, 0], knee: [0, 0.45, 0], ankle: [0, 0.9, 0] }), "L");
  assert.ok(Math.abs(a.back - b.back) < 1e-6 && Math.abs(a.hip - b.hip) < 1e-6);
});

test("3D angles return null when landmarks are missing or not confident", () => {
  assert.equal(angles3D(null, "L"), null);
  assert.equal(angles3D(world({ shoulder: [0, -0.5, 0], hip: [0, 0, 0], knee: [0, 0.45, 0], ankle: [0, 0.9, 0] }, 0.2), "L"), null);
});
