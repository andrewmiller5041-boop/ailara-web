// Form Check: FRONT-ON (or rear) view analysis. A side view cannot see
// left/right differences; this view can. It measures asymmetries and frontal-
// plane compensations (knees caving in, weight shifting, uneven hips/shoulders,
// one arm finishing before the other).
//
// All "uneven" metrics are measured as a CHANGE from the lifter's own
// standing/start frame, which cancels out camera tilt and natural posture.
// "Left" and "right" are the lifter's own sides as the pose model labels them.
// Thresholds are heuristics to tune with real clips, not clinical standards.

import {
  LM, JOINTS, isNum, median, interpolate, smooth, check, argExtreme, deg, ankleDrift,
} from "./geometry.js";
import { THRESHOLDS as T, gradeBy } from "./config.js";

// All thresholds live in ./config.js (marked TODO: validate).
const F = T.front;
const MIN_VIS = T.pipeline.minVisibility;
const r0 = (v) => Math.round(v);
const pct = (v) => Math.round(v * 100);

/** Build smoothed series for BOTH sides plus a midline (average) series. */
export function buildFrontSeries(frames, aspect = 1, rear = false) {
  const n = frames.length;
  const side = {};
  for (const sd of ["L", "R"]) {
    side[sd] = {};
    for (const name of JOINTS) {
      const xs = new Array(n).fill(NaN), ys = new Array(n).fill(NaN);
      frames.forEach((f, i) => {
        const p = f.lm?.[LM[sd][name]];
        if (p && (p.v ?? 1) >= MIN_VIS) { xs[i] = p.x * aspect; ys[i] = p.y; }
      });
      side[sd][name] = { x: smooth(interpolate(xs)), y: smooth(interpolate(ys)) };
    }
  }
  // From behind, the lifter's left is on the left of the picture. The pose model sometimes swaps sides when it cannot
  // see a face, so the picture decides.
  if (rear && median(side.L.hip.x) > median(side.R.hip.x)) [side.L, side.R] = [side.R, side.L];
  const j = {};
  for (const name of JOINTS) {
    j[name] = {
      x: side.L[name].x.map((v, i) => (v + side.R[name].x[i]) / 2),
      y: side.L[name].y.map((v, i) => (v + side.R[name].y[i]) / 2),
    };
  }
  const vis = (i, sd, name) => (frames[i].lm?.[LM[sd][name]]?.v ?? 0) >= MIN_VIS;
  const coverage = frames.filter((_, i) => ["L", "R"].every((sd) => vis(i, sd, "hip") && vis(i, sd, "shoulder"))).length / Math.max(1, n);
  const torso = median(j.shoulder.x.map((_, i) => Math.hypot(j.shoulder.x[i] - j.hip.x[i], j.shoulder.y[i] - j.hip.y[i])));
  const hipWidth = median(side.L.hip.x.map((v, i) => Math.abs(v - side.R.hip.x[i])));
  // Per-frame mean visibility of both feet (ankle, heel, toe), so foot drift can be skipped when they were hard to see.
  const feetVis = frames.map((f) => {
    let sum = 0, k = 0;
    for (const sd of ["L", "R"]) for (const name of ["ankle", "heel", "toe"]) { sum += f.lm?.[LM[sd][name]]?.v ?? 0; k++; }
    return sum / k;
  });
  return { t: frames.map((f) => f.t), n, view: "front", rear, side, j, torso, hipWidth, coverage, aspect, feetVis };
}

// ── metrics ──────────────────────────────────────────────────────────────────
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const pt = (s, sd, name, i) => [s.side[sd][name].x[i], s.side[sd][name].y[i]];

/** Knee deviation from the hip→ankle line, image units (+ = inward toward midline). */
function kneeInward(s, sd, i) {
  const H = pt(s, sd, "hip", i), K = pt(s, sd, "knee", i), A = pt(s, sd, "ankle", i);
  const dy = A[1] - H[1];
  if (Math.abs(dy) < 1e-6) return NaN;
  const lineX = H[0] + ((A[0] - H[0]) * (K[1] - H[1])) / dy;
  const mid = (s.side.L.ankle.x[i] + s.side.R.ankle.x[i]) / 2;
  const inwardSign = Math.sign(mid - A[0]) || 1;
  return (K[0] - lineX) * inwardSign;
}

/** Angle of the line from the subject's L to R landmark, degrees from horizontal. */
function lineTilt(s, name, i) {
  const a = pt(s, "L", name, i), b = pt(s, "R", name, i);
  return deg(Math.atan2(b[1] - a[1], Math.abs(b[0] - a[0]) || 1e-6));
}

