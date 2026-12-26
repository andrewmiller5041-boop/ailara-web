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
  P, midfootX, jointAngles, argExtreme, range, grade, check, HAND,
} from "./geometry.js";

import { THRESHOLDS as T, DIMENSIONS, CHECK_DIM, CHECK_PHASE, gradeBy } from "./config.js";
import { assessQuality } from "./quality.js";
import { summarizeDetections } from "./tracker.js";

const MIN_VIS = T.pipeline.minVisibility;
const REST_FRAC = T.pipeline.restFraction;

// ── peak detection ───────────────────────────────────────────────────────────
/**
 * Local maxima of `v` with prominence >= minProm, at least minDist apart
 * (keeping the more prominent). Prominence follows the usual definition: peak
 * height minus the higher of the two lowest points reached before a taller
 * peak (or the edge) on each side. Edge samples are never peaks.
 */
export function findPeaks(v, minProm, minDist = 1) {
  return peaksWithProminence(v, minProm, minDist).map((k) => k.i);
}

/** Same as findPeaks, returning [{ i, prom }]. */
function peaksWithProminence(v, minProm, minDist) {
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
  return keep.sort((a, b) => a.i - b.i);
}

/**
 * How far a rep has to travel to count in this set (same units as `signal`). Starts from `minProm` and comes down when
 * the set's typical rep is small, so partial-range reps are counted rather than dropped. See pipeline.smallReps.
 */
export function repProminence(signal, anchor, minProm, minDist) {
  const { floor, share, minReps } = T.pipeline.smallReps;
  const lowest = floor * minProm;
  const v = anchor === "max" ? signal : signal.map((x) => -x);
  const found = peaksWithProminence(v, lowest, minDist);
  if (found.length < minReps) return minProm;
  return Math.min(minProm, Math.max(lowest, share * median(found.map((k) => k.prom))));
}

/**
 * Split a signal into reps. `anchor` is "max" or "min": the extreme that marks
 * each rep (e.g. bottom of a squat = max hip-y; lockout = min wrist-y).
 * Returns [{ start, peak, end, onset, offset, peakFrom, peakTo }] as sample
 * indices. start/end are the opposite extreme on either side of the anchor (the
 * resting pose, used as the reference for checks). onset/offset are when the
 * movement really begins and ends, so rest time between reps is not counted in
 * phase timing, and peakFrom..peakTo is the dwell at the anchor.
 */
