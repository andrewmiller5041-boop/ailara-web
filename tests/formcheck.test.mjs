import test from "node:test";
import assert from "node:assert/strict";
import { analyzeSet, findPeaks, segmentReps, repProminence, interpolate, angleAt, torsoLean, grade, scoreChecks } from "../src/formcheck/analysis.js";
import { COMPENSATIONS, PHASES } from "../src/formcheck/corrective.js";
import { set, POSES, generate, generateFront, frontPose } from "./formcheck-synth.mjs";

const status = (rep, id) => rep.checks.find((c) => c.id === id)?.status;
const find = (res, comp) => res.summary.findings.find((f) => f.comp === comp);
const ok = (res) => { assert.ok(res.ok, res.reason); return res; };

// ── numeric helpers ──────────────────────────────────────────────────────────
test("angleAt / torsoLean / grade basics", () => {
  assert.ok(Math.abs(angleAt([0, 1], [0, 0], [1, 0]) - 90) < 1e-9);
  assert.ok(Math.abs(angleAt([-1, 0], [0, 0], [1, 0]) - 180) < 1e-9);
  // y-down image coords: shoulder up-and-forward of hip, facing +x → positive lean
  assert.ok(torsoLean([0.1, 0.5], [0, 0.9], 1) > 0);
  assert.ok(torsoLean([-0.1, 0.5], [0, 0.9], 1) < 0);
  assert.ok(torsoLean([-0.1, 0.5], [0, 0.9], -1) > 0, "facing left flips the sign");
  assert.equal(grade(5, 10, 20), "pass");
  assert.equal(grade(15, 10, 20), "warn");
  assert.equal(grade(25, 10, 20), "fail");
  assert.equal(grade(170, 168, 160, "gte"), "pass");
  assert.equal(grade(NaN, 1, 2), "na");
});

test("interpolate fills gaps and edges", () => {
  assert.deepEqual(interpolate([NaN, 1, NaN, NaN, 4, NaN]), [1, 1, 2, 3, 4, 4]);
});

test("findPeaks respects prominence and spacing", () => {
  const v = [0, 1, 0, 5, 0, 5.2, 0, 1, 0];
  assert.deepEqual(findPeaks(v, 3, 1), [3, 5]);
  assert.deepEqual(findPeaks(v, 3, 3), [5], "closer peaks keep the more prominent one");
  assert.deepEqual(findPeaks([5, 4, 3, 2], 1), [], "edge samples are not peaks");
});

test("scoreChecks: n/a ignored, warn counts half", () => {
  assert.equal(scoreChecks([{ status: "pass" }, { status: "fail" }]), 50);
  assert.equal(scoreChecks([{ status: "pass" }, { status: "warn" }, { status: "na" }]), 75);
  assert.equal(scoreChecks([{ status: "na" }]), null);
});

// ── SQUAT (side) ─────────────────────────────────────────────────────────────
test("squat: good form → 3 reps, clean checks, no findings", () => {
  const res = ok(analyzeSet(set("squat", { noise: 0.002 }), "squat", { aspect: 1 }));
  assert.equal(res.summary.repCount, 3);
  for (const rep of res.reps) {
    assert.equal(status(rep, "depth"), "na", "depth is a measurement, not judged");
    assert.ok(rep.checks.find((c) => c.id === "depth").value <= 0, "a full squat measures at or below parallel");
    assert.equal(status(rep, "hips-rise"), "pass");
    assert.equal(status(rep, "bar-path"), "pass");
    assert.equal(status(rep, "heels"), "pass");
    assert.ok(rep.score >= 80, `score ${rep.score}`);
    // phase time is time spent actually moving: rest before/after the rep is not counted
    assert.ok(rep.eccSeconds > 1.0 && rep.eccSeconds < 1.5 && rep.conSeconds > 1.0 && rep.conSeconds < 1.5);
  }
  assert.equal(res.summary.findings.length, 0);
});

