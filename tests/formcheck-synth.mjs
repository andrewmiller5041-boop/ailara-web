// Synthetic side-on "lifter" for testing src/formcheck/analysis.js.
// World coords are metres, y UP, lifter faces +x. Poses are hand-built key
// positions; a rep interpolates between pose A and pose B with cosine easing.
// Output matches the shape produced by the browser pose extractor:
//   [{ t, lm: [{x,y,v} * 33] | null }]

const LEFT = { shoulder: 11, elbow: 13, wrist: 15, hip: 23, knee: 25, ankle: 27, heel: 29, toe: 31 };
const RIGHT = { shoulder: 12, elbow: 14, wrist: 16, hip: 24, knee: 26, ankle: 28, heel: 30, toe: 32 };

const FEET = { ankle: [0, 0.08], heel: [-0.05, 0.0], toe: [0.2, 0.0] };
const lerp = (a, b, u) => a + (b - a) * u;
const ease = (u) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, u)));

/** Pose = { shoulder:[x,y], elbow, wrist, hip, knee, ankle, heel, toe } */
const pose = (o) => ({ ...FEET, ...o });

// ── key poses ────────────────────────────────────────────────────────────────
export const POSES = {
  squat: {
    A: pose({ shoulder: [0.03, 1.4], elbow: [0.0, 1.2], wrist: [0.15, 1.35], hip: [0, 0.93], knee: [0.02, 0.5] }),
    good: pose({ shoulder: [0.08, 0.78], elbow: [0.06, 0.62], wrist: [0.2, 0.75], hip: [-0.22, 0.4], knee: [0.2, 0.45] }),
    shallow: pose({ shoulder: [0.08, 1.0], elbow: [0.06, 0.85], wrist: [0.2, 0.95], hip: [-0.22, 0.66], knee: [0.2, 0.45] }),
  },
  deadlift: {
    A: pose({ shoulder: [0.11, 0.85], elbow: [0.09, 0.58], wrist: [0.08, 0.3], hip: [-0.25, 0.55], knee: [0.15, 0.48] }),
    B: pose({ shoulder: [0.0, 1.4], elbow: [0.02, 1.1], wrist: [0.04, 0.88], hip: [0, 0.93], knee: [0.02, 0.5] }),
    // stiff-legged start: knees almost straight, hips high
    Astiff: pose({ shoulder: [0.25, 1.15], elbow: [0.2, 0.7], wrist: [0.12, 0.3], hip: [-0.14, 0.92], knee: [0.05, 0.46] }),
    // lockout leaning back
    Bback: pose({ shoulder: [-0.2, 1.36], elbow: [-0.17, 1.08], wrist: [-0.12, 0.86], hip: [0, 0.93], knee: [0.02, 0.5] }),
  },
  bench: {
    // lying on the bench: shoulder fixed, arm moves
    A: pose({ shoulder: [0, 0.55], elbow: [0.17, 0.57], wrist: [0.17, 0.84], hip: [-0.5, 0.55], knee: [-0.9, 0.75] }),
    B: pose({ shoulder: [0, 0.55], elbow: [0.045, 0.84], wrist: [0.05, 1.1], hip: [-0.5, 0.55], knee: [-0.9, 0.75] }),
    // short ROM: bar stops well above the chest (elbows still ~130°)
    Ashort: pose({ shoulder: [0, 0.55], elbow: [0.17, 0.7], wrist: [0.17, 0.92], hip: [-0.5, 0.55], knee: [-0.9, 0.75] }),
  },
  ohp: {
    A: pose({ shoulder: [0.03, 1.4], elbow: [0.12, 1.18], wrist: [0.1, 1.45], hip: [0, 0.93], knee: [0.02, 0.5] }),
    B: pose({ shoulder: [0.03, 1.4], elbow: [0.03, 1.69], wrist: [0.04, 1.95], hip: [0, 0.93], knee: [0.02, 0.5] }),
    // lean back at lockout: shoulders pushed back/up, hips fixed
    Bback: pose({ shoulder: [-0.15, 1.37], elbow: [-0.14, 1.66], wrist: [0.04, 1.9], hip: [0, 0.93], knee: [0.02, 0.5] }),
  },
};

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Blend pose A→B at progress u. `lag` maps joint name → function(u)→u' so
 * individual joints can move earlier/later (e.g. hips shooting up).
 */
function blend(A, B, u, lag = {}) {
  const out = {};
  for (const k of Object.keys(A)) {
    const uu = lag[k] ? lag[k](u) : u;
    out[k] = [lerp(A[k][0], B[k][0], uu), lerp(A[k][1], B[k][1], uu)];
  }
  return out;
}

