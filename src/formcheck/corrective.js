// Form Check: movement compensations and corrective strategies.
//
// FRAMEWORK: this follows the structure NASM publishes for its Overhead Squat
// Assessment and Corrective Exercise Continuum: an observed compensation →
// muscles COMMONLY ASSOCIATED with it (likely overactive / likely underactive)
// → a four-step plan: Inhibit → Lengthen → Activate → Integrate.
//
// HONESTY RULES (keep these when editing):
//  - A phone video shows a movement pattern, not which muscle is tight or weak.
//    Every muscle list here is a hypothesis to test, never a diagnosis. The UI
//    must say so.
//  - Wording and exercise descriptions are original; this file does not copy
//    NASM text. NASM's own articles disagree slightly on some lists, so ours
//    are deliberately conservative. Have a NASM-certified professional review
//    them before relying on them. "NASM" here names the framework we follow; it
//    does not imply NASM endorses or is affiliated with this app.
//  - Entries with empty muscle lists (the left/right asymmetries) are generic
//    on purpose: we do not invent specifics we cannot support.
//  - Pain, numbness, or a recent injury → see a clinician, not this plan.

const SRC = {
  ep10: { label: "NASM: forward lean & low-back arch", url: "https://blog.nasm.org/fitness/the-nasm-cpt-podcast-ep-10" },
  ep9: { label: "NASM: feet turn out & knees move in", url: "https://blog.nasm.org/fitness/the-nasm-cpt-podcast-ep-9" },
  osa: { label: "NASM: the Overhead Squat Assessment", url: "https://www.nasm.org/resource-center/blog/training/how-to-perform-an-overhead-squat-assessment-osa" },
  hip: { label: "NASM: hip shift compensation", url: "https://blog.nasm.org/fitness/hip-shifting-compensation-a-behind-the-scenes-look-at-the-overhead-squat-assessment" },
  upper: { label: "NASM: upper crossed syndrome", url: "https://magazine.nasm.org/american-fitness-magazine/issues/american-fitness-magazine-fall-2016/upper-crossed-syndrome-1" },
  lower: { label: "NASM: lower crossed syndrome", url: "https://www.nasm.org/resource-center/blog/recovery/lower-crossed-syndrome" },
};

export const NASM_LINKS = {
  ces: { label: "NASM Corrective Exercise Specialization (CES)", url: "https://www.nasm.org/products/corrective-exercise-specialization" },
  pes: { label: "NASM Performance Enhancement Specialization (PES)", url: "https://www.nasm.org/products/performance-enhancement-specialist" },
  osa: SRC.osa,
};

export const PHASES = [
  { id: "inhibit", label: "Inhibit", what: "Release the tight areas", dose: "Foam roll 30–60 s on each tender spot, breathing slowly" },
  { id: "lengthen", label: "Lengthen", what: "Stretch what's short", dose: "Hold 30 s, 2 rounds, each side" },
  { id: "activate", label: "Activate", what: "Wake up what's weak", dose: "10–15 slow reps, 1–2 sets" },
  { id: "integrate", label: "Integrate", what: "Put it back in the lift", dose: "10–15 reps, light load, perfect reps only" },
];

const ex = (name, cue) => ({ name, cue });