/** Hip-centre lateral position relative to ankle-centre, in hip-widths. */
function hipOffset(s, i) {
  const hipMid = (s.side.L.hip.x[i] + s.side.R.hip.x[i]) / 2;
  const ankMid = (s.side.L.ankle.x[i] + s.side.R.ankle.x[i]) / 2;
  return (hipMid - ankMid) / (s.hipWidth || 1);
}

const sideName = (s, xDelta) => {
  const way = xDelta > 0 ? "right" : "left";
  return s.rear ? `your ${way}` : `the ${way} of the frame`;
};

function maxAbsChange(s, fn, a, b, ref) {
  let best = 0, at = a;
  for (let i = a; i <= b; i++) {
    const d = fn(s, i) - fn(s, ref);
    if (Math.abs(d) > Math.abs(best)) { best = d; at = i; }
  }
  return { value: best, at };
}

const checkKnees = (s, rep) => {
  const out = {};
  let worst = 0; // normalised to torso length: a projected thigh shortens as you squat, torso does not
  for (const sd of ["L", "R"]) {
    let m = -Infinity;
    for (let i = rep.start; i <= rep.end; i++) m = Math.max(m, kneeInward(s, sd, i));
    out[sd] = m / s.torso;
    worst = Math.max(worst, out[sd]);
  }
  return check("knees-in", "Knees track over your feet", worst, " torso", gradeBy(worst, F.kneesIn), {
    comp: "knees-in",
    detail: `Left knee ${pct(Math.max(0, out.L))}% inward, right knee ${pct(Math.max(0, out.R))}% inward`,
    tip: "Your knees are collapsing inward. Push them out over your second toe and keep your whole foot planted.",
  });
};

const checkShift = (s, rep) => {
  const { value } = maxAbsChange(s, hipOffset, rep.start, rep.end, rep.start);
  const mag = Math.abs(value);
  return check("hip-shift", "Hips stay centred", mag, " hip-widths", gradeBy(mag, F.hipShift), {
    comp: "hip-shift",
    detail: mag > F.hipShift.pass ? `Hips shifted ${pct(mag)}% of hip-width toward ${sideName(s, value)}` : "Hips stayed centred over your feet",
    tip: "Your hips slid to one side. Slow down, keep weight even through both feet, and film another set to see if it repeats.",
  });
};

const checkTilt = (s, rep, name, id, label, comp, tip, limit) => {
  const { value } = maxAbsChange(s, (ss, i) => lineTilt(ss, name, i), rep.start, rep.end, rep.start);
  const mag = Math.abs(value);
  return check(id, label, mag, "°", gradeBy(mag, limit), {
    comp,
    detail: mag > limit.pass ? `Line tilted ${r0(mag)}° during the rep` : "Stayed level",
    tip,
  });
};

const checkFootDrift = (s, rep) => {
  const d = ankleDrift(s, rep.start, rep.end);
  // Not judged when the feet were hard to see: a half-hidden ankle jumps around and reads as "sliding".
  let seen = 0, k = 0;
  for (let i = rep.start; i <= rep.end; i++) { seen += s.feetVis[i]; k++; }
  if (k && seen / k < T.pipeline.judgeMinVisibility) {
    return check("foot-drift", "Feet stay planted", d, " torso", "na", {
      detail: "Your feet were partly hidden in the video, so foot movement wasn't judged",
      tip: "Film with your whole body and both feet in frame, with nothing in front of them, and we can check this too.",
    });
  }
  return check("foot-drift", "Feet stay planted", d, " torso", gradeBy(d, F.footDrift), {
    detail: d > F.footDrift.pass ? `Feet slid about ${pct(d)}% of a torso-length` : "Feet stayed planted",
    tip: "Your feet moved during the rep. Set your stance, grip the floor and keep the same foot position from the first rep to the last.",
  });
};

const checkTrunkSway = (s, rep) => {
  let lo = Infinity, hi = -Infinity;
  for (let i = rep.start; i <= rep.end; i++) {
    const d = s.j.shoulder.x[i] - s.j.hip.x[i];
    if (d < lo) lo = d;
    if (d > hi) hi = d;
  }
  const sway = hi > lo ? (hi - lo) / s.torso : 0;
  return check("trunk-sway", "Trunk stays steady", sway, " torso", gradeBy(sway, F.trunkSway), {
    detail: sway > F.trunkSway.pass ? `Upper body swayed side to side about ${pct(sway)}% of a torso-length` : "Upper body stayed steady",
    tip: "Your upper body is swaying side to side. Brace your trunk, keep your ribs stacked over your hips and slow the rep down.",
  });
};