/**
 * Generate frames. opts:
 *  A, B          poses (progress 0 = A, 1 = B)
 *  reps          number of reps
 *  up, down      seconds for A→B and B→A
 *  hold          seconds paused at B
 *  rest          seconds paused at A between reps (also lead-in/out)
 *  fps, noise, seed, lag, K (image scale), missing (fn(i)→bool drops the frame)
 */
export function generate(opts) {
  const { A, B, reps = 3, up = 1.5, down = 1.5, hold = 0.3, rest = 1.0, fps = 20, noise = 0, seed = 7, lag, missing, K = 0.43, post } = opts;
  const rnd = mulberry32(seed);
  const profile = []; // list of progress values per frame
  const push = (dur, f) => { const n = Math.round(dur * fps); for (let i = 0; i < n; i++) profile.push(f(n === 1 ? 1 : i / (n - 1))); };
  push(rest, () => 0);
  for (let r = 0; r < reps; r++) {
    push(up, (x) => ease(x));
    push(hold, () => 1);
    push(down, (x) => 1 - ease(x));
    push(rest, () => 0);
  }
  const frames = profile.map((u, i) => {
    const t = i / fps;
    if (missing && missing(i)) return { t, lm: null };
    const p = blend(A, B, u, lag);
    if (post) post(p, u);
    const lm = Array.from({ length: 33 }, () => ({ x: 0, y: 0, v: 0 }));
    for (const [name, idx] of Object.entries(LEFT)) {
      lm[idx] = project(p[name], K, noise, rnd, 0.99);
      lm[RIGHT[name]] = project([p[name][0] + 0.02, p[name][1]], K, noise, rnd, 0.5); // far side, less visible
    }
    return { t, lm };
  });
  return frames;
}

function project([x, y], K, noise, rnd, v) {
  const n = () => (noise ? (rnd() - 0.5) * 2 * noise : 0);
  return { x: 0.5 + x * K + n(), y: 0.92 - y * K + n(), v };
}

/** Convenience: A→B where A = start pose. For squats pass A=standing, B=bottom. */
export const set = (lift, variant = {}) => {
  const P = POSES[lift];
  const { B: bName, ...rest } = variant;
  return generate({ A: P.A, B: P[bName || "B"] || P.good, ...rest });
};

// ── FRONT VIEW ──────────────────────────────────────────────────────────────
// Subject's LEFT appears at +x. Pose = { L: {joint:[x,y]}, R: {...} }.
/**
 * Front pose. o: { hipY, kneeX (abs, outward-positive), kneeY, shiftX, hipTilt (L hip higher by m),
 * shoulderY, shoulderTilt, wristLY, wristRY, wristX }
 */
export function frontPose(o = {}) {
  const {
    hipY = 0.93, kneeY = 0.5, kneeX = 0.11, shiftX = 0, hipTilt = 0,
    shoulderY = 1.4, shoulderTilt = 0, elbowY = 1.2, wristLY = 1.0, wristRY = 1.0, wristX = 0.3,
  } = o;
  const mk = (sg, hy, sy, wy) => ({
    shoulder: [sg * 0.2, sy], elbow: [sg * (wristX - 0.02), elbowY], wrist: [sg * wristX, wy],
    hip: [sg * 0.1 + shiftX, hy], knee: [sg * kneeX + shiftX * 0.5, kneeY], ankle: [sg * 0.12, 0.08],
    heel: [sg * 0.12, 0.0], toe: [sg * 0.12, 0.03],
  });
  return { L: mk(+1, hipY + hipTilt, shoulderY + shoulderTilt, wristLY), R: mk(-1, hipY - hipTilt, shoulderY - shoulderTilt, wristRY) };
}

export function generateFront(opts) {
  const { A, B, reps = 3, up = 1.5, down = 1.5, hold = 0.3, rest = 1.0, fps = 20, noise = 0, seed = 7, K = 0.43 } = opts;
  const rnd = mulberry32(seed);
  const profile = [];
  const push = (dur, fn) => { const n = Math.round(dur * fps); for (let i = 0; i < n; i++) profile.push(fn(n === 1 ? 1 : i / (n - 1))); };
  push(rest, () => 0);
  for (let r = 0; r < reps; r++) { push(up, (x) => ease(x)); push(hold, () => 1); push(down, (x) => 1 - ease(x)); push(rest, () => 0); }
  return profile.map((u, i) => {
    const lm = Array.from({ length: 33 }, () => ({ x: 0, y: 0, v: 0 }));
    for (const [sd, map] of [["L", LEFT], ["R", RIGHT]]) {
      for (const [name, idx] of Object.entries(map)) {
        const a = A[sd][name], b = B[sd][name];
        lm[idx] = project([lerp(a[0], b[0], u), lerp(a[1], b[1], u)], K, noise, rnd, 0.99);
      }
    }
    return { t: i / fps, lm };
  });
}
