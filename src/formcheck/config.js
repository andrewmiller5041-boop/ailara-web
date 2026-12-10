// Form Check: every tunable number in one place.
//
// TODO: validate. NONE of these thresholds are validated against real lifters.
// They are unreviewed coaching heuristics for 2D pose landmarks, checked so far
// only against synthetic skeleton data (tests/formcheck-synth.mjs). They are not
// clinical or competition standards. Tune them on real recorded sets and have a
// qualified coach review them before the numbers are relied on.
//
// A threshold is { pass, warn, dir }:
//   dir "lte": lower is better. value <= pass is a pass, value <= warn is a warning, else a fail.
//   dir "gte": higher is better, mirrored.
// Units are noted per entry. "torso" = shoulder-to-hip length, so values do not
// depend on how big the lifter appears in frame.

const lte = (pass, warn) => ({ pass, warn, dir: "lte" });
const gte = (pass, warn) => ({ pass, warn, dir: "gte" });

export const THRESHOLDS = {
  // ── side view ──────────────────────────────────────────────────────────────
  squat: {
    rep: { minProm: 0.35, minRepSeconds: 1.2 },  // hip travel in torsos; shortest rep
    depth: lte(5, 15),        // deg: thigh angle above horizontal at the bottom (<= 0 is below parallel)
    lean: lte(60, 70),        // deg: torso lean from vertical at the bottom
    hipsRise: lte(12, 22),    // deg: worst extra torso lean during the first 2/3 of the ascent
    barPath: lte(0.3, 0.45),  // torsos: bar (shoulder) drift from mid-foot
    heels: lte(0.05, 0.1),    // torsos: heel lift vs the standing frame
  },
  deadlift: {
    rep: { minProm: 0.5, minRepSeconds: 1.5 },
    barClose: lte(0.25, 0.4),   // torsos: bar (wrist) drift from mid-foot
    hipsShoot: lte(8, 15),      // deg: extra torso lean from the floor to the bar passing the knee
    lockout: gte(168, 160),     // deg: min(hip, knee) angle at the top
    overextend: lte(8, 14),     // deg: torso lean from vertical at the top
  },
  bench: {
    rep: { minProm: 0.3, minRepSeconds: 1.2 },
    rom: lte(100, 115),         // deg: elbow angle at the bottom
    forearm: lte(12, 20),       // deg: forearm off vertical at the bottom
    lockout: gte(168, 160),     // deg: elbow angle at the top
    barPath: lte(0.5, 0.8),     // forearm-lengths: sideways bar travel
    tempo: gte(0.8, 0.5),       // s: lowering time
  },
  ohp: {
    rep: { minProm: 0.5, minRepSeconds: 1.0 },
    lockout: gte(168, 160),     // deg: elbow angle at the top
    stack: lte(0.2, 0.35),      // torsos: bar offset from mid-foot at the top
    lean: lte(10, 15),          // deg: torso lean from vertical at the top
    barPath: lte(0.35, 0.55),   // torsos: sideways bar travel on the way up
    pushPressKneeDeg: 150,      // deg: knee angle below this in the first third = leg drive (informational)
  },

  // ── front view ─────────────────────────────────────────────────────────────
  front: {
    squat: { rep: { minProm: 0.35, minRepSeconds: 1.2 } },
    deadlift: { rep: { minProm: 0.5, minRepSeconds: 1.5 } },
    ohp: { rep: { minProm: 0.5, minRepSeconds: 1.0 } },
    kneesIn: lte(0.1, 0.2),       // torsos: knee inward of the hip-ankle line
    hipShift: lte(0.12, 0.25),    // hip-widths: change in hip-centre offset from the ankles
    tilt: lte(3, 6),              // deg: change in hip or shoulder line tilt during the rep
    lockoutLevel: lte(0.06, 0.12),// torsos: left/right wrist height difference at the top
    sideLean: lte(0.08, 0.15),    // torsos: change in sideways trunk lean
  },

  // ── pipeline ───────────────────────────────────────────────────────────────
  pipeline: {
    minVisibility: 0.3,   // landmark visibility below this is treated as missing
    minCoverage: 0.5,     // fraction of frames that must show shoulder and hip
    minTorso: 0.04,       // smallest believable torso length, in image heights
    minFrames: 10,
    torsoToHeight: 0.288, // shoulder-joint to hip-joint length as a fraction of standing height (scale for m/s)
  },
};

/** Grade a value against a { pass, warn, dir } threshold. Returns pass | warn | fail | na. */
export function gradeBy(value, t) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "na";
  const better = (a, b) => (t.dir === "lte" ? a <= b : a >= b);
  if (better(value, t.pass)) return "pass";
  return better(value, t.warn) ? "warn" : "fail";
}

/**
 * Every check id a lift can emit, as "lift:id" (side view) or "front-lift:id"
 * (front view). The corrective KB links to these via form_analysis_links, and a
 * test asserts this list matches what the code really emits.
 */
export const CHECK_IDS = {
  squat: ["depth", "lean", "hips-rise", "bar-path", "heels", "knee"],
  deadlift: ["bar-close", "hips-shoot", "lockout", "overextend"],
  bench: ["rom", "forearm", "lockout", "bar-path", "tempo"],
  ohp: ["lockout", "stack", "lean", "bar-path", "leg-drive"],
  "front-squat": ["knees-in", "hip-shift", "uneven-hips", "uneven-shoulders"],
  "front-deadlift": ["hip-shift", "uneven-hips", "uneven-shoulders", "uneven-lockout"],
  "front-ohp": ["uneven-lockout", "uneven-shoulders", "side-lean"],
};

export const ALL_CHECK_LINKS = Object.entries(CHECK_IDS).flatMap(([lift, ids]) => ids.map((id) => `${lift}:${id}`));