test("squat: shallow depth is measured and reported, but not judged", () => {
  const res = ok(analyzeSet(set("squat", { B: "shallow" }), "squat", { aspect: 1 }));
  assert.equal(res.summary.repCount, 3);
  const d = res.reps[0].checks.find((c) => c.id === "depth");
  assert.equal(d.status, "na");
  assert.ok(d.value > 0, "above parallel");
  assert.match(d.measure, /above parallel/);
  assert.equal(d.tip, undefined);
  assert.ok(!res.summary.issues.some((i) => i.id === "depth"), "not an issue");
  assert.equal(res.summary.findings.length, 0);
});

test("squat: hips shooting up first → forward-lean finding", () => {
  // Hips rise first on the way up while the torso stays rigid but tips more horizontal.
  // progress u: 1 = bottom, 0 = standing. Torso lean: 38° at bottom → 62° early in the ascent → 4° standing.
  const hipsLead = (u) => Math.max(0, 1 - 3 * (1 - u));
  const lerp = (x, y, k) => x + (y - x) * k;
  const post = (p, u) => {
    const phi = ((u >= 0.8 ? lerp(62, 38, (u - 0.8) / 0.2) : lerp(4, 62, u / 0.8)) * Math.PI) / 180;
    p.shoulder = [p.hip[0] + 0.47 * Math.sin(phi), p.hip[1] + 0.47 * Math.cos(phi)];
    p.elbow = [p.shoulder[0] - 0.03, p.shoulder[1] - 0.2];
    p.wrist = [p.shoulder[0] + 0.12, p.shoulder[1] - 0.05];
  };
  const frames = set("squat", { lag: { hip: hipsLead, knee: hipsLead }, post });
  const res = ok(analyzeSet(frames, "squat", { aspect: 1 }));
  assert.notEqual(status(res.reps[0], "hips-rise"), "pass");
  const f = find(res, "forward-lean");
  assert.ok(f, "forward-lean finding expected");
  assert.ok(COMPENSATIONS[f.comp], "finding maps to a corrective entry");
});

test("squat: heels lifting → heels-rise finding", () => {
  const A = POSES.squat.A;
  const B = { ...POSES.squat.good, heel: [-0.05, 0.12], toe: [0.2, 0.0] };
  const frames = generate({ A, B });
  const res = ok(analyzeSet(frames, "squat", { aspect: 1 }));
  assert.equal(status(res.reps[0], "heels"), "fail");
  assert.ok(find(res, "heels-rise"));
});

// ── DEADLIFT (side) ──────────────────────────────────────────────────────────
test("deadlift: good form → 3 reps, lockout passes", () => {
  const res = ok(analyzeSet(set("deadlift", { noise: 0.002, up: 2, down: 2 }), "deadlift", { aspect: 1 }));
  assert.equal(res.summary.repCount, 3);
  for (const rep of res.reps) {
    assert.equal(status(rep, "lockout"), "pass");
    assert.equal(status(rep, "bar-close"), "pass");
    assert.equal(status(rep, "overextend"), "pass");
  }
  assert.equal(res.summary.findings.length, 0);
});

test("deadlift: normal bent-knee start passes the start-position check", () => {
  const res = ok(analyzeSet(set("deadlift", { up: 2, down: 2 }), "deadlift", { aspect: 1 }));
  for (const rep of res.reps) assert.equal(status(rep, "start-position"), "pass");
});

test("deadlift: stiff-legged start (straight knees, high hips) is flagged", () => {
  const frames = generate({ A: POSES.deadlift.Astiff, B: POSES.deadlift.B, up: 2, down: 2, reps: 3 });
  const res = ok(analyzeSet(frames, "deadlift", { aspect: 1 }));
  const c = res.reps[0].checks.find((x) => x.id === "start-position");
  assert.notEqual(c.status, "pass");
  assert.ok(c.value > 125, "knee angle at the start is reported: " + c.value);
  assert.equal(c.comp, undefined, "measurement only: no compensation or cause is attached");
});

// Tracking sanity: a measurement no body could make is the tracker slipping, not the lifter.
const flipTorso = (frames, from, to) => frames.map((f, i) => {
  if (!f.lm || i < from || i >= to) return f;
  const lm = f.lm.slice();
  for (const [s, h] of [[11, 23], [12, 24]]) lm[s] = { ...lm[s], y: lm[h].y + 0.25 }; // shoulders drop below the hips
  return { ...f, lm };
});