export function segmentReps(signal, anchor, minProm, minDist) {
  const v = anchor === "max" ? signal : signal.map((x) => -x);
  const peaks = findPeaks(v, minProm, minDist);
  if (!peaks.length) return [];
  const lows = [];
  lows.push(argExtreme(v, 0, peaks[0], (a, b) => a < b));
  for (let k = 0; k < peaks.length - 1; k++) lows.push(argExtreme(v, peaks[k], peaks[k + 1], (a, b) => a < b));
  lows.push(argExtreme(v, peaks[peaks.length - 1], v.length - 1, (a, b) => a < b));
  return peaks.map((p, k) => {
    const lowL = v[lows[k]], lowR = v[lows[k + 1]], top = v[p];
    const eps = (frac) => Math.max(1e-9, REST_FRAC * (top - frac));
    // movement onset: advance from the resting low until the signal has actually left it
    let start = lows[k];
    while (start < p && v[start + 1] - lowL <= eps(lowL)) start++;
    // movement end: first sample after the peak that is back at the resting low
    let end = lows[k + 1];
    while (end > p && v[end - 1] - lowR <= eps(lowR)) end--;
    // dwell at the anchor: samples within a small band of the extreme
    let peakFrom = p, peakTo = p;
    while (peakFrom > start && top - v[peakFrom - 1] <= eps(lowL)) peakFrom--;
    while (peakTo < end && top - v[peakTo + 1] <= eps(lowR)) peakTo++;
    return { start: lows[k], peak: p, end: lows[k + 1], onset: start, offset: end, peakFrom, peakTo };
  });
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
  const vis = {}; // per-frame landmark visibility (0 when there is no pose), so checks can skip joints that were hard to see
  for (const name of JOINTS) {
    const xs = new Array(n).fill(NaN);
    const ys = new Array(n).fill(NaN);
    vis[name] = new Array(n).fill(0);
    frames.forEach((f, i) => {
      const p = f.lm?.[idx[name]];
      if (p) vis[name][i] = p.v ?? 1;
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
  return { t: frames.map((f) => f.t), n, side, dir, torso, j, vis, coverage, aspect };
}

// ── bar / equipment series ───────────────────────────────────────────────────
export const EQUIPMENT = ["barbell", "dumbbell", "band", "bodyweight"];

/**
 * Decide what stands in for "the bar" and build its series on s.j.bar.
 *  - barbell:   the plate centre tracked from pixels (frames[i].bar), if it was
 *               followed well; its diameter (450 mm by default) gives real scale.
 *  - dumbbell / band: the grip point from the hand landmarks.
 *  - otherwise (or if the above fail): the wrist, or the shoulder for a squat.
 * Returns { source: "plate"|"hands"|"wrist"|"shoulder", equipment, mPerUnit, coverage }.
 */
export function resolveBar(frames, s, lift, opts = {}) {
  const equipment = EQUIPMENT.includes(opts.equipment) ? opts.equipment : "barbell";
  const aspect = s.aspect || 1;
  const proxy = lift.barJoint;
  let x = s.j[proxy].x.slice(), y = s.j[proxy].y.slice();
  const info = { source: proxy, equipment, mPerUnit: null, coverage: 0, plateDiameterM: null };

  if (equipment === "barbell") {
    const dets = frames.map((f) => (f.bar && f.bar.s >= T.tracker.minScore ? f.bar : null));
    const sum = summarizeDetections(dets);
    info.coverage = sum.coverage;
    if (sum.ok) {
      x = smooth(interpolate(dets.map((d) => (d ? d.x * aspect : NaN))));
      y = smooth(interpolate(dets.map((d) => (d ? d.y : NaN))));
      const D = isNum(opts.plateDiameterM) && opts.plateDiameterM > 0.1 ? opts.plateDiameterM : T.tracker.plateDiameterM;
      info.source = "plate"; info.plateDiameterM = D;
      info.mPerUnit = D / (2 * sum.rMedian); // metres per image-height unit
    }
  } else if (equipment === "dumbbell" || equipment === "band") {
    const sides = typeof s.side === "string" ? [s.side] : ["L", "R"]; // front-view series keep both sides in an object
    const hx = new Array(frames.length).fill(NaN), hy = new Array(frames.length).fill(NaN);
    let seen = 0;
    frames.forEach((f, i) => {
      let sx = 0, sy = 0, n = 0;
      for (const sd of sides) for (const k of HAND[sd]) {
        const p = f.lm?.[k];
        if (p && (p.v ?? 1) >= MIN_VIS) { sx += p.x * aspect; sy += p.y; n++; }
      }
      if (n >= 2) { hx[i] = sx / n; hy[i] = sy / n; seen++; }
    });
    info.coverage = seen / Math.max(1, frames.length);
    if (info.coverage >= T.tracker.minCoverage) { x = smooth(interpolate(hx)); y = smooth(interpolate(hy)); info.source = "hands"; }
  }
  s.j.bar = { x, y };
  return info;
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
 * `opts`: { view: "side" | "front", rear?, aspect, heightCm?, side? }. A clip from behind is view "front" with rear: true.
 * Returns { ok:false, reason } or { ok:true, view, lift, reps:[...], summary, series }.
 */
export function analyzeSet(frames, liftId, opts = {}) {
  const view = opts.view === "front" ? "front" : "side";
  const lift = view === "front" ? FRONT_LIFTS[liftId] : LIFTS[liftId];
  const label = LIFTS[liftId]?.label;
  if (!LIFTS[liftId]) return { ok: false, reason: "Unknown lift." };
  if (!lift) return { ok: false, reason: `Front view isn't available for ${label.toLowerCase()} yet. Film it from the side.` };
  if (!frames || frames.length < T.pipeline.minFrames) return { ok: false, reason: "The clip is too short to analyse." };

  const rear = view === "front" && !!opts.rear;
  const s = view === "front" ? buildFrontSeries(frames, opts.aspect || 1, rear) : buildSeries(frames, opts.aspect || 1, opts.side);
  const quality = assessQuality(frames, s, view);
  if (quality.blocking) {
    return { ok: false, code: "tracking", reason: quality.tags.find((t) => t.level === "fail").message, quality };
  }

  const bar = resolveBar(frames, s, lift, opts);
  if (opts.equipment !== "bodyweight" && bar.equipment === "barbell" && bar.source !== "plate") {
    quality.tags.push({ id: "bar", level: "warn", message: "We couldn't follow a plate, so the bar path is estimated from your " + (lift.barJoint === "shoulder" ? "shoulder" : "wrist") + ". For a tracked bar, film from the side with the plate end facing the camera and nothing in front of it." });
  }
  const sig = lift.signal(s);
  const fps = s.n > 1 ? (s.n - 1) / (s.t[s.n - 1] - s.t[0]) : 20;
  const minDist = Math.round(lift.minRepSeconds * fps);
  const fullProm = lift.minProm * s.torso;
  const prom = lift.scaleProm ? repProminence(sig, lift.anchor, fullProm, minDist) : fullProm;
  let reps = segmentReps(sig, lift.anchor, prom, minDist);
  // An overhead press finishes above the shoulders. A movement whose top never gets the wrists there is setup (picking up
  // or racking the weights) or lost tracking, not a rep.
  if (lift.minOverhead != null) reps = reps.filter((r) => (s.j.shoulder.y[r.peak] - s.j.wrist.y[r.peak]) / s.torso >= lift.minOverhead);
  if (!reps.length) {
    const hint = quality.tags.length ? ` ${quality.tags.map((t) => t.message).join(" ")}` : "";
    return { ok: false, quality, reason: `No ${label.toLowerCase()} reps detected. Make sure the camera is ${rear ? "behind you" : view === "front" ? "in front of you" : "side-on"}, your whole body is visible, and the clip starts a second or two before the first rep.${hint}` };
  }

  const torsoM = opts.heightCm ? (opts.heightCm / 100) * T.pipeline.torsoToHeight : null; // shoulder→hip ≈ 0.288 × height
  // Lift variant (for example a Romanian deadlift). Anything the lift doesn't list falls back to its first variant.
  const variant = lift.variants?.some((v) => v.id === opts.variant) ? opts.variant : lift.variants?.[0]?.id ?? null;
  const ctx = { s, lift, fps, torsoM, variant };

  const out = reps.map((r, k) => {
    const phases = lift.anchor === "max"
      ? { ecc: [r.onset, r.peakFrom], con: [r.peakTo, r.offset] }
      : { con: [r.onset, r.peakFrom], ecc: [r.peakTo, r.offset] };
    const dur = (p) => Math.max(0, s.t[p[1]] - s.t[p[0]]);

    // bar-proxy vertical travel on the concentric (units: torso lengths)
    const barY = s.j.bar.y;
    const conUnits = Math.abs(barY[phases.con[1]] - barY[phases.con[0]]); // image-height units
    const conTravel = conUnits / s.torso;
    const conTime = dur(phases.con);
    const velTorsoPerS = conTime > 0 ? conTravel / conTime : NaN;
    // real-world speed: from the plate's known size if we tracked it, else from the lifter's height
    const velMps = conTime > 0
      ? (bar.mPerUnit ? (conUnits * bar.mPerUnit) / conTime : torsoM ? (conTravel * torsoM) / conTime : null)
      : null;

    const checks = lift.evaluate({ ...ctx, rep: r, phases });
    const prefix = view === "front" ? "front-" : "";
    for (const c of checks) {
      const key = `${prefix}${liftId}:${c.id}`;
      c.dim = CHECK_DIM[key] || null;
      c.phase = CHECK_PHASE[key] || "all";
    }
    const score = scoreChecks(checks);
    // which phase of the rep each flagged check belongs to (the "when" of an error)
    const rank = { pass: 0, warn: 1, fail: 2 };
    const phaseInfo = {};
    for (const ph of ["ecc", "con"]) {
      const bad = checks.filter((c) => c.phase === ph && (c.status === "warn" || c.status === "fail"));
      phaseInfo[ph] = {
        from: phases[ph][0], to: phases[ph][1], tFrom: s.t[phases[ph][0]], tTo: s.t[phases[ph][1]],
        status: bad.reduce((w, c) => (rank[c.status] > rank[w] ? c.status : w), "pass"),
        flagged: bad.map((c) => c.id),
      };
    }
    return {
      index: k + 1,
      start: r.start, peak: r.peak, end: r.end,
      tStart: s.t[r.start], tPeak: s.t[r.peak], tEnd: s.t[r.end],
      eccSeconds: dur(phases.ecc), conSeconds: conTime,
      totalSeconds: s.t[r.end] - s.t[r.start],
      velTorsoPerS, velMps,
      angles: view === "side" ? { atPeak: jointAngles(s, r.peak), atStart: jointAngles(s, r.start) } : null,
      phases: phaseInfo,
      checks, score,
    };
  });

  // Tracking sanity: a rep with a measurement no body could make is a tracker slip, not a form finding.
  // Torso lean counts in either direction; heel lift only upward (a reading below the standing frame is just jitter).
  const slipped = (rep) => rep.checks.some((c) => isNum(c.value) && (c.id === "lean" ? Math.abs(c.value) : c.value) > (T.plausible.bounds[c.id] ?? Infinity));
  const bad = out.filter(slipped);
  if (bad.length / out.length >= T.plausible.maxBadRepShare) {
    const msg = "We couldn't track your body reliably in this clip, so we aren't showing results that could mislead you.";
    return {
      ok: false, code: "tracking", reason: msg, tracking: { slippedReps: bad.length, totalReps: out.length },
      quality: { tags: [...quality.tags, { id: "tracking", level: "fail", message: msg }], blocking: true },
    };
  }
  let kept = out;
  if (bad.length) {
    kept = out.filter((r) => !slipped(r));
    const nums = bad.map((r) => r.index).join(", ");
    quality.tags.push({ id: "tracking", level: "warn", message: `Tracking slipped on rep${bad.length > 1 ? "s" : ""} ${nums}, so ${bad.length > 1 ? "they were" : "it was"} left out of the results.` });
  }

  return { ok: true, view, rear, lift: liftId, variant, side: s.side || null, dir: s.dir || null, reps: kept, summary: summarize(kept, label), quality, bar, series: s };
}

/**
 * Roll up reps → velocity loss, recurring issues, compensation findings.
 *
 * `avgScore` (and each rep's and dimension's `score`) is kept for tests and the eval page only. It is NOT shown to users,
 * saved to history or sent to the coaching model: on 196 labelled squat and press clips it did not separate good form
 * from bad (AUC 0.42 to 0.63, near chance) and the MyDeadlift score was about 0.53. Users see each check's measurement
 * and status instead. Do not surface a single 0-100 number again until it has been validated against labelled clips.
 */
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

  // checks that only make sense across the whole set
  const setChecks = [];
  const durs = reps.map((r) => r.totalSeconds).filter(isNum);
  if (durs.length >= T.set.minRepsForPace) {
    const m = mean(durs);
    const sd = Math.sqrt(mean(durs.map((d) => (d - m) ** 2)));
    const cv = m > 0 ? sd / m : NaN;
    const c = check("pace", "Steady pace across reps", cv, "", gradeBy(cv, T.set.pace), {
      detail: cv > T.set.pace.pass ? `Your rep times varied by about ${Math.round(cv * 100)}%` : "Rep speed was consistent",
      tip: "Your rep speed changed a lot across the set. Pick a rhythm, such as 2 seconds down and 1 up, and hold it on every rep.",
    });
    c.dim = CHECK_DIM["set:pace"]; c.phase = "all";
    setChecks.push(c);
  }

  // roll checks up into the six quality dimensions
  const dimensions = DIMENSIONS.map((d) => {
    const mine = [];
    for (const r of reps) for (const c of r.checks) if (c.dim === d.id && c.status !== "na") mine.push(c);
    for (const c of setChecks) if (c.dim === d.id && c.status !== "na") mine.push(c);
    const ids = new Set(mine.map((c) => c.id));
    const flaggedIds = issues.filter((e) => ids.has(e.id)).map((e) => e.id);
    const points = mine.reduce((t, c) => t + STATUS_POINTS[c.status], 0);
    const setFlag = setChecks.filter((c) => c.dim === d.id && (c.status === "warn" || c.status === "fail")).map((c) => c.id);
    return {
      id: d.id, label: d.label, blurb: d.blurb,
      measured: mine.length > 0,
      score: mine.length ? Math.round((100 * points) / mine.length) : null,
      flagged: [...flaggedIds, ...setFlag],
    };
  });

  return {
    repCount: reps.length,
    avgScore,
    velocityLossPct,
    issues,
    findings,
    setChecks,
    dimensions,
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