const checkLockoutLevel = (s, rep) => {
  const a = pt(s, "L", "wrist", rep.peak), b = pt(s, "R", "wrist", rep.peak);
  const d = Math.abs(a[1] - b[1]) / s.torso;
  const higher = a[1] < b[1] ? "left" : "right";
  return check("uneven-lockout", "Both arms finish level", d, " torso", gradeBy(d, F.lockoutLevel), {
    comp: "uneven-lockout",
    detail: d > F.lockoutLevel.pass ? `Your ${higher} side finished higher by ${pct(d)}% of a torso-length` : "Both sides finished level",
    tip: "One side is finishing before the other. Lower the weight and press with both arms at the same speed.",
  });
};

// ── per-lift front-view definitions ─────────────────────────────────────────
export const FRONT_LIFTS = {
  squat: {
    anchor: "max",
    ...F.squat.rep,
    signal: (s) => s.j.hip.y,
    barJoint: "shoulder",
    setup: [
      "Film from directly in front (or behind) at about hip height, 2–3 m away.",
      "Your whole body, feet included, should be in frame, with the camera level.",
      "Start recording 2 seconds before your first rep and stand tall between reps.",
    ],
    evaluate: ({ s, rep }) => [
      checkKnees(s, rep),
      checkShift(s, rep),
      checkTilt(s, rep, "hip", "uneven-hips", "Hips stay level", "uneven-hips", "One hip is dropping or hiking. Slow down and keep your hips level through the whole rep.", F.tiltHips),
      checkTilt(s, rep, "shoulder", "uneven-shoulders", "Shoulders stay level", "uneven-shoulders", "One shoulder is dipping. Brace your trunk and keep the bar level.", F.tiltShoulders),
      checkTrunkSway(s, rep),
      checkFootDrift(s, rep),
    ],
  },
  deadlift: {
    anchor: "min",
    ...F.deadlift.rep,
    signal: (s) => s.j.wrist.y,
    barJoint: "wrist",
    setup: [
      "Film from directly in front (or behind) at about hip height, 2–3 m away.",
      "Keep your whole body and the bar in frame, with the camera level.",
      "Start recording before you grip the bar.",
    ],
    evaluate: ({ s, rep }) => [
      checkShift(s, rep),
      checkTilt(s, rep, "hip", "uneven-hips", "Hips stay level", "uneven-hips", "One hip is rising faster than the other. Set an even stance and pull with both legs equally.", F.tiltHips),
      checkTilt(s, rep, "shoulder", "uneven-shoulders", "Shoulders stay level", "uneven-shoulders", "One shoulder is rising or dropping. Keep the bar level and your shoulders even.", F.tiltShoulders),
      checkLockoutLevel(s, rep),
      checkTrunkSway(s, rep),
      checkFootDrift(s, rep),
    ],
  },
  ohp: {
    anchor: "min",
    ...F.ohp.rep,
    signal: (s) => s.j.wrist.y,
    barJoint: "wrist",
    setup: [
      "Film from directly in front (or behind) at about chest height, 2–3 m away.",
      "Keep your whole body and the full bar path in frame, with the camera level.",
      "Start recording before the first rep, with the bar on your shoulders.",
    ],
    evaluate: ({ s, rep }) => [
      checkLockoutLevel(s, rep),
      checkTilt(s, rep, "shoulder", "uneven-shoulders", "Shoulders stay level", "uneven-shoulders", "One shoulder is rising higher than the other. Keep your ribs down and press the bar straight up.", F.tiltShouldersOhp),
      (() => {
        const lean = ((s.j.shoulder.x[rep.peak] - s.j.hip.x[rep.peak]) - (s.j.shoulder.x[rep.start] - s.j.hip.x[rep.start])) / s.torso;
        const mag = Math.abs(lean);
        return check("side-lean", "No side lean", mag, " torso", gradeBy(mag, F.sideLean), {
          comp: "uneven-shoulders",
          detail: mag > F.sideLean.pass ? `Trunk leaned ${pct(mag)}% of a torso-length toward ${sideName(s, lean)}` : "Trunk stayed upright",
          tip: "You're leaning to one side to finish the press. Lighten the load and brace evenly.",
        });
      })(),
      checkFootDrift(s, rep),
    ],
  },
};

export const FRONT_SUPPORTED = Object.keys(FRONT_LIFTS);
export { argExtreme, isNum };