test("tracking gate: a clip where the torso flips below the hips is not analysed", () => {
  const frames = set("squat", { up: 2, down: 2 });
  const res = analyzeSet(flipTorso(frames, 0, frames.length), "squat", { aspect: 1 });
  assert.equal(res.ok, false);
  assert.equal(res.code, "tracking");
  assert.match(res.reason, /couldn.t track your body reliably/);
  assert.ok(res.quality.tags.some((x) => x.id === "tracking" && x.level === "fail"));
  assert.ok(res.tracking.slippedReps / res.tracking.totalReps >= 0.25);
});

test("tracking gate: one slipped rep out of many is left out with a note, the rest are kept", () => {
  const frames = set("squat", { up: 2, down: 2, reps: 6 });
  const clean = ok(analyzeSet(frames, "squat", { aspect: 1 }));
  assert.equal(clean.reps.length, 6);
  assert.ok(!clean.quality.tags.some((x) => x.id === "tracking"), "a clean clip gets no tracking note");
  const r1 = clean.reps[1];
  const res = ok(analyzeSet(flipTorso(frames, r1.start, r1.end + 1), "squat", { aspect: 1 }));
  assert.equal(res.reps.length, 5, "the slipped rep is dropped");
  assert.ok(!res.reps.some((r) => r.index === 2), "and it keeps the original numbering for the rest");
  const note = res.quality.tags.find((x) => x.id === "tracking");
  assert.equal(note.level, "warn");
  assert.match(note.message, /rep 2/i);
});

test("tracking gate: a clip that fails the visibility check is also reported as a tracking failure", () => {
  const frames = set("squat", { up: 2, down: 2 }).map((f) => ({ ...f, lm: f.lm.map((p) => ({ ...p, v: 0.1 })) }));
  const res = analyzeSet(frames, "squat", { aspect: 1 });
  assert.equal(res.ok, false);
  assert.equal(res.code, "tracking");
});

test("squat heels: a lift partway down is caught, even if the heel is back down at the bottom", () => {
  const midway = (p, u) => { if (u > 0.3 && u < 0.7) p.heel = [p.heel[0], p.heel[1] + 0.09]; };
  const res = ok(analyzeSet(generate({ A: POSES.squat.A, B: POSES.squat.good, post: midway, up: 2, down: 2 }), "squat", { aspect: 1 }));
  assert.notEqual(status(res.reps[0], "heels"), "pass");
});

test("squat heels: not judged when the heel and toe are hard to see", () => {
  const frames = generate({ A: POSES.squat.A, B: { ...POSES.squat.good, heel: [-0.05, 0.12], toe: [0.2, 0.0] } });
  const hidden = frames.map((f) => (f.lm ? { ...f, lm: f.lm.map((p, i) => ([29, 30, 31, 32].includes(i) ? { ...p, v: 0.4 } : p)) } : f));
  const res = ok(analyzeSet(hidden, "squat", { aspect: 1 }));
  const c = res.reps[0].checks.find((x) => x.id === "heels");
  assert.equal(c.status, "na");
  assert.match(c.detail, /hidden/);
  assert.ok(!find(res, "heels-rise"), "never reported as a finding");
});

test("foot drift is not judged when the feet are hard to see (squat, deadlift, press)", () => {
  const hideFeet = (frames) => frames.map((f) => (f.lm ? { ...f, lm: f.lm.map((p, i) => ([27, 28, 29, 30, 31, 32].includes(i) ? { ...p, v: 0.4 } : p)) } : f));
  for (const lift of ["squat", "deadlift", "ohp"]) {
    const frames = set(lift, { up: 2, down: 2 });
    const seen = ok(analyzeSet(frames, lift, { aspect: 1 }));
    const hidden = ok(analyzeSet(hideFeet(frames), lift, { aspect: 1 }));
    assert.notEqual(status(seen.reps[0], "foot-drift"), "na", lift + ": judged when the feet are clearly visible");
    const c = hidden.reps[0].checks.find((x) => x.id === "foot-drift");
    assert.equal(c.status, "na", lift + ": skipped when the feet are half hidden");
    assert.ok(c.detail && /hidden/.test(c.detail), lift + ": says why");
    assert.ok(!hidden.summary.issues.some((i) => i.id === "foot-drift"), lift + ": never reported as an issue");
  }
});

