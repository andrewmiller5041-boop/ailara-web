// Form Check: pure analysis. No DOM, no MediaPipe: takes per-frame pose
// landmarks and returns reps, joint angles, bar path, tempo and a per-rep
// checklist. Kept dependency-free so it can be unit-tested with synthetic data.
//
// Conventions
//  - Landmarks are MediaPipe Pose (33 points), normalized image coords, y DOWN.
//  - We convert to isotropic units (x scaled by aspect) so angles are not skewed.
//  - Analysis assumes a SIDE-ON camera; it uses whichever side faces the camera.
//  - The "bar" is estimated from the wrist (shoulder for squats). It is a proxy,
//    not a tracked bar. Thresholds are coaching heuristics, not medical standards.

import { LIFTS } from "./lifts.js";
import { FRONT_LIFTS, buildFrontSeries } from "./front.js";
import {
  LM, JOINTS, isNum, median, mean, interpolate, smooth, angleAt, torsoLean, fromVertical,
  P, midfootX, jointAngles, argExtreme, range, grade,
} from "./geometry.js";

import { THRESHOLDS as T } from "./config.js";

const MIN_VIS = T.pipeline.minVisibility;

// ── peak detection ───────────────────────────────────────────────────────────
/**
 * Local maxima of `v` with prominence >= minProm, at least minDist apart
 * (keeping the more prominent). Prominence follows the usual definition: peak
 * height minus the higher of the two lowest points reached before a taller
 * peak (or the edge) on each side. Edge samples are never peaks.
 */
export function findPeaks(v, minProm, minDist = 1) {
  const n = v.length;
  const cands = [];
  for (let i = 1; i < n - 1; i++) {
    // plateau-safe local max: strictly greater than the left run, >= right
    if (v[i] > v[i - 1] && v[i] >= v[i + 1]) {
      let j = i;
      while (j < n - 1 && v[j + 1] === v[i]) j++;
      if (j < n - 1 && v[j + 1] > v[i]) continue; // not a real peak, plateau rises
      const mid = Math.round((i + j) / 2);
      let lmin = v[mid];
      for (let k = mid - 1; k >= 0 && v[k] <= v[mid]; k--) lmin = Math.min(lmin, v[k]);
      let rmin = v[mid];
      for (let k = mid + 1; k < n && v[k] <= v[mid]; k++) rmin = Math.min(rmin, v[k]);
      const prom = v[mid] - Math.max(lmin, rmin);
      if (prom >= minProm) cands.push({ i: mid, prom });
      i = j;
    }
  }
  // enforce minimum spacing, preferring higher prominence
  const keep = [];
  for (const c of [...cands].sort((a, b) => b.prom - a.prom)) {
    if (keep.every((k) => Math.abs(k.i - c.i) >= minDist)) keep.push(c);
  }
  return keep.sort((a, b) => a.i - b.i).map((k) => k.i);
}

/**
 * Split a signal into reps. `anchor` is "max" or "min": the extreme that marks
 * each rep (e.g. bottom of a squat = max hip-y; lockout = min wrist-y).
 * Returns [{ start, peak, end }] as sample indices, where start/end are the
 * opposite extreme on either side of the anchor.
 */
export function segmentReps(signal, anchor, minProm, minDist) {
  const v = anchor === "max" ? signal : signal.map((x) => -x);
  const peaks = findPeaks(v, minProm, minDist);
  if (!peaks.length) return [];
  const lows = [];
  lows.push(argExtreme(v, 0, peaks[0], (a, b) => a < b));
  for (let k = 0; k < peaks.length - 1; k++) lows.push(argExtreme(v, peaks[k], peaks[k + 1], (a, b) => a < b));
  lows.push(argExtreme(v, peaks[peaks.length - 1], v.length - 1, (a, b) => a < b));
  return peaks.map((p, k) => ({ start: lows[k], peak: p, end: lows[k + 1] }));
}

// ── series construction ──────────────────────────────────────────────────────
/** Which side of the body faces the camera: higher summed landmark visibility. */
export function pickSide(frames) {
  const score = { L: 0, R: 0 };
  for (const f of frames) {
    if (!f.lm) continue;
    for (const s of ["L", "R"]) for (const j of JOINTS) score[s] += f.lm[LM[s][j]]?.v ?? 0;
  }
  return score.L >= score.R ? "L" : "R";
}

/**
 * Build smoothed per-joint series in isotropic units (x multiplied by aspect).
 * Returns { t, n, side, dir, torso, j: { shoulder: {x,y}, ... }, coverage }.
 */