export const COMPENSATIONS = {
  "forward-lean": {
    matters: "A big forward lean moves the load away from your legs and toward your lower back, and the bar tends to drift ahead of mid-foot, which makes heavier sets harder to control.",
    retest: "Repeat the set with your heels raised on a small plate, or with a lighter load. If the lean drops a lot, ankle range is a likely part of it. If it stays the same, ask a coach to look at your hips and how you brace.",
    observed: "Your torso tipped further forward than our limit during the lift.",
    name: "Excessive forward lean",
    view: "side",
    meaning: "Your torso tips well forward as you squat or pull, which usually points to limited ankle or hip mobility and a core that is not holding your trunk upright.",
    overactive: ["Calves (soleus, gastrocnemius)", "Hip flexors", "Lats"],
    underactive: ["Shin muscles (anterior tibialis)", "Glutes", "Deep core stabilizers", "Mid/lower traps"],
    plan: {
      inhibit: [ex("Calf foam roll", "Slow passes from ankle to knee, pause on tender spots"), ex("Hip-flexor / quad foam roll", "Front of the hip down to the knee")],
      lengthen: [ex("Wall calf stretch (straight and bent knee)", "Heel down, hips forward"), ex("Kneeling hip-flexor stretch", "Squeeze the glute of the back leg, ribs down")],
      activate: [ex("Toe raises against a wall", "Lift the toes as high as you can, slow lower"), ex("Glute bridge", "Pause 2 s at the top, don't arch your back"), ex("Dead bug", "Low back flat on the floor")],
      integrate: [ex("Heel-elevated goblet squat", "Heels on a small plate, chest tall"), ex("Squat to row", "Keep the torso angle as you stand")],
    },
    sources: [SRC.ep10, SRC.osa],
  },

  "low-back-arch": {
    matters: "Finishing the lift by leaning back, instead of squeezing your hips through, means your hips and upper back do less of the work and the lockout gets harder to repeat as the weight goes up.",
    retest: "Film again and, at the top, tuck your ribs down and squeeze your glutes. If the arch disappears, it was a bracing habit. If it stays, ask a coach to check your hip and upper-back range.",
    observed: "Your lower back extended (arched) near the end of the lift.",
    name: "Low back arches",
    view: "side",
    meaning: "Your lower back extends (arches) at the end of the lift instead of your hips and upper back doing the work.",
    overactive: ["Hip flexors", "Spinal erectors", "Lats"],
    underactive: ["Glutes", "Hamstrings", "Deep core stabilizers"],
    plan: {
      inhibit: [ex("Hip-flexor / quad foam roll", "Front of the hip down to the knee"), ex("Lat foam roll", "Side-lying, arm overhead, roll under the armpit")],
      lengthen: [ex("Kneeling hip-flexor stretch", "Tuck the pelvis under so the stretch is in the front of the hip"), ex("Child's-pose lat stretch", "Reach one arm at a time")],
      activate: [ex("Glute bridge", "Ribs down, squeeze the glutes, no back arch"), ex("Dead bug", "Press the low back into the floor"), ex("Front plank", "Squeeze the glutes, ribs tucked")],
      integrate: [ex("Goblet squat with ribs-down cue", "Keep the pelvis tucked at the bottom"), ex("Half-kneeling press", "Glute of the back leg tight")],
    },
    sources: [SRC.ep10, SRC.lower],
  },

  "arms-fall-forward": {
    matters: "Arms or the bar drifting forward overhead pulls you off balance and lengthens the bar path, so the lift gets harder to control as the weight goes up.",
    retest: "Stand with your back to a wall, ribs down, and try to put your arms overhead against it. If you cannot get them there without your lower back arching, shoulder or upper-back range is a likely limit.",
    observed: "Your hands or the bar sat further forward than we expect overhead.",
    name: "Arms fall forward",
    view: "side",
    meaning: "Overhead, your arms or the bar drift forward of where they should be, often from tight lats and chest and weak upper-back stabilizers.",
    overactive: ["Lats", "Pecs", "Teres major"],
    underactive: ["Mid/lower traps", "Rhomboids", "Rotator cuff", "Deep core stabilizers"],
    plan: {
      inhibit: [ex("Lat foam roll", "Side-lying, arm overhead"), ex("Pec release with a ball on a wall", "Small circles on tender spots")],
      lengthen: [ex("Doorway pec stretch", "Forearm on the frame, step through"), ex("Lat stretch on a bench or box", "Hips back, chest toward the floor")],
      activate: [ex("Wall slides", "Back, elbows and wrists stay on the wall"), ex("Band pull-aparts", "Squeeze shoulder blades together"), ex("Prone Y/T raises", "Thumbs up, lift from the upper back")],
      integrate: [ex("Squat to overhead press (light)", "Ribs down, bar finishes over mid-foot"), ex("Standing cable or band row", "Shoulder blades back and down")],
    },
    sources: [SRC.ep10, SRC.upper],
  },

  "heels-rise": {
    matters: "Heels lifting moves your weight toward your toes, which makes it hard to keep the bar over mid-foot and can limit how deep you can go with control.",
    retest: "Do an ankle rock: foot a hand-width from a wall, heel down, push your knee to the wall. Compare both sides. If one side stops short, that ankle is a likely part of it.",
    observed: "Your heels came up off the floor at the bottom of the squat.",
    name: "Heels lift off the floor",
    view: "side",
    meaning: "Your heels come up at the bottom of the squat, a common sign of limited ankle mobility.",
    overactive: ["Calves (soleus, gastrocnemius)"],
    underactive: ["Shin muscles (anterior tibialis)"],
    plan: {
      inhibit: [ex("Calf foam roll", "Slow passes from ankle to knee")],
      lengthen: [ex("Wall calf stretch (straight and bent knee)", "Heel stays down"), ex("Ankle rocks", "Knee travels over the toes, heel down, 10 slow reps")],
      activate: [ex("Toe raises against a wall", "Lift the toes high, slow lower")],
      integrate: [ex("Heel-elevated squat", "Heels on a plate, then progress to flat"), ex("Goblet squat", "Heels stay glued down")],
    },
    sources: [SRC.ep9, SRC.osa],
  },

  "knees-in": {
    matters: "Knees drifting inward can mean the load is not being shared evenly through your hips, knees and feet, and it often gets worse as a set gets heavy or you tire.",
    retest: "Film from the front again with a lighter load and think about pushing your knees out over your second toe. If it clears up, it was a habit or a cue issue. If it keeps happening, ask a coach to look at it in person.",
    observed: "Your knees moved toward each other during the lift, seen from the front.",
    name: "Knees cave inward",
    view: "front",
    meaning: "Your knees drift toward each other on the way down or up, often from tight inner-thigh and outer-hip muscles and under-working glutes.",
    overactive: ["Adductors", "TFL (outer front hip)"],
    underactive: ["Gluteus medius", "Gluteus maximus", "Inner quad (VMO)"],
    plan: {
      inhibit: [ex("Adductor foam roll", "Inner thigh, slow passes"), ex("TFL ball release", "Outer front hip; avoid rolling directly on a sore outer thigh")],
      lengthen: [ex("Adductor stretch", "Wide stance or kneeling rock-back")],
      activate: [ex("Banded side-lying hip abduction", "Slow, don't roll the hips back"), ex("Banded lateral walk", "Knees out, small steps"), ex("Glute bridge with band", "Press knees out into the band")],
      integrate: [ex("Banded squat", "Push the knees out over the second toe"), ex("Step-up with band", "Knee tracks over the foot")],
    },
    sources: [SRC.ep9, SRC.osa],
  },

  "hip-shift": {
    matters: "Shifting toward one side usually means one leg is doing more of the work, which makes progress uneven between sides and the bar path less consistent.",
    retest: "Film again with your feet marked on the floor, then try a split squat or step-down on each leg and compare how each side feels and looks.",
    observed: "Your hips slid toward one side during the lift.",
    name: "Weight shifts to one side",
    view: "front",
    meaning: "Your hips slide toward one side as you squat or pull, so one leg does more of the work.",
    overactive: [],
    underactive: [],
    plan: {
      inhibit: [ex("Foam roll the hip and thigh of the side you shift toward", "Look for the side that feels tighter")],
      lengthen: [ex("Adductor stretch, both sides", "Compare which side is tighter")],
      activate: [ex("Single-leg glute bridge", "Compare reps and effort left vs right"), ex("Side-lying hip abduction", "Match reps on both sides")],
      integrate: [ex("Split squat", "Start with the weaker side and match reps"), ex("Single-leg squat to a box", "Hips stay level")],
    },
    note: "Which muscles are involved varies from person to person. Treat this as a prompt to test each side separately.",
    sources: [SRC.hip, SRC.osa],
  },

  "uneven-hips": {
    matters: "A hip that sits higher or lower can mean uneven loading from side to side, or it can just be the camera angle, so check it again before acting on it.",
    retest: "Film again from the same spot with the phone level and at hip height. If it shows up the same way, it is more likely real.",
    observed: "One hip sat higher than the other during the lift.",
    name: "Hips tilt to one side",
    view: "front",
    meaning: "One hip sits higher or drops lower than the other during the lift.",
    overactive: [],
    underactive: [],
    plan: {
      inhibit: [ex("Foam roll both hips and thighs", "Spend longer on the tighter side")],
      lengthen: [ex("Hip-flexor and adductor stretches, both sides", "Compare range left vs right")],
      activate: [ex("Side plank", "Hips stacked, match time on both sides"), ex("Single-leg glute bridge", "Keep the pelvis level")],
      integrate: [ex("Single-leg RDL", "Hips stay square to the floor"), ex("Split squat", "Match reps on both sides")],
    },
    note: "A pelvis that looks uneven can also come from camera angle. Film again to see whether it repeats.",
    sources: [SRC.osa],
  },

  "uneven-shoulders": {
    matters: "A shoulder that rides higher, or a lean to one side, can mean uneven loading, or it can simply be a tilted phone.",
    retest: "Film again with the phone level and square to you. If it repeats, try single-arm work to see which side is behind.",
    observed: "One shoulder sat higher than the other, or your trunk leaned to one side.",
    name: "Shoulders uneven",
    view: "front",
    meaning: "One shoulder rides higher than the other, or your trunk leans to one side.",
    overactive: [],
    underactive: [],
    plan: {
      inhibit: [ex("Upper-trap and pec release, both sides", "Spend longer on the higher side")],
      lengthen: [ex("Doorway pec stretch, both sides", "Compare range left vs right")],
      activate: [ex("Band pull-aparts", "Shoulder blades back and down"), ex("Suitcase carry", "Stay tall, don't lean into the weight")],
      integrate: [ex("Single-arm dumbbell press", "Don't lean away from the weight"), ex("Single-arm row", "Level shoulders")],
    },
    note: "Left/right differences vary by person; use single-sided work to find and even out the weaker side.",
    sources: [SRC.upper, SRC.osa],
  },

  "uneven-lockout": {
    matters: "One arm finishing before the other tilts the bar and moves load toward your stronger side, which can leave the weaker side behind.",
    retest: "Film again from the front, then do a set of single-arm presses on each side and compare reps and range.",
    observed: "One arm finished higher than the other at the top of the press.",
    name: "One arm locks out before the other",
    view: "front",
    meaning: "The bar tilts or one arm finishes higher than the other, so one side may be doing more of the work.",
    overactive: [],
    underactive: [],
    plan: {
      inhibit: [ex("Pec and lat release, both sides", "Compare which side feels tighter")],
      lengthen: [ex("Doorway pec stretch, both sides", "Match range left vs right")],
      activate: [ex("Band pull-aparts", "Even tension both sides"), ex("Prone Y/T raises", "Match reps on both sides")],
      integrate: [ex("Single-arm dumbbell press", "Start with the weaker side and match reps"), ex("Half-kneeling single-arm press", "Ribs down, hips square")],
    },
    note: "Use single-sided pressing and matched reps to even out the sides.",
    sources: [SRC.upper],
  },
};