test("foot drift: a real sideways step still fails the check after loosening", () => {
  for (const lift of ["squat", "deadlift", "ohp"]) {
    const frames = set(lift, { up: 2, down: 2 }).map((f, i, all) => {
      if (!f.lm) return f;
      const shift = 0.35 * (i / all.length); // the whole stance walks sideways during the set
      return { ...f, lm: f.lm.map((p, k) => ([27, 28, 29, 30, 31, 32].includes(k) ? { ...p, x: p.x + shift } : p)) };
    });
    const res = ok(analyzeSet(frames, lift, { aspect: 1 }));
    assert.ok(res.reps.some((r) => status(r, "foot-drift") !== "pass"), lift + ": a large slide is still flagged");
  }
});

test("deadlift variant: Romanian skips the two floor-pull checks, conventional keeps them", () => {
  const frames = generate({ A: POSES.deadlift.Astiff, B: POSES.deadlift.B, up: 2, down: 2, reps: 3 });
  const conv = ok(analyzeSet(frames, "deadlift", { aspect: 1 }));
  const rdl = ok(analyzeSet(frames, "deadlift", { aspect: 1, variant: "romanian" }));
  assert.equal(conv.variant, "conventional", "default variant is reported");
  assert.equal(rdl.variant, "romanian");
  assert.notEqual(status(conv.reps[0], "start-position"), "pass", "the stiff-legged start is flagged as a conventional pull");
  for (const id of ["start-position", "hips-shoot"]) {
    const c = rdl.reps[0].checks.find((x) => x.id === id);
    assert.equal(c.status, "na", id + " is skipped for a Romanian deadlift");
    assert.ok(c.detail && !c.tip, id + " explains why and gives no coaching tip");
  }
  assert.ok(!rdl.summary.issues.some((i) => i.id === "start-position" || i.id === "hips-shoot"));
  // the other checks are unchanged
  for (const id of ["bar-close", "lockout", "overextend", "tempo", "foot-drift"]) {
    assert.equal(status(rdl.reps[0], id), status(conv.reps[0], id), id);
  }
});

test("deadlift variant: unknown or missing variant falls back to the default; other lifts report none", () => {
  const frames = set("deadlift", { up: 2, down: 2 });
  assert.equal(ok(analyzeSet(frames, "deadlift", { aspect: 1, variant: "sumo-plus" })).variant, "conventional");
  assert.equal(ok(analyzeSet(set("squat", { up: 2, down: 2 }), "squat", { aspect: 1, variant: "romanian" })).variant, null);
});

test("deadlift: hips shooting up before the bar moves", () => {
  const frames = set("deadlift", {
    up: 2, down: 2,
    lag: { hip: (u) => Math.min(1, u * 3), knee: (u) => Math.min(1, u * 3), shoulder: (u) => u * 0.6, elbow: (u) => u * 0.6 },
  });
  const res = ok(analyzeSet(frames, "deadlift", { aspect: 1 }));
  assert.notEqual(status(res.reps[0], "hips-shoot"), "pass");
});

test("deadlift: leaning back at lockout → low-back-arch finding", () => {
  const res = ok(analyzeSet(set("deadlift", { B: "Bback", up: 2, down: 2 }), "deadlift", { aspect: 1 }));
  assert.notEqual(status(res.reps[0], "overextend"), "pass");
  assert.ok(find(res, "low-back-arch"));
});

// ── BENCH (side) ─────────────────────────────────────────────────────────────
test("bench: good form → reps found, ROM + lockout pass", () => {
  const res = ok(analyzeSet(set("bench", { noise: 0.002, up: 1.4, down: 2 }), "bench", { aspect: 1 }));
  assert.equal(res.summary.repCount, 3);
  for (const rep of res.reps) {
    assert.equal(status(rep, "rom"), "pass");
    assert.equal(status(rep, "lockout"), "pass");
    assert.equal(status(rep, "forearm"), "pass");
    assert.equal(status(rep, "tempo"), "na", "tempo is a measurement, not judged");
  }
});