export function buildSeries(frames, aspect = 1, sideOverride) {
  const n = frames.length;
  const side = sideOverride || pickSide(frames);
  const idx = LM[side];
  const j = {};
  for (const name of JOINTS) {
    const xs = new Array(n).fill(NaN);
    const ys = new Array(n).fill(NaN);
    frames.forEach((f, i) => {
      const p = f.lm?.[idx[name]];
      if (p && (p.v ?? 1) >= MIN_VIS) { xs[i] = p.x * aspect; ys[i] = p.y; }
    });
    j[name] = { x: smooth(interpolate(xs)), y: smooth(interpolate(ys)) };
  }
  const coverage = frames.filter((f) => f.lm && (f.lm[idx.hip]?.v ?? 0) >= MIN_VIS && (f.lm[idx.shoulder]?.v ?? 0) >= MIN_VIS).length / Math.max(1, n);

  // torso length (shoulder↔hip) as the body-scale unit
  const torso = median(j.shoulder.x.map((_, i) => Math.hypot(j.shoulder.x[i] - j.hip.x[i], j.shoulder.y[i] - j.hip.y[i])));
  // facing direction from foot geometry: toe is ahead of heel
  const foot = median(j.toe.x.map((tx, i) => tx - j.heel.x[i]));
  const dir = foot >= 0 ? 1 : -1;
  return { t: frames.map((f) => f.t), n, side, dir, torso, j, coverage, aspect };
}

// ── per-rep evaluation ───────────────────────────────────────────────────────
export const STATUS_POINTS = { pass: 1, warn: 0.5, fail: 0 };

/** Score 0–100 from a list of checks (n/a checks are ignored). */
export function scoreChecks(checks) {
  const graded = checks.filter((c) => c.status !== "na");
  if (!graded.length) return null;
  const total = graded.reduce((s, c) => s + STATUS_POINTS[c.status] * (c.weight ?? 1), 0);
  const w = graded.reduce((s, c) => s + (c.weight ?? 1), 0);
  return Math.round((100 * total) / w);
}

/**
 * Analyse a set. `frames` = [{ t (seconds), lm: [{x,y,v}*33] | null }].
 * `opts`: { view: "side" | "front", aspect, heightCm?, side? }.
 * Returns { ok:false, reason } or { ok:true, view, lift, reps:[...], summary, series }.
 */
export function analyzeSet(frames, liftId, opts = {}) {
  const view = opts.view === "front" ? "front" : "side";
  const lift = view === "front" ? FRONT_LIFTS[liftId] : LIFTS[liftId];
  const label = LIFTS[liftId]?.label;
  if (!LIFTS[liftId]) return { ok: false, reason: "Unknown lift." };
  if (!lift) return { ok: false, reason: `Front view isn't available for ${label.toLowerCase()} yet. Film it from the side.` };
  if (!frames || frames.length < T.pipeline.minFrames) return { ok: false, reason: "The clip is too short to analyse." };

  const s = view === "front" ? buildFrontSeries(frames, opts.aspect || 1) : buildSeries(frames, opts.aspect || 1, opts.side);
  if (s.coverage < T.pipeline.minCoverage) {
    return { ok: false, reason: `We couldn't see your whole body for most of the clip. Film from the ${view === "front" ? "front or back" : "side"}, with your full body in frame and good lighting.` };
  }
  if (!isNum(s.torso) || s.torso < T.pipeline.minTorso) {
    return { ok: false, reason: "You look too small in the frame. Move the camera closer so your whole body fills most of the picture." };
  }

  const sig = lift.signal(s);
  const fps = s.n > 1 ? (s.n - 1) / (s.t[s.n - 1] - s.t[0]) : 20;
  const reps = segmentReps(sig, lift.anchor, lift.minProm * s.torso, Math.round(lift.minRepSeconds * fps));
  if (!reps.length) {
    return { ok: false, reason: `No ${label.toLowerCase()} reps detected. Make sure the camera is ${view === "front" ? "in front of you" : "side-on"}, your whole body is visible, and the clip starts a second or two before the first rep.` };
  }

  const torsoM = opts.heightCm ? (opts.heightCm / 100) * T.pipeline.torsoToHeight : null; // shoulder→hip ≈ 0.288 × height
  const ctx = { s, lift, fps, torsoM };

  const out = reps.map((r, k) => {
    const phases = lift.anchor === "max"
      ? { ecc: [r.start, r.peak], con: [r.peak, r.end] }
      : { con: [r.start, r.peak], ecc: [r.peak, r.end] };
    const dur = (p) => Math.max(0, s.t[p[1]] - s.t[p[0]]);

    // bar-proxy vertical travel on the concentric (units: torso lengths)
    const barY = s.j[lift.barJoint].y;
    const conTravel = Math.abs(barY[phases.con[1]] - barY[phases.con[0]]) / s.torso;
    const conTime = dur(phases.con);
    const velTorsoPerS = conTime > 0 ? conTravel / conTime : NaN;
    const velMps = torsoM && conTime > 0 ? (conTravel * torsoM) / conTime : null;

    const checks = lift.evaluate({ ...ctx, rep: r, phases });
    const score = scoreChecks(checks);
    return {
      index: k + 1,
      start: r.start, peak: r.peak, end: r.end,
      tStart: s.t[r.start], tPeak: s.t[r.peak], tEnd: s.t[r.end],
      eccSeconds: dur(phases.ecc), conSeconds: conTime,
      totalSeconds: s.t[r.end] - s.t[r.start],
      velTorsoPerS, velMps,
      angles: view === "side" ? { atPeak: jointAngles(s, r.peak), atStart: jointAngles(s, r.start) } : null,
      checks, score,
    };
  });

  return { ok: true, view, lift: liftId, side: s.side || null, dir: s.dir || null, reps: out, summary: summarize(out, label), series: s };
}