/**
 * Shown when FEATURES.correctionIdeas is on, instead of the NASM four-step labels. The headings are deliberately neutral:
 * they name what to do, not which muscle is tight or weak, because a phone video cannot show that.
 */
export const IDEAS_PHASES = [
  { id: "inhibit", label: "Release", what: "Foam roll these areas", dose: "30 to 60 seconds on each tender spot, breathing slowly" },
  { id: "lengthen", label: "Stretch", what: "Stretch these areas", dose: "Hold 30 seconds, 2 rounds, each side" },
  { id: "activate", label: "Strengthen", what: "Wake these up", dose: "10 to 15 slow reps, 1 or 2 sets" },
  { id: "integrate", label: "Practise it in your lift", what: "Use the better pattern under light load", dose: "10 to 15 reps, light load, only good reps" },
];

/** Shown with the ideas. Keep it plain: these are ideas to try, not a prescription, a diagnosis or a forecast. */
export const IDEAS_NOTE =
  "These are general ideas people use for this movement pattern, not a prescription or a diagnosis. A phone video can't tell which muscles are tight or weak, and one video can't predict an injury. Start light, stop if anything hurts, and ask a coach or physiotherapist if it keeps happening or you have pain.";

/** Shown while causeClaims is off: measurements only, no claims about muscles. */
export const MEASURED_DISCLAIMER =
  "These patterns come from one phone video. They show how you moved, not why. A coach can check them in person. If anything hurts, feels numb, or you have an injury, stop and see a doctor or physical therapist.";

export const CORRECTIVE_DISCLAIMER =
  "These patterns come from one phone video. They show how you moved, not which muscles are tight or weak. Treat the muscle lists as ideas to test, not a diagnosis. If anything hurts, feels numb, or you have an injury, stop and see a doctor or physical therapist.";

/** Look up a compensation entry. */
export const getCompensation = (id) => COMPENSATIONS[id] || null;