test("bench: a dive-bombed descent shows a short lowering time but is not judged", () => {
  const slow = ok(analyzeSet(set("bench", { up: 1.4, down: 2 }), "bench", { aspect: 1 }));
  const fast = ok(analyzeSet(set("bench", { up: 1.4, down: 0.2 }), "bench", { aspect: 1 }));
  const t = (r) => r.reps[0].checks.find((c) => c.id === "tempo");
  assert.equal(t(fast).status, "na");
  assert.ok(t(fast).value < t(slow).value);
  assert.match(t(fast).measure, / s$/);
});

test("bench: short range of motion is flagged", () => {
  const frames = generate({ A: POSES.bench.Ashort, B: POSES.bench.B, up: 1.4, down: 2 });
  const res = ok(analyzeSet(frames, "bench", { aspect: 1 }));
  assert.notEqual(status(res.reps[0], "rom"), "pass");
});

// ── short-range reps ─────────────────────────────────────────────────────────
// A signal of humps (anchor "max"), 30 samples each, with the given heights.
const humps = (heights) => [
  ...Array(15).fill(0),
  ...heights.flatMap((h) => Array.from({ length: 30 }, (_, i) => h * Math.sin((Math.PI * i) / 30))),
  ...Array(15).fill(0),
];
const countReps = (heights, minProm = 0.5) => {
  const sig = humps(heights);
  return segmentReps(sig, "max", repProminence(sig, "max", minProm, 10), 10).length;
};

test("a set of short-range reps is counted, not dropped", () => {
  const sig = humps(Array(6).fill(0.3));
  assert.equal(segmentReps(sig, "max", 0.5, 10).length, 0, "the fixed limit saw no reps at all");
  assert.equal(countReps(Array(6).fill(0.3)), 6);
  assert.equal(countReps([1.0, 0.3, 0.3, 0.3, 0.3, 0.3]), 6, "one full rep does not hide the short ones");
});

test("a bump much smaller than the set's reps is still ignored", () => {
  assert.equal(countReps([1.2, 1.2, 0.25, 1.2, 1.2]), 4);
});

test("the rep limit only comes down, never below its floor, and not for a stray blip", () => {
  const prom = (h) => repProminence(humps(h), "max", 0.5, 10);
  assert.equal(prom([5, 5, 5]), 0.5, "never stricter than the lift's own limit");
  assert.ok(Math.abs(prom([0.25, 0.25, 0.25]) - 0.2) < 1e-9, "floor");
  assert.equal(prom([0.3]), 0.5, "one small bump is not a set");
  assert.equal(prom([0.3, 0.3]), 0.5);
  assert.equal(countReps([0.1, 0.1, 0.1, 0.1]), 0, "jitter below the floor is not a rep");
});

test("a quarter-depth squat set is counted", () => {
  const { A, good } = POSES.squat;
  const quarter = Object.fromEntries(Object.keys(A).map((k) => [k, [A[k][0] + 0.3 * (good[k][0] - A[k][0]), A[k][1] + 0.3 * (good[k][1] - A[k][1])]]));
  const res = ok(analyzeSet(generate({ A, B: quarter }), "squat", { aspect: 1 }));
  assert.equal(res.summary.repCount, 3);
});

// ── OVERHEAD PRESS (side) ────────────────────────────────────────────────────
test("ohp: lifting the weights to the shoulders is not a press rep, a short press overhead is", () => {
  const { A, B } = POSES.ohp;
  const hands = (y) => ({ ...A, wrist: [A.wrist[0], y], elbow: [A.elbow[0], (y + A.elbow[1]) / 2] });
  const pickup = analyzeSet(generate({ A: hands(0.95), B: hands(1.38) }), "ohp", { aspect: 1 }); // hips up to just under the shoulders
  assert.equal(pickup.ok, false);
  assert.match(pickup.reason, /No .* reps detected/);
  const short = ok(analyzeSet(generate({ A, B: hands(1.68) }), "ohp", { aspect: 1 })); // stops well short of lockout
  assert.equal(short.summary.repCount, 3);
  const full = ok(analyzeSet(generate({ A, B }), "ohp", { aspect: 1 }));
  assert.equal(full.summary.repCount, 3);
});

