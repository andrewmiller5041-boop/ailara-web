// Form Check: per-lift definitions (side view): how to detect reps and what to check.
//
// All thresholds live in ./config.js (marked TODO: validate). Nothing numeric
// that decides pass or fail should be hard-coded here. Each check returns
// pass / warn / fail (or na) plus a value shown to the user.

import { P, midfootX, jointAngles, fromVertical, check, range, argExtreme, isNum, deg, ankleDrift } from "./geometry.js";
import { THRESHOLDS as T, gradeBy } from "./config.js";

const at = (s, joint, axis, i) => s.j[joint][axis][i];
const lowestIndex = (arr, a, b) => argExtreme(arr, a, b, (x, y) => x > y); // image y grows downward

/** Max |x - midfoot| of a joint over a..b, in torso lengths. */
function maxDriftFromMidfoot(s, joint, a, b) {
  let m = 0;
  for (let i = a; i <= b; i++) m = Math.max(m, Math.abs(at(s, joint, "x", i) - midfootX(s, i)));
  return m / s.torso;
}

const pct = (v) => Math.round(v * 100);
const r0 = (v) => Math.round(v);

/** Seconds spent lowering (the eccentric phase) for this rep. */
const eccSeconds = (s, phases) => (phases.ecc[1] > phases.ecc[0] ? s.t[phases.ecc[1]] - s.t[phases.ecc[0]] : NaN);
const secs = (v) => (isNum(v) ? v.toFixed(1) : "–");

/** Mean landmark visibility (0..1) of the named joints over samples a..b. Series without visibility data count as fully visible. */
function meanVisibility(s, names, a, b) {
  if (!s.vis) return 1;
  let sum = 0, n = 0;
  for (const name of names) for (let i = a; i <= b; i++) { sum += s.vis[name][i]; n++; }
  return n ? sum / n : 1;
}

/** Shared "stay planted" check: stability dimension. */
const footDriftCheck = (s, rep, t) => {
  const d = ankleDrift(s, rep.start, rep.end);
  // Not judged when the feet were hard to see: a half-hidden ankle jumps around and reads as "sliding".
  const seen = meanVisibility(s, ["ankle", "heel", "toe"], rep.start, rep.end);
  if (seen < T.pipeline.judgeMinVisibility) {
    return check("foot-drift", "Feet stay planted", d, " torso", "na", {
      detail: "Your feet were partly hidden in the video, so foot movement wasn't judged",
      tip: "Film with your whole body and both feet in frame, with nothing in front of them, and we can check this too.",
    });
  }
  return check("foot-drift", "Feet stay planted", d, " torso", gradeBy(d, t.footDrift), {
    detail: d > t.footDrift.pass ? `Feet slid about ${pct(d)}% of a torso-length` : "Feet stayed planted",
    tip: "Your feet moved during the rep. Set your stance, grip the floor and keep the same foot position from the first rep to the last.",
  });
};