/** Roll up reps → average score, velocity loss, recurring issues, compensation findings. */
export function summarize(reps, liftLabel) {
  const scores = reps.map((r) => r.score).filter(isNum);
  const avgScore = scores.length ? Math.round(mean(scores)) : null;

  const vels = reps.map((r) => r.velTorsoPerS).filter(isNum);
  const velocityLossPct = vels.length >= 2 && vels[0] > 0
    ? Math.round(Math.max(0, ((vels[0] - vels[vels.length - 1]) / vels[0]) * 100)) : null;

  // per-check tallies
  const byId = new Map();
  for (const r of reps) for (const c of r.checks) {
    if (c.status === "na") continue;
    const e = byId.get(c.id) || { id: c.id, label: c.label, tip: c.tip, comp: c.comp || null, pass: 0, warn: 0, fail: 0, values: [], details: [] };
    e[c.status]++;
    if (isNum(c.value)) e.values.push(c.value);
    if (c.status !== "pass" && c.detail) e.details.push(c.detail);
    byId.set(c.id, e);
  }
  const issues = [...byId.values()]
    .map((e) => ({ ...e, bad: e.warn + e.fail, total: e.pass + e.warn + e.fail, avgValue: mean(e.values) }))
    .filter((e) => e.bad > 0 && e.bad / e.total >= 0.5)
    .sort((a, b) => b.fail - a.fail || b.bad / b.total - a.bad / a.total);

  // Movement compensations: a compensation is a finding when a check tied to it
  // was flagged (warn/fail) in at least half the reps (and at least 1 for 1-rep sets).
  const byComp = new Map();
  for (const r of reps) {
    const seen = new Map(); // comp → worst status this rep
    for (const c of r.checks) {
      if (!c.comp || c.status === "na") continue;
      const prev = seen.get(c.comp);
      const rank = { pass: 0, warn: 1, fail: 2 };
      if (!prev || rank[c.status] > rank[prev.status]) seen.set(c.comp, { status: c.status, detail: c.detail, label: c.label });
    }
    for (const [comp, v] of seen) {
      const e = byComp.get(comp) || { comp, flagged: 0, fails: 0, evidence: new Map() };
      if (v.status !== "pass") {
        e.flagged++;
        if (v.status === "fail") e.fails++;
        e.evidence.set(v.label, v.detail);
      }
      byComp.set(comp, e);
    }
  }
  const findings = [...byComp.values()]
    .filter((e) => e.flagged > 0 && e.flagged / reps.length >= 0.5)
    .map((e) => ({
      comp: e.comp,
      flaggedReps: e.flagged,
      totalReps: reps.length,
      severity: e.fails / reps.length >= 0.5 ? "fail" : "warn",
      evidence: [...e.evidence.entries()].map(([label, detail]) => ({ label, detail })),
    }))
    .sort((a, b) => (a.severity === b.severity ? b.flaggedReps - a.flaggedReps : a.severity === "fail" ? -1 : 1));

  return {
    repCount: reps.length,
    avgScore,
    velocityLossPct,
    issues,
    findings,
    tempo: {
      ecc: mean(reps.map((r) => r.eccSeconds)),
      con: mean(reps.map((r) => r.conSeconds)),
    },
    liftLabel,
  };
}

/** Bar-proxy path (normalized-isotropic coords) for samples a..b. */
export function barPath(s, barJoint, a = 0, b = s.n - 1) {
  const pts = [];
  for (let i = a; i <= b; i++) pts.push([s.j[barJoint].x[i], s.j[barJoint].y[i]]);
  return pts;
}

export { LM, median, mean, isNum, interpolate, smooth, angleAt, torsoLean, fromVertical, jointAngles, grade };