test("ohp: good strict press", () => {
  const res = ok(analyzeSet(set("ohp", { noise: 0.002, up: 1.2, down: 1.6 }), "ohp", { aspect: 1 }));
  assert.equal(res.summary.repCount, 3);
  for (const rep of res.reps) {
    assert.equal(status(rep, "lockout"), "pass");
    assert.equal(status(rep, "stack"), "pass");
    assert.equal(status(rep, "lean"), "pass");
  }
  assert.equal(res.summary.findings.length, 0);
});

test("ohp: leaning back at lockout → low-back-arch finding", () => {
  const res = ok(analyzeSet(set("ohp", { B: "Bback", up: 1.2, down: 1.6 }), "ohp", { aspect: 1 }));
  assert.notEqual(status(res.reps[0], "lean"), "pass");
  assert.ok(find(res, "low-back-arch"));
});

test("ohp: bar forward of midfoot at lockout → arms-fall-forward finding", () => {
  const B = { ...POSES.ohp.B, wrist: [0.55, 1.95], elbow: [0.3, 1.69] };
  const res = ok(analyzeSet(generate({ A: POSES.ohp.A, B, up: 1.2, down: 1.6 }), "ohp", { aspect: 1 }));
  assert.equal(status(res.reps[0], "stack"), "fail");
  assert.ok(find(res, "arms-fall-forward"));
});

// ── geometry / robustness ────────────────────────────────────────────────────
test("facing left works the same as facing right", () => {
  const frames = set("squat");
  const mirrored = frames.map((f) => ({ t: f.t, lm: f.lm.map((p) => ({ ...p, x: 1 - p.x })) }));
  const res = ok(analyzeSet(mirrored, "squat", { aspect: 1 }));
  assert.equal(res.dir, -1);
  assert.equal(res.summary.repCount, 3);
  const depth = res.reps[0].checks.find((c) => c.id === "depth");
  assert.equal(depth.status, "na");
  assert.ok(depth.value <= 0, "depth reads the same when filmed from the other side");
  assert.equal(res.summary.findings.length, 0);
});

test("dropped frames are interpolated", () => {
  const frames = set("squat", { missing: (i) => i % 7 === 3 });
  const res = ok(analyzeSet(frames, "squat", { aspect: 1 }));
  assert.equal(res.summary.repCount, 3);
});

test("body mostly out of frame → clear message, no crash", () => {
  const frames = set("squat", { missing: (i) => i % 5 !== 0 });
  const res = analyzeSet(frames, "squat", { aspect: 1 });
  assert.equal(res.ok, false);
  assert.match(res.reason, /whole body/i);
});

test("tiny figure → asks to move closer", () => {
  const frames = set("squat", { K: 0.03 });
  const res = analyzeSet(frames, "squat", { aspect: 1 });
  assert.equal(res.ok, false);
  assert.match(res.reason, /closer/i);
});

test("no movement → no reps detected", () => {
  const A = POSES.squat.A;
  const res = analyzeSet(generate({ A, B: A }), "squat", { aspect: 1 });
  assert.equal(res.ok, false);
  assert.match(res.reason, /No squat reps/i);
});

test("unknown lift and too-short clip are rejected", () => {
  assert.equal(analyzeSet(set("squat"), "curl").ok, false);
  assert.equal(analyzeSet(set("squat").slice(0, 4), "squat").ok, false);
});

test("bar speed: m/s only when height is known; velocity loss across reps", () => {
  const frames = set("ohp", { up: 1.2, down: 1.6 });
  const noH = ok(analyzeSet(frames, "ohp", { aspect: 1 }));
  assert.equal(noH.reps[0].velMps, null);
  const withH = ok(analyzeSet(frames, "ohp", { aspect: 1, heightCm: 178 }));
  assert.ok(withH.reps[0].velMps > 0.1 && withH.reps[0].velMps < 1.5, `m/s ${withH.reps[0].velMps}`);
});