export const LIFTS = {
  // ── SQUAT ──────────────────────────────────────────────────────────────────
  squat: {
    id: "squat",
    label: "Squat",
    blurb: "Back or front squat",
    anchor: "max",              // bottom of the squat = lowest hip
    ...T.squat.rep,
    barJoint: "shoulder",       // bar rests on the upper back/shoulders
    signal: (s) => s.j.hip.y,
    setup: [
      "Film from your side, with the camera at about hip height.",
      "Keep your whole body in frame, feet included, about 2–3 m away.",
      "Start recording 2 seconds before your first rep and stand tall between reps.",
    ],
    evaluate({ s, rep, phases }) {
      const t = T.squat;
      const b = rep.peak; // bottom
      const hip = P(s, "hip", b), knee = P(s, "knee", b);
      // thigh angle vs horizontal: >0 = hip still above knee (above parallel)
      const thigh = deg(Math.atan2(knee[1] - hip[1], Math.abs(knee[0] - hip[0])));
      const angB = jointAngles(s, b);
      // worst torso-lean increase across the first two-thirds of the ascent
      const upTo = Math.min(rep.end, b + Math.max(1, Math.round(((rep.end - b) * 2) / 3)));
      let leanRise = -Infinity;
      for (let i = b; i <= upTo; i++) leanRise = Math.max(leanRise, jointAngles(s, i).lean - angB.lean);
      const drift = maxDriftFromMidfoot(s, "bar", rep.start, rep.end);
      // Heel lift above where it started (image y grows downward): at the bottom, or partway down if it stays up for 3
      // frames. A shorter jump is tracking jitter, and an impossible value partway down is ignored so one spike can't get
      // the whole rep thrown out by the tracking gate. On the labelled squat clips this is a small change: bad-form sets
      // flagged went from 5 of 23 to 6, good-form sets from 6 of 21 to 7.
      const lift = (i) => (at(s, "heel", "y", rep.start) - at(s, "heel", "y", i)) / s.torso;
      let heelRise = lift(b);
      for (let i = rep.start; i + 2 <= b; i++) {
        const held = Math.min(lift(i), lift(i + 1), lift(i + 2));
        if (held <= T.plausible.bounds.heels) heelRise = Math.max(heelRise, held);
      }
      // A half-hidden heel jumps around and reads as "lifting", so it is not judged (same limit as foot drift).
      const heelSeen = meanVisibility(s, ["heel", "toe"], rep.start, b) >= T.pipeline.judgeMinVisibility;
      const down = eccSeconds(s, phases);
      const topAng = jointAngles(s, rep.end);
      const stood = Math.min(topAng.hip, topAng.knee);

      return [
        // Depth and tempo are shown as measurements, not judged: they are standards (hip crease below the knee, a lowering
        // time) that flagged most good clips in the labelled data and flagged bad clips no more often.
        check("depth", "Depth", thigh, "°", "na",
          {
            detail: thigh <= 0 ? `Hips ${r0(-thigh)}° below parallel` : `Hips ${r0(thigh)}° above parallel`,
            measure: thigh <= 0 ? `${r0(-thigh)}° below parallel` : `${r0(thigh)}° above parallel`,
          }),
        check("lean", "Torso angle at the bottom", angB.lean, "°", gradeBy(angB.lean, t.lean),
          {
            comp: "forward-lean",
            detail: `${r0(angB.lean)}° forward lean`,
            tip: "Keep your chest up out of the hole: brace harder, push your knees out and think \"elbows under the bar\".",
          }),
        check("hips-rise", "Chest and hips rise together", leanRise, "°", gradeBy(leanRise, t.hipsRise),
          {
            comp: "forward-lean",
            detail: leanRise > t.hipsRise.pass ? `Torso tipped ${r0(leanRise)}° more forward on the way up` : "Torso angle held on the way up",
            tip: "Your hips are shooting up first. Drive your upper back into the bar and lead the ascent with your chest.",
          }),
        check("bar-path", "Bar stays over midfoot", drift, " torso", gradeBy(drift, t.barPath),
          {
            detail: `Bar drifted ${pct(drift)}% of a torso-length from mid-foot`,
            tip: "The bar wandered forward or back of mid-foot. Keep your weight over the middle of your foot the whole rep.",
          }),
        check("heels", "Heels stay down", heelRise, " torso", heelSeen ? gradeBy(heelRise, t.heels) : "na",
          {
            comp: "heels-rise",
            detail: !heelSeen ? "Your feet were partly hidden in the video, so heel contact wasn't judged"
              : heelRise > t.heels.pass ? `Heels lifted about ${pct(heelRise)}% of a torso-length` : "Heels stayed planted",
            tip: "Your heels came off the floor. Work on ankle mobility and sit back into your heels as you descend.",
          }),
        check("knee", "Knee angle at the bottom", angB.knee, "°", "na", { detail: `${r0(angB.knee)}° at the bottom`, measure: `${r0(angB.knee)}°` }),
        check("tempo", "Time going down", down, " s", "na",
          {
            detail: `${secs(down)} s going down`,
            measure: `${secs(down)} s`,
          }),
        check("stand", "Stand all the way up", stood, "°", gradeBy(stood, t.stand),
          {
            detail: `Hips and knees reached ${r0(stood)}° at the top`,
            tip: "Finish each rep standing tall with your hips and knees fully extended before you go back down.",
          }),
        footDriftCheck(s, rep, t),
      ];
    },
  },

  // ── DEADLIFT ───────────────────────────────────────────────────────────────
  deadlift: {
    id: "deadlift",
    label: "Deadlift",
    blurb: "Conventional or sumo",
    // The first variant is the default. A Romanian or stiff-leg deadlift starts with near-straight legs and no bar on the
    // floor, so the two checks that assume a floor pull are skipped for it (they would flag a correct lift).
    variants: [
      { id: "conventional", label: "Conventional or sumo", note: "Pulling from the floor." },
      { id: "romanian", label: "Romanian or stiff-leg", note: "Straight-leg hinge. We skip the start-position and hips-and-chest checks, which assume a floor pull." },
    ],
    anchor: "min",              // lockout = highest wrist
    ...T.deadlift.rep,
    barJoint: "wrist",
    signal: (s) => s.j.wrist.y,
    setup: [
      "Film from your side, camera at about hip height, 2–3 m away.",
      "Make sure your whole body and the bar are in frame the entire lift.",
      "Start recording before you grip the bar. Pause for a moment at the top and bottom of each rep.",
    ],
    evaluate({ s, rep, phases, variant }) {
      const t = T.deadlift;
      const floorPull = variant !== "romanian";
      const notFloorPull = "Skipped for a Romanian or stiff-leg deadlift, which doesn't start on the floor";
      const { start, peak } = rep;
      const drift = maxDriftFromMidfoot(s, "bar", start, peak);

      // first sample where the bar passes knee height
      let kneePass = peak;
      for (let i = start; i <= peak; i++) if (at(s, "bar", "y", i) <= at(s, "knee", "y", i)) { kneePass = i; break; }
      const hipsShot = jointAngles(s, kneePass).lean - jointAngles(s, start).lean;

      const top = jointAngles(s, peak);
      const lockout = Math.min(top.hip, top.knee);
      const absLean = Math.abs(top.lean);
      // Knee angle where the bar leaves the floor. A side camera has no spine points, so this does not measure
      // rounding. In the MyDeadlift test clips, the rounded-back pulls were the ones that started with straight legs.
      const startKnee = jointAngles(s, start).knee;

      return [
        check("bar-close", "Bar stays over midfoot", drift, " torso", gradeBy(drift, t.barClose),
          {
            detail: `Bar drifted ${pct(drift)}% of a torso-length from mid-foot`,
            tip: "Keep the bar dragging up your legs. Pull your lats down and \"push the floor away\" so the bar doesn't swing out.",
          }),
        check("hips-shoot", "Hips and chest rise together", hipsShot, "°", floorPull ? gradeBy(hipsShot, t.hipsShoot) : "na",
          floorPull ? {
            detail: hipsShot > t.hipsShoot.pass ? `Torso tipped ${r0(hipsShot)}° more horizontal before the bar reached the knee` : "Torso angle held off the floor",
            tip: "Your hips rose before the bar. Take the slack out of the bar, push the floor away, and keep your chest and hips moving up at the same speed.",
          } : { detail: notFloorPull }),
        check("start-position", "Hips start low enough", startKnee, "°", floorPull ? gradeBy(startKnee, t.startKnee) : "na",
          floorPull ? {
            detail: startKnee > t.startKnee.pass ? `Knees were only bent to ${r0(startKnee)}° at the start, so the hips began high` : `Knees bent to ${r0(startKnee)}° at the start`,
            tip: "Your knees were close to straight when the bar left the floor. Set your hips lower, with your knees bent and your chest up, before you pull. If you meant a Romanian or stiff-leg deadlift, pick that under your lift and this check is skipped.",
          } : { detail: notFloorPull }),
        check("lockout", "Full lockout", lockout, "°", gradeBy(lockout, t.lockout),
          {
            detail: `Hips and knees locked to ${r0(lockout)}°`,
            tip: "Finish the rep: squeeze your glutes and stand all the way tall.",
          }),
        check("overextend", "Stand tall without leaning back", absLean, "°", gradeBy(absLean, t.overextend),
          {
            comp: top.lean < 0 ? "low-back-arch" : null,
            detail: top.lean < -t.overextend.pass ? `Leaning back ${r0(absLean)}° at the top` : `${r0(absLean)}° from vertical at the top`,
            tip: "Stop at a tall, neutral stance. Leaning back at lockout just loads your lower back.",
          }),
        check("tempo", "Time lowering", eccSeconds(s, phases), " s", "na",
          {
            detail: `${secs(eccSeconds(s, phases))} s lowering`,
            measure: `${secs(eccSeconds(s, phases))} s`,
          }),
        footDriftCheck(s, rep, t),
      ];
    },
  },

  // ── BENCH PRESS ────────────────────────────────────────────────────────────
  bench: {
    id: "bench",
    label: "Bench press",
    blurb: "Barbell or dumbbell",
    anchor: "min",
    ...T.bench.rep,
    barJoint: "wrist",
    signal: (s) => s.j.wrist.y,
    setup: [
      "Film from the side of the bench, camera at about bench height, 2–3 m away.",
      "Your shoulder, elbow, wrist and hip on the camera side must stay visible.",
      "Start recording at lockout, before the first lowering.",
    ],
    evaluate({ s, rep, phases }) {
      const t = T.bench;
      const { start, peak, end } = rep;
      const wy = s.j.bar.y;
      const bottom = lowestIndex(wy, start, end);
      const angB = jointAngles(s, bottom);
      const forearmTilt = fromVertical(P(s, "elbow", bottom), P(s, "wrist", bottom));
      const top = jointAngles(s, peak);
      const [xlo, xhi] = range(s.j.bar.x, start, end);
      const forearm = Math.hypot(...P(s, "elbow", peak).map((v, k) => v - P(s, "wrist", peak)[k]));
      const travel = forearm > 0 ? (xhi - xlo) / forearm : NaN;
      const ecc = phases.ecc[1] > phases.ecc[0] ? s.t[phases.ecc[1]] - s.t[phases.ecc[0]] : NaN;

      return [
        check("rom", "Lower to the chest", angB.elbow, "°", gradeBy(angB.elbow, t.rom),
          {
            detail: `Elbows bent to ${r0(angB.elbow)}° at the bottom`,
            tip: "Bring the bar all the way down to your chest for a full range of motion.",
          }),
        check("forearm", "Forearm vertical at the bottom", forearmTilt, "°", gradeBy(forearmTilt, t.forearm),
          {
            detail: `Forearm ${r0(forearmTilt)}° off vertical`,
            tip: "Stack the bar over your wrist and elbow at the bottom. Adjust your grip width or foot position.",
          }),
        check("lockout", "Lockout", top.elbow, "°", gradeBy(top.elbow, t.lockout),
          {
            detail: `Elbows extended to ${r0(top.elbow)}°`,
            tip: "Press all the way to straight arms before the next rep.",
          }),
        check("bar-path", "Steady bar path", travel, " forearm", gradeBy(travel, t.barPath),
          {
            detail: `Bar moved sideways ${pct(travel)}% of a forearm-length`,
            tip: "The bar path wandered. Set your shoulder blades and press up and slightly back in one smooth line.",
          }),
        check("tempo", "Time lowering", ecc, " s", "na",
          {
            detail: `${isNum(ecc) ? ecc.toFixed(1) : "–"} s lowering`,
            measure: `${isNum(ecc) ? ecc.toFixed(1) : "–"} s`,
          }),
      ];
    },
  },

  // ── OVERHEAD PRESS / PUSH PRESS ────────────────────────────────────────────
  ohp: {
    id: "ohp",
    label: "Overhead press",
    blurb: "Strict press or push press",
    anchor: "min",
    ...T.ohp.rep,
    barJoint: "wrist",
    signal: (s) => s.j.wrist.y,
    setup: [
      "Film from your side, camera at about chest height, 2–3 m away.",
      "Keep your whole body and the full bar path in frame, from shoulders to overhead.",
      "Start recording before the first rep, with the bar on your shoulders.",
    ],
    evaluate({ s, rep, phases }) {
      const t = T.ohp;
      const { start, peak } = rep;
      const top = jointAngles(s, peak);
      const signedStack = ((at(s, "bar", "x", peak) - midfootX(s, peak)) * s.dir) / s.torso; // + = bar forward of mid-foot
      const stack = Math.abs(signedStack);
      const absLean = Math.abs(top.lean);
      const [xlo, xhi] = range(s.j.bar.x, start, peak);
      const path = (xhi - xlo) / s.torso;

      // leg drive (push press): informational only
      let kneeMin = Infinity;
      const end = Math.max(start, start + Math.round((peak - start) / 3));
      for (let i = start; i <= end; i++) kneeMin = Math.min(kneeMin, jointAngles(s, i).knee);
      const push = kneeMin < t.pushPressKneeDeg;

      return [
        check("lockout", "Full lockout overhead", top.elbow, "°", gradeBy(top.elbow, t.lockout),
          {
            detail: `Elbows extended to ${r0(top.elbow)}°`,
            tip: "Finish with straight arms and the bar locked out overhead.",
          }),
        check("stack", "Bar over midfoot at the top", stack, " torso", gradeBy(stack, t.stack),
          {
            comp: signedStack > 0 ? "arms-fall-forward" : "low-back-arch",
            detail: `Bar ${pct(stack)}% of a torso-length from mid-foot`,
            tip: "Press the bar in a straight line and push your head through at the top so the bar finishes over your mid-foot.",
          }),
        check("lean", "Torso stays upright", absLean, "°", gradeBy(absLean, t.lean),
          {
            comp: top.lean < 0 ? "low-back-arch" : null,
            detail: top.lean < -t.lean.pass ? `Leaning back ${r0(absLean)}° at lockout` : `${r0(absLean)}° from vertical at lockout`,
            tip: top.lean < 0
              ? "You're leaning back to finish the rep. Squeeze your glutes and ribs down, and lighten the load if needed."
              : "Keep your torso tall as you press.",
          }),
        check("bar-path", "Bar travels in a straight line", path, " torso", gradeBy(path, t.barPath),
          {
            detail: `Bar moved sideways ${pct(path)}% of a torso-length`,
            tip: "The bar arced away from you. Tuck your chin as it passes your face and press straight up.",
          }),
        check("leg-drive", push ? "Push press (leg drive)" : "Strict press", isFinite(kneeMin) ? kneeMin : null, "°", "na",
          { detail: push ? `Knees bent to ${r0(kneeMin)}° to drive the bar` : "Little leg drive detected" }),
        check("tempo", "Time lowering", eccSeconds(s, phases), " s", "na",
          {
            detail: `${secs(eccSeconds(s, phases))} s lowering`,
            measure: `${secs(eccSeconds(s, phases))} s`,
          }),
        footDriftCheck(s, rep, t),
      ];
    },
  },
};

export const LIFT_ORDER = ["squat", "deadlift", "bench", "ohp"];
