// Form Check: shared geometry/number helpers (no imports; used by analysis.js
// and lifts.js so neither needs to import the other).

export const LM = {
  nose: 0,
  L: { shoulder: 11, elbow: 13, wrist: 15, hip: 23, knee: 25, ankle: 27, heel: 29, toe: 31 },
  R: { shoulder: 12, elbow: 14, wrist: 16, hip: 24, knee: 26, ankle: 28, heel: 30, toe: 32 },
};
/** Pinky, index finger and thumb tips: their mean is the grip point (dumbbell, kettlebell, band handle). */
export const HAND = { L: [17, 19, 21], R: [18, 20, 22] };
export const JOINTS = ["shoulder", "elbow", "wrist", "hip", "knee", "ankle", "heel", "toe"];

export const isNum = (v) => typeof v === "number" && Number.isFinite(v);
export const deg = (rad) => (rad * 180) / Math.PI;

export const median = (arr) => {
  const a = arr.filter(isNum).sort((x, y) => x - y);
  if (!a.length) return NaN;
  const m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
};
export const mean = (arr) => {
  const a = arr.filter(isNum);
  return a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN;
};

/** Fill NaN gaps by linear interpolation; hold edge values. */
export function interpolate(arr) {
  const out = arr.slice();
  const n = out.length;
  const first = out.findIndex(isNum);
  if (first === -1) return out;
  for (let i = 0; i < first; i++) out[i] = out[first];
  let last = first;
  for (let i = first + 1; i < n; i++) {
    if (isNum(out[i])) {
      if (i - last > 1) {
        for (let k = last + 1; k < i; k++) out[k] = out[last] + ((out[i] - out[last]) * (k - last)) / (i - last);
      }
      last = i;
    }
  }
  for (let i = last + 1; i < n; i++) out[i] = out[last];
  return out;
}

/** Small triangular smoothing, [1,2,3,2,1]/9. Preserves length. */
export function smooth(arr) {
  const w = [1, 2, 3, 2, 1];
  const n = arr.length;
  return arr.map((_, i) => {
    let s = 0, ws = 0;
    for (let k = -2; k <= 2; k++) {
      const j = i + k;
      if (j >= 0 && j < n && isNum(arr[j])) { s += arr[j] * w[k + 2]; ws += w[k + 2]; }
    }
    return ws ? s / ws : NaN;
  });
}

/** Interior angle at b (degrees) for points a-b-c. */
export function angleAt(a, b, c) {
  const v1 = [a[0] - b[0], a[1] - b[1]];
  const v2 = [c[0] - b[0], c[1] - b[1]];
  const m = Math.hypot(...v1) * Math.hypot(...v2);
  if (!m) return NaN;
  const cos = Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / m));
  return deg(Math.acos(cos));
}

/**
 * Torso inclination from vertical, degrees. Positive = leaning toward the
 * direction the lifter faces, negative = leaning back. `dir` is +1 (facing +x)
 * or -1 (facing -x). y is image-down.
 */
export function torsoLean(shoulder, hip, dir) {
  const dx = shoulder[0] - hip[0];
  const dy = hip[1] - shoulder[1]; // up is positive
  return deg(Math.atan2(dx * dir, dy));
}

/** Angle of the segment p→q from vertical (0 = straight up/down), degrees, unsigned. */
export function fromVertical(p, q) {
  return deg(Math.atan2(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])));
}

/** Point of joint `name` at sample i, as [x, y] (isotropic units). */
export const P = (s, name, i) => [s.j[name].x[i], s.j[name].y[i]];
export const midfootX = (s, i) => (s.j.heel.x[i] + s.j.toe.x[i]) / 2;

/** Sideways slide of the ankle over samples a..b, in torso lengths (a planted foot barely moves). */
export function ankleDrift(s, a, b) {
  let lo = Infinity, hi = -Infinity;
  for (let i = a; i <= b; i++) { const x = s.j.ankle.x[i]; if (x < lo) lo = x; if (x > hi) hi = x; }
  return hi > lo ? (hi - lo) / s.torso : 0;
}

/** Interior angle at b (degrees) for 3D points a-b-c, each [x, y, z]. */
export function angleAt3(a, b, c) {
  const v1 = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const v2 = [c[0] - b[0], c[1] - b[1], c[2] - b[2]];
  const m = Math.hypot(...v1) * Math.hypot(...v2);
  if (!m) return NaN;
  const cos = Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2]) / m));
  return deg(Math.acos(cos));
}

/**
 * Knee, hip and back-from-vertical angles from the model's 3D world landmarks for one frame
 * and one side ("L" or "R"). Unlike the 2D angles these do not change with camera angle, but
 * they are only as good as the model's depth guess. Returns null when the landmarks are
 * missing or not confident enough. back = 0 means the trunk is vertical, 90 means horizontal.
 */
export function angles3D(wl, side, minVis = 0.5) {
  if (!wl) return null;
  const get = (name) => { const p = wl[LM[side][name]]; return p && (p.v ?? 1) >= minVis ? [p.x, p.y, p.z] : null; };
  const sh = get("shoulder"), hp = get("hip"), kn = get("knee"), an = get("ankle");
  if (!sh || !hp || !kn || !an) return null;
  const trunk = [sh[0] - hp[0], sh[1] - hp[1], sh[2] - hp[2]];
  const len = Math.hypot(...trunk);
  return {
    knee: angleAt3(hp, kn, an),
    hip: angleAt3(sh, hp, kn),
    back: len ? deg(Math.acos(Math.min(1, Math.abs(trunk[1]) / len))) : NaN,
  };
}

/** Elbow / knee / hip angles and torso lean at sample i. */
export function jointAngles(s, i) {
  return {
    elbow: angleAt(P(s, "shoulder", i), P(s, "elbow", i), P(s, "wrist", i)),
    knee: angleAt(P(s, "hip", i), P(s, "knee", i), P(s, "ankle", i)),
    hip: angleAt(P(s, "shoulder", i), P(s, "hip", i), P(s, "knee", i)),
    lean: torsoLean(P(s, "shoulder", i), P(s, "hip", i), s.dir),
  };
}

export const argExtreme = (v, from, to, better) => {
  let best = from;
  for (let i = from; i <= to; i++) if (better(v[i], v[best])) best = i;
  return best;
};

/** [min, max] of arr over indices a..b inclusive. */
export const range = (arr, a, b) => {
  let lo = Infinity, hi = -Infinity;
  for (let i = a; i <= b; i++) { if (arr[i] < lo) lo = arr[i]; if (arr[i] > hi) hi = arr[i]; }
  return [lo, hi];
};

/** Grade a value: "lte" = lower is better (pass at <= passAt, warn at <= warnAt). */
export function grade(value, passAt, warnAt, dir = "lte") {
  if (!isNum(value)) return "na";
  const ok = dir === "lte" ? value <= passAt : value >= passAt;
  if (ok) return "pass";
  const half = dir === "lte" ? value <= warnAt : value >= warnAt;
  return half ? "warn" : "fail";
}

/** Build a check record. */
export const check = (id, label, value, unit, status, extra = {}) => ({
  id, label, value: isNum(value) ? value : null, unit, status, weight: 1, ...extra,
});