// ── FRONT VIEW: imbalances ───────────────────────────────────────────────────
const front = (lift, a, b, extra = {}) => generateFront({ A: a, B: b, ...extra });
const standing = frontPose();

test("front squat: clean → no findings", () => {
  const bottom = frontPose({ hipY: 0.42, kneeY: 0.45, kneeX: 0.2 });
  const res = ok(analyzeSet(front("squat", standing, bottom, { noise: 0.001 }), "squat", { view: "front", aspect: 1 }));
  assert.equal(res.view, "front");
  assert.equal(res.summary.repCount, 3);
  assert.equal(res.summary.findings.length, 0, JSON.stringify(res.summary.findings));
});

test("front foot drift: not judged when the feet are hard to see, and a real slide still fails", () => {
  const bottom = frontPose({ hipY: 0.42, kneeY: 0.45, kneeX: 0.2 });
  const frames = front("squat", standing, bottom, { noise: 0.001 });
  const FEET = [27, 28, 29, 30, 31, 32];
  const clear = ok(analyzeSet(frames, "squat", { view: "front", aspect: 1 }));
  assert.equal(clear.reps[0].checks.find((c) => c.id === "foot-drift").status, "pass", "planted feet pass");
  const hidden = ok(analyzeSet(frames.map((f) => ({ ...f, lm: f.lm.map((p, i) => (FEET.includes(i) ? { ...p, v: 0.4 } : p)) })), "squat", { view: "front", aspect: 1 }));
  const na = hidden.reps[0].checks.find((c) => c.id === "foot-drift");
  assert.equal(na.status, "na");
  assert.match(na.detail, /hidden/);
  assert.ok(!hidden.summary.issues.some((i) => i.id === "foot-drift"), "never reported as an issue");
  const slide = frames.map((f, i) => ({ ...f, lm: f.lm.map((p, k) => (FEET.includes(k) ? { ...p, x: p.x + 0.35 * (i / frames.length) } : p)) }));
  const slid = ok(analyzeSet(slide, "squat", { view: "front", aspect: 1 }));
  assert.ok(slid.reps.some((r) => r.checks.find((c) => c.id === "foot-drift").status !== "pass"), "a large slide is still flagged");
});

test("front squat: knees caving in → knees-in finding", () => {
  const bottom = frontPose({ hipY: 0.42, kneeY: 0.45, kneeX: -0.02 });
  const res = ok(analyzeSet(front("squat", standing, bottom), "squat", { view: "front", aspect: 1 }));
  assert.equal(status(res.reps[0], "knees-in"), "fail");
  const f = find(res, "knees-in");
  assert.ok(f && f.severity === "fail");
});

test("front squat: asymmetric weight shift → hip-shift finding names the direction", () => {
  const bottom = frontPose({ hipY: 0.42, kneeY: 0.45, kneeX: 0.2, shiftX: 0.12 }); // about 0.6 of a hip-width, past the loosened limit
  const res = ok(analyzeSet(front("squat", standing, bottom), "squat", { view: "front", aspect: 1 }));
  assert.equal(status(res.reps[0], "hip-shift"), "fail");
  const f = find(res, "hip-shift");
  assert.ok(f);
  assert.match(f.evidence[0].detail, /right of the frame/);
});

test("front tilt limits: ordinary tilt passes, a big one still fails, the press has its own shoulder limit", () => {
  const bottom = (o) => frontPose({ hipY: 0.42, kneeY: 0.45, kneeX: 0.2, ...o });
  const hips = (o) => ok(analyzeSet(front("squat", standing, bottom(o)), "squat", { view: "front", aspect: 1 })).reps[0].checks.find((c) => c.id === "uneven-hips");
  assert.equal(hips({ hipTilt: 0.015 }).status, "pass", "a tilt of about 8 degrees is ordinary");
  assert.equal(hips({ hipTilt: 0.08 }).status, "fail", "a tilt of about 39 degrees is not");
  const sh = (o) => ok(analyzeSet(front("squat", standing, bottom(o)), "squat", { view: "front", aspect: 1 })).reps[0].checks.find((c) => c.id === "uneven-shoulders");
  assert.equal(sh({ shoulderTilt: 0.02 }).status, "pass");
  assert.equal(sh({ shoulderTilt: 0.1 }).status, "fail");
});

