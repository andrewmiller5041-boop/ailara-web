import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { validateKb, buildNgramSet, loadSourceNgrams, KB_PATH, LIMITS } from "../scripts/validate-kb.mjs";
import { CHECK_IDS, ALL_CHECK_LINKS, THRESHOLDS, gradeBy } from "../src/formcheck/config.js";
import { analyzeSet } from "../src/formcheck/analysis.js";
import { set, generateFront, frontPose, POSES, generate } from "./formcheck-synth.mjs";

const good = (over = {}) => ({
  id: "ces-example",
  title: "Example compensation",
  source: "NASM Corrective Exercise Specialist (paraphrased)",
  url: "",
  category: "corrective-exercise",
  assessment: "overhead-squat",
  view: "front",
  checkpoint: "knees",
  compensation: "knees-move-inward",
  likely_overactive: ["Muscle A"],
  likely_underactive: ["Muscle B"],
  corrective_sequence: { inhibit: ["Roll A"], lengthen: ["Stretch A"], activate: ["Raise B"], integrate: ["Squat with band"] },
  summary: "The knees drift toward each other. This often shows up as the lifter tires.",
  coach_cue: "Push your knees out.",
  form_analysis_links: ["front-squat:knees-in"],
  needs_review: false,
  ...over,
});
const errs = (entries, opts) => validateKb(entries, opts);

test("the real KB file validates (empty until source material is provided)", () => {
  const entries = JSON.parse(readFileSync(KB_PATH, "utf8"));
  assert.deepEqual(errs(entries), []);
});

test("a complete entry passes", () => assert.deepEqual(errs([good()]), []));

test("rejects non-arrays, missing and unknown fields", () => {
  assert.ok(errs({}).length);
  const { title, ...noTitle } = good();
  assert.ok(errs([noTitle]).some((e) => /missing field "title"/.test(e)));
  assert.ok(errs([good({ extra: 1 })]).some((e) => /unknown field "extra"/.test(e)));
});

test("ids must be unique kebab-case", () => {
  assert.ok(errs([good(), good()]).some((e) => /duplicate id/.test(e)));
  assert.ok(errs([good({ id: "Bad ID" })]).some((e) => /kebab-case/.test(e)));
});

test("em dashes are rejected anywhere in an entry", () => {
  assert.ok(errs([good({ coach_cue: "Push out \u2014 now." })]).some((e) => /em dash/.test(e)));
  assert.ok(errs([good({ corrective_sequence: { inhibit: ["Roll \u2014 slowly"], lengthen: [], activate: [], integrate: [] } })]).some((e) => /em dash/.test(e)));
});

test("source must name NASM or a DOI/link; category, view and url are checked", () => {
  assert.ok(errs([good({ source: "A book" })]).some((e) => /source must name NASM/.test(e)));
  assert.deepEqual(errs([good({ source: "Sahabuddin et al. 2021, doi 10.7717/peerj.11731 (paraphrased)" })]), []);
  assert.ok(errs([good({ category: "other" })]).some((e) => /category/.test(e)));
  assert.ok(errs([good({ view: "top" })]).some((e) => /view must be/.test(e)));
  assert.ok(errs([good({ url: "http://x.test" })]).some((e) => /https/.test(e)));
});

test("length limits and sentence count", () => {
  assert.ok(errs([good({ coach_cue: "x".repeat(LIMITS.coach_cue + 1) })]).some((e) => /coach_cue/.test(e)));
  assert.ok(errs([good({ title: "x".repeat(LIMITS.title + 1) })]).some((e) => /title/.test(e)));
  assert.ok(errs([good({ summary: "Only one sentence here." })]).some((e) => /2 to 4 sentences/.test(e)));
  assert.ok(errs([good({ summary: "One. Two. Three. Four. Five." })]).some((e) => /2 to 4 sentences/.test(e)));
  assert.ok(errs([good({ likely_overactive: Array.from({ length: 13 }, (_, i) => `m${i}`) })]).some((e) => /max 12/.test(e)));
});

test("form_analysis_links must name real checks", () => {
  assert.ok(errs([good({ form_analysis_links: ["squat:nonsense"] })]).some((e) => /not a known check/.test(e)));
  assert.deepEqual(errs([good({ form_analysis_links: ["squat:heels", "front-ohp:side-lean"] })]), []);
});

test("corrective_sequence needs all four phases and no unknown ones", () => {
  assert.ok(errs([good({ corrective_sequence: { inhibit: [], lengthen: [], activate: [] } })]).some((e) => /missing "integrate"/.test(e)));
  assert.ok(errs([good({ corrective_sequence: { inhibit: [], lengthen: [], activate: [], integrate: [], rest: [] } })]).some((e) => /unknown phase/.test(e)));
});

