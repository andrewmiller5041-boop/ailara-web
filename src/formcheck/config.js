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

/**
 * Feature flags for Form Check.
 * causeClaims: show which muscles are "commonly associated" with a movement pattern, the
 * four-step corrective plan, and NASM references. OFF on purpose: the muscle and exercise
 * content in corrective.js has not been checked against a CES source or reviewed by a
 * certified professional, and the checks themselves are unvalidated on real clips. With it
 * off, Form Check reports only what it measured. Turn it on only after the content is
 * rewritten from open, citable sources and reviewed (see docs/CORRECTIVE-KB.md).
 *
 * correctionIdeas: show 'ideas to work on this' under each flagged pattern: foam rolling, stretches, strengthening
 * and practice in the lift, plus why it is worth working on and a way to check it again. Unlike causeClaims it makes
 * no claim about which muscles are tight or weak and no injury forecast. ON because the owner asked for it. The
 * exercise lists are original wording but have not been reviewed by a certified professional yet.
 */
export const FEATURES = { causeClaims: false, correctionIdeas: true };

export const THRESHOLDS = {
  // ── side view ──────────────────────────────────────────────────────────────
  squat: {
    rep: { minProm: 0.35, minRepSeconds: 1.2, scaleProm: true },  // hip travel in torsos; shortest rep. scaleProm: see pipeline.smallReps
    depth: lte(5, 15),        // NOT USED: depth is shown as a measurement, not judged (it flagged 10 of 15 good squat clips). Kept for reference.
    lean: lte(60, 70),        // deg: torso lean from vertical at the bottom
    hipsRise: lte(12, 22),    // deg: worst extra torso lean during the first 2/3 of the ascent
    barPath: lte(0.3, 0.45),  // torsos: bar (shoulder) drift from mid-foot
    heels: lte(0.05, 0.1),    // torsos: heel lift vs the standing frame
    tempo: gte(1.0, 0.6),     // NOT USED: descent time is shown as a measurement, not judged (it flagged 12 of 15 good squat clips)
    stand: gte(165, 155),     // deg: min(hip, knee) angle at the top of the rep (full stand-up)
    // Loosened from 0.08/0.15: every good squat clip on the tuning lifters (S001-S017 of the seven-exercise set) was flagged.
    // Their median reading was 0.13 and the 85th percentile 0.36. Bad clips read the same, so this does not detect the
    // dataset's faults. Held-out lifters (S018-S026): none of the good clips are flagged. Skipped when the feet are hard to see.
    footDrift: lte(0.3, 0.5),   // torsos: how far the ankle slides sideways during the rep // TODO: validate
  },
  deadlift: {
    rep: { minProm: 0.5, minRepSeconds: 1.5 },
    // barClose, lockout and footDrift were loosened after they flagged most good MyDeadlift clips (81%, 69%, 67%).
    // Fitted to good clips from the tuning lifters (S01-S04) only; the held-out lifters (S05-S07) were checked afterwards.
    barClose: lte(0.45, 0.65),  // torsos: bar (wrist) drift from mid-foot. Good lifters reached 0.34 (median) and 0.54 (85th percentile)
    hipsShoot: lte(8, 15),      // deg: extra torso lean from the floor to the bar passing the knee
    // Knee angle when the bar leaves the floor (180 = straight). Set on the MyDeadlift tuning lifters (S01-S04), then
    // checked once on S05-S07: 83% of rounded-back clips failed it and 10% of good clips did, but one held-out lifter's
    // good reps were all flagged. Romanian and stiff-leg deadlifts start with straight knees on purpose.
    startKnee: lte(125, 140),   // deg: knee angle at the start of the pull // TODO: validate on more lifters
    lockout: gte(160, 148),     // deg: min(hip, knee) angle at the top. Good lifters reached 165 (median) and 151 (15th percentile)
    overextend: lte(8, 14),     // deg: torso lean from vertical at the top
    tempo: gte(0.8, 0.5),       // NOT USED: lowering time is shown as a measurement, not judged
    footDrift: lte(0.2, 0.35),  // torsos: ankle slide during the rep. Skipped when the feet are hard to see (see pipeline.judgeMinVisibility)
  },
  bench: {
    rep: { minProm: 0.3, minRepSeconds: 1.2 },
    rom: lte(100, 115),         // deg: elbow angle at the bottom
    forearm: lte(12, 20),       // deg: forearm off vertical at the bottom
    lockout: gte(168, 160),     // deg: elbow angle at the top
    barPath: lte(0.5, 0.8),     // forearm-lengths: sideways bar travel
    tempo: gte(0.8, 0.5),       // NOT USED: lowering time is shown as a measurement, not judged
  },
  ohp: {
    // minOverhead: torsos the wrists must be above the shoulders at the top for a movement to count as a press rep. It
    // drops picking up and racking the weights, and lost tracking. In the front view of the labelled clips 599 of 612
    // detected reps topped out more than 0.6 above; those under 0.2 were dumbbell pickups or one badly tracked clip.
    rep: { minProm: 0.5, minRepSeconds: 1.0, scaleProm: true, minOverhead: 0.2 }, // TODO: validate
    lockout: gte(168, 160),     // deg: elbow angle at the top
    stack: lte(0.2, 0.35),      // torsos: bar offset from mid-foot at the top
    lean: lte(10, 15),          // deg: torso lean from vertical at the top
    barPath: lte(0.35, 0.55),   // torsos: sideways bar travel on the way up
    pushPressKneeDeg: 150,      // deg: knee angle below this in the first third = leg drive (informational)
    tempo: gte(0.8, 0.5),       // NOT USED: lowering time is shown as a measurement, not judged
    // Loosened a little from 0.08/0.15 (press foot drift was already low: median 0.05). Tuning lifters: good clips flagged
    // 4 of 15 before, 2 of 15 now; held-out lifters: 0 of 6 either way. Skipped when the feet are hard to see.
    footDrift: lte(0.15, 0.3),  // torsos: ankle slide during the rep // TODO: validate
  },

  // ── front view ─────────────────────────────────────────────────────────────
  front: {
    squat: { rep: { minProm: 0.35, minRepSeconds: 1.2, scaleProm: true } },
    deadlift: { rep: { minProm: 0.5, minRepSeconds: 1.5 } },
    ohp: { rep: { minProm: 0.5, minRepSeconds: 1.0, scaleProm: true, minOverhead: 0.2 } },
    kneesIn: lte(0.1, 0.2),       // torsos: knee inward of the hip-ankle line
    // hipShift and the three tilt limits flagged most GOOD front-view clips (hip shift 9 of 17 squat clips, uneven hips
    // 11 of 17, uneven shoulders 13 of 17 in the squat and 16 of 17 in the press, on the tuning lifters S001-S017), and
    // flagged bad clips no more often, so they were loosened. In the press the shoulder line tilts 17 degrees at the
    // median on good clips (the shoulders rise and rotate as the arms go up), which is why it has its own limit. Set from
    // good-clip percentiles on the tuning lifters (pass near the 80th, warn near the 90th), then checked once on S018-S026.
    // The front deadlift shares the squat limits: there are no front deadlift clips to tune on.
    hipShift: lte(0.25, 0.4),     // hip-widths: change in hip-centre offset from the ankles // TODO: validate
    tiltHips: lte(10, 25),        // deg: change in hip line tilt during the rep // TODO: validate
    tiltShoulders: lte(15, 25),   // deg: change in shoulder line tilt during the rep (squat, deadlift) // TODO: validate
    tiltShouldersOhp: lte(25, 40),// deg: change in shoulder line tilt during the rep (press) // TODO: validate
    lockoutLevel: lte(0.06, 0.12),// torsos: left/right wrist height difference at the top
    sideLean: lte(0.08, 0.15),    // torsos: change in sideways trunk lean
    trunkSway: lte(0.1, 0.2),     // torsos: side-to-side range of (shoulders - hips) during the rep
    // Loosened from 0.08/0.15 using front-view squat and press clips from the seven-exercise set. On the tuning lifters
    // (S001-S017) good clips flagged: squat 6 of 17 -> 1 of 16, press 5 of 17 -> 0 of 15 (the rest were not judged because
    // the feet were hard to see). Held-out lifters (S018-S026): squat 3 of 8 -> 0 of 8, press 1 of 8 -> 0 of 7. Bad clips
    // read the same as good ones, so this does not detect the dataset's faults.
    // Skipped when the feet are hard to see (see pipeline.judgeMinVisibility).
    footDrift: lte(0.2, 0.35),    // torsos: ankle-midpoint slide during the rep // TODO: validate
  },

  // ── across the whole set ───────────────────────────────────────────────────
  set: {
    minRepsForPace: 3,
    pace: lte(0.25, 0.4),         // coefficient of variation of rep durations
  },

  // ── equipment tracking (plate finder). TODO: validate on real clips. ──────
  tracker: {
    plateDiameterM: 0.45,    // full-size 45 lb / 20 kg plate. The app lets the lifter change it.
    plateRadiusTorso: [0.2, 0.7], // search range for the plate radius, in torso lengths
    cropScale: 1.6,          // crop half-size = this x the largest radius
    edgeKeepFraction: 0.12,  // keep roughly this share of the strongest edge pixels
    minGradient: 60,         // absolute floor for an edge (Sobel |gx|+|gy|)
    radialAlign: 0.8,        // an edge only counts toward the radius if its gradient points along the radius
    radiusSlack: 0.25,       // once locked, the radius may change this much per frame
    followRadius: 0.8,       // once locked, look within this many radii of the last centre
    searchRadius: 1.0,       // first search: within this many max-radii of the hand or shoulder
    maxMisses: 6,            // frames without a plate before the lock is dropped
    minScore: 0.3,           // share of the circle that must be supported by edges
    minCoverage: 0.55,       // share of frames with a plate before we trust it for the set
    maxRadiusSpread: 0.3,    // (p90 - p10) / median radius; larger means we were not following one plate
  },

  // ── video quality gate (the two auxiliary tags from the FitAQA taxonomy, plus framing) ──
  quality: {
    visibilityWarn: 0.8,   // fraction of frames with shoulder and hip visible, below this = warn
    torsoWarn: 0.14,       // torso length in image heights, below this = "you look small"
    lumaWarn: 70,          // 0..255 median brightness, below this = dim
    lumaBad: 40,           // below this = very dark
    feetEdgeY: 0.97,       // ankle median y above this = feet at the bottom edge of the frame
    sideOnShoulderGap: 0.5,// side view: |left - right shoulder x| / torso above this = camera not side-on
    frontOnShoulderGap: 0.5,// front view: the same gap below this = camera not front-on
    minSampleFps: 8,
  },

  // ── tracking sanity ────────────────────────────────────────────────────────
  // A measurement past what a body can do means the pose tracker slipped (lost a limb, swapped left and right), not that
  // the lifter did something wrong. Such a rep is left out; if too many reps are like that the clip is not analysed.
  // The bounds are physical limits, not tuned. On 200 labelled squat and press clips, 6 of the 7 clips with under 80% body
  // visibility had such reps, against 10 of 182 with over 90% (tracking also slips with good framing). The share is a
  // judgement call. TODO: validate on real phone clips.
  plausible: {
    bounds: { lean: 90, heels: 0.5 }, // lean: deg from vertical (a torso past horizontal); heels: torsos of heel lift
    maxBadRepShare: 0.25,             // this share of reps, or more, with an impossible value = "couldn't track this clip"
  },

  // ── pipeline ───────────────────────────────────────────────────────────────
  pipeline: {
    minVisibility: 0.3,   // landmark visibility below this is treated as missing
    // A joint group seen less than this on average over a rep is not judged (foot drift is skipped). On MyDeadlift the
    // lifter whose ankle was visible 53% of the time read 0.61 torsos of "drift" on good reps; those with 86-96% read 0.08-0.30.
    judgeMinVisibility: 0.7,  // TODO: validate
    // Short-range reps are still reps. For lifts with scaleProm (squat, overhead press), a rep has to travel `share` of the
    // set's typical rep, never more than the lift's minProm and never less than `floor` of it, so a bump much smaller
    // than the set's reps is still ignored. With a fixed limit, poor-form sets in the labelled clips lost reps (a press counted 1 of 16,
    // squats 3 of 16 and 7 of 14+). Chosen on the tuning lifters S001-S017 (front view, counts read from the signal) and
    // checked once on S018-S026. Deadlift and bench are not scaled: deadlift counts did not change, and there are no
    // bench clips. minReps stops one stray blip in a still clip counting as a set.
    smallReps: { floor: 0.4, share: 0.4, minReps: 3 },  // TODO: validate
    minCoverage: 0.5,     // fraction of frames that must show shoulder and hip
    minTorso: 0.04,       // smallest believable torso length, in image heights
    minFrames: 10,
    restFraction: 0.05,   // a rep starts/ends when the signal leaves this fraction of its range from the resting position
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
 * (front view), plus "set:" checks computed across the whole set. The corrective
 * KB links to these via form_analysis_links, and a test asserts this list
 * matches what the code really emits.
 */
export const CHECK_IDS = {
  squat: ["depth", "lean", "hips-rise", "bar-path", "heels", "knee", "tempo", "stand", "foot-drift"],
  deadlift: ["bar-close", "hips-shoot", "start-position", "lockout", "overextend", "tempo", "foot-drift"],
  bench: ["rom", "forearm", "lockout", "bar-path", "tempo"],
  ohp: ["lockout", "stack", "lean", "bar-path", "leg-drive", "tempo", "foot-drift"],
  "front-squat": ["knees-in", "hip-shift", "uneven-hips", "uneven-shoulders", "trunk-sway", "foot-drift"],
  "front-deadlift": ["hip-shift", "uneven-hips", "uneven-shoulders", "uneven-lockout", "trunk-sway", "foot-drift"],
  "front-ohp": ["uneven-lockout", "uneven-shoulders", "side-lean", "foot-drift"],
  set: ["pace"],
};

export const ALL_CHECK_LINKS = Object.entries(CHECK_IDS).flatMap(([lift, ids]) => ids.map((id) => `${lift}:${id}`));

// ── quality dimensions (after the six shared by FitAQA, arXiv 2608.08736) ─────
export const DIMENSIONS = [
  { id: "alignment", label: "Alignment", blurb: "Joint and torso positions, bar path" },
  { id: "symmetry", label: "Symmetry", blurb: "Left and right matching" },
  { id: "stability", label: "Stability", blurb: "Staying planted and steady" },
  { id: "coordination", label: "Coordination", blurb: "Body parts moving together" },
  { id: "tempo", label: "Tempo", blurb: "Control and rhythm" },
  { id: "completeness", label: "Completeness", blurb: "Full range and lockout" },
];

/** Which dimension each check belongs to. Every id in CHECK_IDS must be listed (a test enforces it). */
export const CHECK_DIM = {
  "squat:depth": "completeness", "squat:lean": "alignment", "squat:hips-rise": "coordination", "squat:bar-path": "alignment",
  "squat:heels": "alignment", "squat:knee": "alignment", "squat:tempo": "tempo", "squat:stand": "completeness", "squat:foot-drift": "stability",
  "deadlift:bar-close": "alignment", "deadlift:hips-shoot": "coordination", "deadlift:start-position": "alignment", "deadlift:lockout": "completeness",
  "deadlift:overextend": "alignment", "deadlift:tempo": "tempo", "deadlift:foot-drift": "stability",
  "bench:rom": "completeness", "bench:forearm": "alignment", "bench:lockout": "completeness", "bench:bar-path": "alignment", "bench:tempo": "tempo",
  "ohp:lockout": "completeness", "ohp:stack": "alignment", "ohp:lean": "alignment", "ohp:bar-path": "alignment",
  "ohp:leg-drive": "coordination", "ohp:tempo": "tempo", "ohp:foot-drift": "stability",
  "front-squat:knees-in": "alignment", "front-squat:hip-shift": "symmetry", "front-squat:uneven-hips": "symmetry",
  "front-squat:uneven-shoulders": "symmetry", "front-squat:trunk-sway": "stability", "front-squat:foot-drift": "stability",
  "front-deadlift:hip-shift": "symmetry", "front-deadlift:uneven-hips": "symmetry", "front-deadlift:uneven-shoulders": "symmetry",
  "front-deadlift:uneven-lockout": "symmetry", "front-deadlift:trunk-sway": "stability", "front-deadlift:foot-drift": "stability",
  "front-ohp:uneven-lockout": "symmetry", "front-ohp:uneven-shoulders": "symmetry", "front-ohp:side-lean": "symmetry", "front-ohp:foot-drift": "stability",
  "set:pace": "tempo",
};

/**
 * Where in the rep a check is judged: "ecc" (lowering), "con" (lifting), or
 * "all" (the whole rep). Used for the phase tabs and the flagged-phase markers.
 * For squat, ecc = the descent; for every other lift ecc = the lowering.
 */
export const CHECK_PHASE = {
  "squat:depth": "ecc", "squat:lean": "ecc", "squat:hips-rise": "con", "squat:bar-path": "all", "squat:heels": "ecc", "squat:knee": "ecc",
  "squat:tempo": "ecc", "squat:stand": "con", "squat:foot-drift": "all",
  "deadlift:bar-close": "con", "deadlift:hips-shoot": "con", "deadlift:start-position": "con", "deadlift:lockout": "con", "deadlift:overextend": "con",
  "deadlift:tempo": "ecc", "deadlift:foot-drift": "all",
  "bench:rom": "ecc", "bench:forearm": "ecc", "bench:lockout": "con", "bench:bar-path": "all", "bench:tempo": "ecc",
  "ohp:lockout": "con", "ohp:stack": "con", "ohp:lean": "con", "ohp:bar-path": "con", "ohp:leg-drive": "con", "ohp:tempo": "ecc", "ohp:foot-drift": "all",
  "front-squat:knees-in": "all", "front-squat:hip-shift": "all", "front-squat:uneven-hips": "all", "front-squat:uneven-shoulders": "all",
  "front-squat:trunk-sway": "all", "front-squat:foot-drift": "all",
  "front-deadlift:hip-shift": "all", "front-deadlift:uneven-hips": "all", "front-deadlift:uneven-shoulders": "all",
  "front-deadlift:uneven-lockout": "con", "front-deadlift:trunk-sway": "all", "front-deadlift:foot-drift": "all",
  "front-ohp:uneven-lockout": "con", "front-ohp:uneven-shoulders": "all", "front-ohp:side-lean": "con", "front-ohp:foot-drift": "all",
  "set:pace": "all",
};

/** Things a single 2D camera cannot reliably see. Shown to the user so silence is never read as "fine". */
export const LIMITS_2D = [
  "Hip or shoulder rotation, and shoulder blade position",
  "Whether your spine is rounding or staying neutral (the deadlift start-position check sees knee angle, not the spine)",
  "Head and neck position",
  "Anything hidden behind your body or the bar from the camera's angle",
];