test("front squat: one hip dropping → uneven-hips finding", () => {
  const bottom = frontPose({ hipY: 0.42, kneeY: 0.45, kneeX: 0.2, hipTilt: 0.03 });
  const res = ok(analyzeSet(front("squat", standing, bottom), "squat", { view: "front", aspect: 1 }));
  assert.notEqual(status(res.reps[0], "uneven-hips"), "pass");
  assert.ok(find(res, "uneven-hips"));
});

test("front ohp: one arm finishing lower → uneven-lockout finding", () => {
  const rack = frontPose({ wristLY: 1.45, wristRY: 1.45, wristX: 0.15, elbowY: 1.18 });
  const top = frontPose({ wristLY: 1.95, wristRY: 1.8, wristX: 0.1, elbowY: 1.69 });
  const res = ok(analyzeSet(front("ohp", rack, top, { up: 1.2, down: 1.6 }), "ohp", { view: "front", aspect: 1 }));
  assert.equal(status(res.reps[0], "uneven-lockout"), "fail");
  assert.match(find(res, "uneven-lockout").evidence[0].detail, /right side finished higher|left side finished higher/);
});

test("front ohp: level press → no findings", () => {
  const rack = frontPose({ wristLY: 1.45, wristRY: 1.45, wristX: 0.15, elbowY: 1.18 });
  const top = frontPose({ wristLY: 1.95, wristRY: 1.95, wristX: 0.1, elbowY: 1.69 });
  const res = ok(analyzeSet(front("ohp", rack, top, { up: 1.2, down: 1.6 }), "ohp", { view: "front", aspect: 1 }));
  assert.equal(res.summary.findings.length, 0, JSON.stringify(res.summary.findings));
});

test("front view is refused for bench (side only)", () => {
  const res = analyzeSet(front("bench", standing, standing), "bench", { view: "front" });
  assert.equal(res.ok, false);
  assert.match(res.reason, /side/i);
});

// ── corrective knowledge base integrity ──────────────────────────────────────
test("every compensation referenced by a check exists and has a complete plan + sources", () => {
  assert.deepEqual(PHASES.map((p) => p.id), ["inhibit", "lengthen", "activate", "integrate"]);
  for (const [id, c] of Object.entries(COMPENSATIONS)) {
    for (const ph of PHASES) assert.ok(c.plan[ph.id]?.length, `${id} missing ${ph.id}`);
    assert.ok(c.sources.length && c.sources.every((s) => /^https:\/\/(www|blog|magazine)\.nasm\.org\//.test(s.url)), `${id} sources`);
    assert.ok(c.meaning && c.name && ["side", "front"].includes(c.view), id);
    if (!c.overactive.length) assert.ok(c.note, `${id}: generic entries must carry an explanatory note`);
  }
});

test("rear view: left and right are the lifter's own, seen from behind", () => {
  // The synthetic "L" side sits on the right of the picture, which from behind is the lifter's right.
  const shifted = frontPose({ hipY: 0.42, kneeY: 0.45, kneeX: 0.2, shiftX: 0.12 });
  const frames = front("squat", standing, shifted);
  const rear = ok(analyzeSet(frames, "squat", { view: "front", rear: true, aspect: 1 }));
  assert.equal(rear.rear, true);
  assert.match(rear.reps[0].checks.find((c) => c.id === "hip-shift").detail, /toward your right/);
  assert.equal(rear.series.side.L.hip.x[0] < rear.series.side.R.hip.x[0], true, "left is on the left of the picture");
  const facing = ok(analyzeSet(frames, "squat", { view: "front", aspect: 1 }));
  assert.equal(facing.rear, false);
  assert.match(facing.reps[0].checks.find((c) => c.id === "hip-shift").detail, /toward the right of the frame/);
});