test("needs_review entries may be empty; reviewed entries may not", () => {
  const stub = good({ needs_review: true, summary: "", coach_cue: "", likely_overactive: [], likely_underactive: [], corrective_sequence: { inhibit: [], lengthen: [], activate: [], integrate: [] }, review_notes: "Source unclear on the muscle list." });
  assert.deepEqual(errs([stub]), []);
  assert.ok(errs([{ ...stub, needs_review: false }]).some((e) => /reviewed entry/.test(e)));
  assert.ok(errs([good({ needs_review: "no" })]).some((e) => /true or false/.test(e)));
});

test("anti-verbatim guard flags copied runs of words but not paraphrase", () => {
  const source = "During the assessment the knees move inward when the adductor complex is overactive and the glutes are underactive in this client.";
  const ng = buildNgramSet(source);
  const copied = good({ summary: "Note that the knees move inward when the adductor complex is overactive. Second sentence is original." });
  assert.ok(errs([copied], { ngrams: ng }).some((e) => /consecutive words/.test(e)));
  assert.deepEqual(errs([good()], { ngrams: ng }), []);
});

test("kb-source text is loaded only from .txt files in a directory that exists", () => {
  assert.equal(loadSourceNgrams(join(tmpdir(), "does-not-exist-kb")), null);
  const d = mkdtempSync(join(tmpdir(), "kbsrc-"));
  try {
    assert.equal(loadSourceNgrams(d), null);
    writeFileSync(join(d, "ch1.txt"), "one two three four five six seven eight nine ten");
    assert.equal(loadSourceNgrams(d).size, 3);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

// ── config sync ──────────────────────────────────────────────────────────────
const ids = (res) => [...new Set(res.reps.flatMap((r) => r.checks.map((c) => c.id)))].sort();

test("CHECK_IDS matches the checks the code really emits (side view)", () => {
  const bottoms = { squat: POSES.squat.good, deadlift: POSES.deadlift.B, bench: POSES.bench.B, ohp: POSES.ohp.B };
  for (const lift of ["squat", "deadlift", "bench", "ohp"]) {
    const res = analyzeSet(set(lift, { up: 2, down: 2 }), lift, { aspect: 1 });
    assert.ok(res.ok, `${lift}: ${res.reason}`);
    assert.deepEqual(ids(res), [...CHECK_IDS[lift]].sort(), lift);
  }
});

test("CHECK_IDS matches the checks the code really emits (front view)", () => {
  const stand = frontPose();
  const cases = {
    squat: [stand, frontPose({ hipY: 0.42, kneeY: 0.45, kneeX: 0.2 }), {}],
    deadlift: [frontPose({ hipY: 0.55, wristLY: 0.3, wristRY: 0.3, wristX: 0.25, shoulderY: 0.9 }), frontPose({ wristLY: 0.88, wristRY: 0.88, wristX: 0.12 }), { up: 2, down: 2 }],
    ohp: [frontPose({ wristLY: 1.45, wristRY: 1.45, wristX: 0.15, elbowY: 1.18 }), frontPose({ wristLY: 1.95, wristRY: 1.95, wristX: 0.1, elbowY: 1.69 }), { up: 1.2, down: 1.6 }],
  };
  for (const [lift, [a, b, extra]] of Object.entries(cases)) {
    const res = analyzeSet(generateFront({ A: a, B: b, ...extra }), lift, { view: "front", aspect: 1 });
    assert.ok(res.ok, `${lift}: ${res.reason}`);
    assert.deepEqual(ids(res), [...CHECK_IDS[`front-${lift}`]].sort(), `front-${lift}`);
  }
});

test("every ALL_CHECK_LINKS entry is unique and well formed", () => {
  assert.equal(new Set(ALL_CHECK_LINKS).size, ALL_CHECK_LINKS.length);
  for (const l of ALL_CHECK_LINKS) assert.match(l, /^(front-)?[a-z]+:[a-z-]+$/);
});

test("gradeBy honours direction and every threshold has pass/warn/dir", () => {
  assert.equal(gradeBy(5, { pass: 10, warn: 20, dir: "lte" }), "pass");
  assert.equal(gradeBy(15, { pass: 10, warn: 20, dir: "lte" }), "warn");
  assert.equal(gradeBy(25, { pass: 10, warn: 20, dir: "lte" }), "fail");
  assert.equal(gradeBy(170, { pass: 168, warn: 160, dir: "gte" }), "pass");
  assert.equal(gradeBy(null, { pass: 1, warn: 2, dir: "lte" }), "na");
  const walk = (o, path = "") => {
    for (const [k, v] of Object.entries(o)) {
      if (v && typeof v === "object") {
        if ("dir" in v) {
          assert.ok(["lte", "gte"].includes(v.dir), path + k);
          assert.ok(Number.isFinite(v.pass) && Number.isFinite(v.warn), path + k);
          assert.ok(v.dir === "lte" ? v.pass <= v.warn : v.pass >= v.warn, `${path}${k}: warn must be looser than pass`);
        } else walk(v, `${path}${k}.`);
      }
    }
  };
  walk(THRESHOLDS);
});
