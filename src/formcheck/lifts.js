// Form Check — per-lift definitions: how to detect reps and what to check.
//
// IMPORTANT: every threshold below is a coaching heuristic derived from 2D
// side-on pose landmarks, NOT a clinical or competition standard. They are the
// first thing to tune once we have real clips. Each check returns
// pass / warn / fail (or na) plus a value shown to the user.

import { P, midfootX, jointAngles, fromVertical, grade, check, range, argExtreme, isNum, deg } from "./geometry.js";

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

export const LIFTS = {
  // ── BACK SQUAT ─────────────────────────────────────────────────────────────
  squat: {
    id: "squat",
    label: "Squat",
    blurb: "Back or front squat",
    anchor: "max",              // bottom of the squat = lowest hip
    minProm: 0.35,              // hip must travel ≥ 0.35 torso-lengths to count as a rep
    minRepSeconds: 1.2,
    barJoint: "shoulder",       // bar rests on the upper back/shoulders
    signal: (s) => s.j.hip.y,
    setup: [
      "Film from your side, with the camera at about hip height.",
      "Keep your whole body in frame, feet included, about 2–3 m away.",
      "Start recording 2 seconds before your first rep and stand tall between reps.",
    ],
    evaluate({ s, rep, phases }) {
      const b = rep.peak; // bottom
      const hip = P(s, "hip", b), knee = P(s, "knee", b);
      // thigh angle vs horizontal: >0 = hip still above knee (above parallel)
      const thigh = deg(Math.atan2(knee[1] - hip[1], Math.abs(knee[0] - hip[0])));
      const angB = jointAngles(s, b);
      // worst torso-lean increase across the first two-thirds of the ascent
      const upTo = Math.min(rep.end, b + Math.max(1, Math.round(((rep.end - b) * 2) / 3)));
      let leanRise = -Infinity;
      for (let i = b; i <= upTo; i++) leanRise = Math.max(leanRise, jointAngles(s, i).lean - angB.lean);
      const drift = maxDriftFromMidfoot(s, "shoulder", rep.start, rep.end);
      // heel rise vs the standing frame at the start of the rep (image y grows downward)
      const heelRise = (at(s, "heel", "y", rep.start) - at(s, "heel", "y", b)) / s.torso;

      return [
        check("depth", "Depth", thigh, "°", grade(thigh, 5, 15),
          {
            detail: thigh <= 0 ? `Hips ${r0(-thigh)}° below parallel` : `Hips ${r0(thigh)}° above parallel`,
            tip: "Sit a little deeper — aim for your hip crease at or below your knee. Lighten the load if depth is the limiter.",
          }),
        check("lean", "Torso angle at the bottom", angB.lean, "°", grade(angB.lean, 60, 70),
          {
            comp: "forward-lean",
            detail: `${r0(angB.lean)}° forward lean`,
            tip: "Keep your chest up out of the hole: brace harder, push your knees out and think \"elbows under the bar\".",
          }),
        check("hips-rise", "Chest and hips rise together", leanRise, "°", grade(leanRise, 12, 22),
          {
            comp: "forward-lean",
            detail: leanRise > 12 ? `Torso tipped ${r0(leanRise)}° more forward on the way up` : "Torso angle held on the way up",
            tip: "Your hips are shooting up first. Drive your upper back into the bar and lead the ascent with your chest.",
          }),
        check("bar-path", "Bar stays over midfoot", drift, " torso", grade(drift, 0.3, 0.45),
          {
            detail: `Bar drifted ${pct(drift)}% of a torso-length from mid-foot`,
            tip: "The bar wandered forward or back of mid-foot. Keep your weight over the middle of your foot the whole rep.",
          }),
        check("heels", "Heels stay down", heelRise, " torso", grade(heelRise, 0.05, 0.1),
          {
            comp: "heels-rise",
            detail: heelRise > 0.05 ? `Heels lifted about ${pct(heelRise)}% of a torso-length` : "Heels stayed planted",
            tip: "Your heels came off the floor. Work on ankle mobility and sit back into your heels as you descend.",
          }),
        check("knee", "Knee angle at the bottom", angB.knee, "°", "na", { detail: `${r0(angB.knee)}° at the bottom` }),
      ];
    },
  },

  // ── DEADLIFT ───────────────────────────────────────────────────────────────
  deadlift: {
    id: "deadlift",
    label: "Deadlift",
    blurb: "Conventional or sumo",
    anchor: "min",              // lockout = highest wrist
    minProm: 0.5,
    minRepSeconds: 1.5,
    barJoint: "wrist",
    signal: (s) => s.j.wrist.y,
    setup: [
      "Film from your side, camera at about hip height, 2–3 m away.",
      "Make sure your whole body and the bar are in frame the entire lift.",
      "Start recording before you grip the bar. Pause for a moment at the top and bottom of each rep.",
    ],
    evaluate({ s, rep }) {
      const { start, peak } = rep;
      const drift = maxDriftFromMidfoot(s, "wrist", start, peak);

      // first sample where the bar passes knee height
      let kneePass = peak;
      for (let i = start; i <= peak; i++) if (at(s, "wrist", "y", i) <= at(s, "knee", "y", i)) { kneePass = i; break; }
      const hipsShot = jointAngles(s, kneePass).lean - jointAngles(s, start).lean;

      const top = jointAngles(s, peak);
      const lockout = Math.min(top.hip, top.knee);
      const absLean = Math.abs(top.lean);

      return [
        check("bar-close", "Bar stays over midfoot", drift, " torso", grade(drift, 0.25, 0.4),
          {
            detail: `Bar drifted ${pct(drift)}% of a torso-length from mid-foot`,
            tip: "Keep the bar dragging up your legs. Pull your lats down and \"push the floor away\" so the bar doesn't swing out.",
          }),
        check("hips-shoot", "Hips and chest rise together", hipsShot, "°", grade(hipsShot, 8, 15),
          {
            detail: hipsShot > 8 ? `Torso tipped ${r0(hipsShot)}° more horizontal before the bar reached the knee` : "Torso angle held off the floor",
            tip: "Your hips rose before the bar. Take the slack out of the bar, push the floor away, and keep your chest and hips moving up at the same speed.",
          }),
        check("lockout", "Full lockout", lockout, "°", grade(lockout, 168, 160, "gte"),
          {
            detail: `Hips and knees locked to ${r0(lockout)}°`,
            tip: "Finish the rep: squeeze your glutes and stand all the way tall.",
          }),
        check("overextend", "Stand tall without leaning back", absLean, "°", grade(absLean, 8, 14),
          {
            comp: top.lean < 0 ? "low-back-arch" : null,
            detail: top.lean < -8 ? `Leaning back ${r0(absLean)}° at the top` : `${r0(absLean)}° from vertical at the top`,
            tip: "Stop at a tall, neutral stance. Leaning back at lockout just loads your lower back.",
          }),
      ];
    },
  },

  // ── BENCH PRESS ────────────────────────────────────────────────────────────
  bench: {
    id: "bench",
    label: "Bench press",
    blurb: "Barbell or dumbbell",
    anchor: "min",
    minProm: 0.3,
    minRepSeconds: 1.2,
    barJoint: "wrist",
    signal: (s) => s.j.wrist.y,
    setup: [
      "Film from the side of the bench, camera at about bench height, 2–3 m away.",
      "Your shoulder, elbow, wrist and hip on the camera side must stay visible.",
      "Start recording at lockout, before the first lowering.",
    ],
    evaluate({ s, rep, phases }) {
      const { start, peak, end } = rep;
      const wy = s.j.wrist.y;
      const bottom = lowestIndex(wy, start, end);
      const angB = jointAngles(s, bottom);
      const forearmTilt = fromVertical(P(s, "elbow", bottom), P(s, "wrist", bottom));
      const top = jointAngles(s, peak);
      const [xlo, xhi] = range(s.j.wrist.x, start, end);
      const forearm = Math.hypot(...P(s, "elbow", peak).map((v, k) => v - P(s, "wrist", peak)[k]));
      const travel = forearm > 0 ? (xhi - xlo) / forearm : NaN;
      const ecc = phases.ecc[1] > phases.ecc[0] ? s.t[phases.ecc[1]] - s.t[phases.ecc[0]] : NaN;

      return [
        check("rom", "Lower to the chest", angB.elbow, "°", grade(angB.elbow, 100, 115),
          {
            detail: `Elbows bent to ${r0(angB.elbow)}° at the bottom`,
            tip: "Bring the bar all the way down to your chest for a full range of motion.",
          }),
        check("forearm", "Forearm vertical at the bottom", forearmTilt, "°", grade(forearmTilt, 12, 20),
          {
            detail: `Forearm ${r0(forearmTilt)}° off vertical`,
            tip: "Stack the bar over your wrist and elbow at the bottom. Adjust your grip width or foot position.",
          }),
        check("lockout", "Lockout", top.elbow, "°", grade(top.elbow, 168, 160, "gte"),
          {
            detail: `Elbows extended to ${r0(top.elbow)}°`,
            tip: "Press all the way to straight arms before the next rep.",
          }),
        check("bar-path", "Steady bar path", travel, " forearm", grade(travel, 0.5, 0.8),
          {
            detail: `Bar moved sideways ${pct(travel)}% of a forearm-length`,
            tip: "The bar path wandered. Set your shoulder blades and press up and slightly back in one smooth line.",
          }),
        check("tempo", "Controlled lowering", ecc, " s", grade(ecc, 0.8, 0.5, "gte"),
          {
            detail: `${isNum(ecc) ? ecc.toFixed(1) : "–"} s lowering`,
            tip: "Slow the descent to roughly 1–2 seconds so the bar doesn't crash onto your chest.",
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
    minProm: 0.5,
    minRepSeconds: 1.0,
    barJoint: "wrist",
    signal: (s) => s.j.wrist.y,
    setup: [
      "Film from your side, camera at about chest height, 2–3 m away.",
      "Keep your whole body and the full bar path in frame, from shoulders to overhead.",
      "Start recording before the first rep, with the bar on your shoulders.",
    ],
    evaluate({ s, rep }) {
      const { start, peak } = rep;
      const top = jointAngles(s, peak);
      const signedStack = ((at(s, "wrist", "x", peak) - midfootX(s, peak)) * s.dir) / s.torso; // + = bar forward of mid-foot
      const stack = Math.abs(signedStack);
      const absLean = Math.abs(top.lean);
      const [xlo, xhi] = range(s.j.wrist.x, start, peak);
      const path = (xhi - xlo) / s.torso;

      // leg drive (push press) → informational only
      let kneeMin = Infinity;
      const end = Math.max(start, start + Math.round((peak - start) / 3));
      for (let i = start; i <= end; i++) kneeMin = Math.min(kneeMin, jointAngles(s, i).knee);
      const push = kneeMin < 150;

      return [
        check("lockout", "Full lockout overhead", top.elbow, "°", grade(top.elbow, 168, 160, "gte"),
          {
            detail: `Elbows extended to ${r0(top.elbow)}°`,
            tip: "Finish with straight arms and the bar locked out overhead.",
          }),
        check("stack", "Bar over midfoot at the top", stack, " torso", grade(stack, 0.2, 0.35),
          {
            comp: signedStack > 0 ? "arms-fall-forward" : "low-back-arch",
            detail: `Bar ${pct(stack)}% of a torso-length from mid-foot`,
            tip: "Press the bar in a straight line and push your head through at the top so the bar finishes over your mid-foot.",
          }),
        check("lean", "Torso stays upright", absLean, "°", grade(absLean, 10, 15),
          {
            comp: top.lean < 0 ? "low-back-arch" : null,
            detail: top.lean < -10 ? `Leaning back ${r0(absLean)}° at lockout` : `${r0(absLean)}° from vertical at lockout`,
            tip: top.lean < 0
              ? "You're leaning back to finish the rep. Squeeze your glutes and ribs down, and lighten the load if needed."
              : "Keep your torso tall as you press.",
          }),
        check("bar-path", "Bar travels in a straight line", path, " torso", grade(path, 0.35, 0.55),
          {
            detail: `Bar moved sideways ${pct(path)}% of a torso-length`,
            tip: "The bar arced away from you. Tuck your chin as it passes your face and press straight up.",
          }),
        check("leg-drive", push ? "Push press (leg drive)" : "Strict press", isFinite(kneeMin) ? kneeMin : null, "°", "na",
          { detail: push ? `Knees bent to ${r0(kneeMin)}° to drive the bar` : "Little leg drive detected" }),
      ];
    },
  },
};

export const LIFT_ORDER = ["squat", "deadlift", "bench", "ohp"];
