// Validates src/formcheck/corrective_exercise_kb.json.
//
//   node scripts/validate-kb.mjs            validate the real file
//   npm run validate:kb                     same
//
// Rules (see docs/CORRECTIVE-KB.md): required fields, unique ids, length limits,
// no em dashes, form_analysis_links must name real checks, and, when extracted
// source text exists locally in kb-source/*.txt (gitignored), no sentence may
// reproduce 8 or more consecutive words from it (the KB must be paraphrased).
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ALL_CHECK_LINKS } from "../src/formcheck/config.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const KB_PATH = join(root, "src", "formcheck", "corrective_exercise_kb.json");

export const VIEWS = ["side", "front", "rear", "any"];
export const CATEGORY = "corrective-exercise";
const PHASES = ["inhibit", "lengthen", "activate", "integrate"];
const KEYS = [
  "id", "title", "source", "url", "category", "assessment", "view", "checkpoint", "compensation",
  "likely_overactive", "likely_underactive", "corrective_sequence", "summary", "coach_cue",
  "form_analysis_links", "needs_review", "review_notes",
];
const REQUIRED = KEYS.filter((k) => k !== "review_notes");
export const LIMITS = { title: 120, source: 120, url: 300, assessment: 60, checkpoint: 60, compensation: 80, summary: 600, coach_cue: 160, item: 160, listLen: 12, reviewNotes: 400 };
export const NGRAM = 8;

const words = (t) => t.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
const isStr = (v) => typeof v === "string";
const sentences = (t) => t.split(/(?<=[.!?])\s+/).filter((x) => x.trim().length > 0).length;

/** Collect every string value in an entry (for the global checks). */
function* strings(v) {
  if (isStr(v)) yield v;
  else if (Array.isArray(v)) for (const x of v) yield* strings(x);
  else if (v && typeof v === "object") for (const x of Object.values(v)) yield* strings(x);
}

/** Build the set of N-word sequences found in source text, for the anti-verbatim guard. */
export function buildNgramSet(text, n = NGRAM) {
  const w = words(text);
  const set = new Set();
  for (let i = 0; i + n <= w.length; i++) set.add(w.slice(i, i + n).join(" "));
  return set;
}

/**
 * Validate KB entries. Returns an array of error strings (empty = valid).
 * opts: { links: Set of valid "lift:check" ids, ngrams?: Set from buildNgramSet }
 */
export function validateKb(entries, opts = {}) {
  const links = opts.links || new Set(ALL_CHECK_LINKS);
  const errors = [];
  if (!Array.isArray(entries)) return ["KB must be a JSON array"];
  const seen = new Set();

  entries.forEach((e, i) => {
    const at = `entry ${i}${e && e.id ? ` (${e.id})` : ""}`;
    const err = (m) => errors.push(`${at}: ${m}`);
    if (!e || typeof e !== "object" || Array.isArray(e)) return err("must be an object");

    for (const k of Object.keys(e)) if (!KEYS.includes(k)) err(`unknown field "${k}"`);
    for (const k of REQUIRED) if (!(k in e)) err(`missing field "${k}"`);

    // ids
    if (!isStr(e.id) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.id)) err("id must be lowercase kebab-case");
    else if (seen.has(e.id)) err("duplicate id");
    else seen.add(e.id);

    // strings and limits
    const s = (k, max, { allowEmpty = false } = {}) => {
      if (!(k in e)) return;
      if (!isStr(e[k])) return err(`"${k}" must be a string`);
      if (!allowEmpty && e[k].trim() === "") err(`"${k}" must not be empty`);
      if (e[k].length > max) err(`"${k}" is ${e[k].length} chars (max ${max})`);
    };
    s("title", LIMITS.title); s("source", LIMITS.source); s("url", LIMITS.url, { allowEmpty: true });
    s("assessment", LIMITS.assessment); s("checkpoint", LIMITS.checkpoint); s("compensation", LIMITS.compensation);
    s("coach_cue", LIMITS.coach_cue, { allowEmpty: e.needs_review === true });
    s("summary", LIMITS.summary, { allowEmpty: e.needs_review === true });
    if ("review_notes" in e) s("review_notes", LIMITS.reviewNotes);

    if ("category" in e && e.category !== CATEGORY) err(`category must be "${CATEGORY}"`);
    if ("view" in e && !VIEWS.includes(e.view)) err(`view must be one of ${VIEWS.join(", ")}`);
    if (isStr(e.source) && !/nasm|10\.\d{4,}\/|https:\/\//i.test(e.source)) err('source must name NASM or give a DOI or https link to a published source (for example "Sahabuddin et al. 2021, doi 10.7717/peerj.11731 (paraphrased)")');
    if (isStr(e.url) && e.url !== "" && !/^https:\/\//.test(e.url)) err("url must be empty or https");

    // summary: original, 2 to 4 sentences (empty only while needs_review)
    if (isStr(e.summary) && e.summary.trim() !== "") {
      const n = sentences(e.summary);
      if (n < 2 || n > 4) err(`summary must be 2 to 4 sentences (found ${n})`);
    }

    // lists of strings
    const list = (k, v) => {
      if (!Array.isArray(v)) return err(`"${k}" must be an array`);
      if (v.length > LIMITS.listLen) err(`"${k}" has ${v.length} items (max ${LIMITS.listLen})`);
      v.forEach((x, j) => {
        if (!isStr(x) || x.trim() === "") err(`"${k}[${j}]" must be a non-empty string`);
        else if (x.length > LIMITS.item) err(`"${k}[${j}]" is ${x.length} chars (max ${LIMITS.item})`);
      });
    };
    if ("likely_overactive" in e) list("likely_overactive", e.likely_overactive);
    if ("likely_underactive" in e) list("likely_underactive", e.likely_underactive);
    if ("corrective_sequence" in e) {
      const cs = e.corrective_sequence;
      if (!cs || typeof cs !== "object" || Array.isArray(cs)) err('"corrective_sequence" must be an object');
      else {
        for (const k of Object.keys(cs)) if (!PHASES.includes(k)) err(`corrective_sequence has unknown phase "${k}"`);
        for (const p of PHASES) { if (!(p in cs)) err(`corrective_sequence missing "${p}"`); else list(`corrective_sequence.${p}`, cs[p]); }
      }
    }

    // links to real checks
    if ("form_analysis_links" in e) {
      if (!Array.isArray(e.form_analysis_links)) err('"form_analysis_links" must be an array');
      else for (const l of e.form_analysis_links) if (!links.has(l)) err(`form_analysis_links: "${l}" is not a known check (see CHECK_IDS in config.js)`);
    }

    // review state
    if ("needs_review" in e && typeof e.needs_review !== "boolean") err('"needs_review" must be true or false');
    if (e.needs_review === false) {
      const cs = e.corrective_sequence || {};
      if (!PHASES.some((p) => Array.isArray(cs[p]) && cs[p].length)) err("a reviewed entry (needs_review false) needs at least one corrective exercise");
      if (!isStr(e.summary) || !e.summary.trim() || !isStr(e.coach_cue) || !e.coach_cue.trim()) err("a reviewed entry needs a summary and a coach_cue");
    }

    // no em dashes anywhere, and the anti-verbatim guard
    for (const str of strings(e)) {
      if (str.includes("\u2014")) { err("contains an em dash (not allowed)"); break; }
    }
    if (opts.ngrams) {
      for (const str of strings({ ...e, url: "", id: "" })) {
        const w = words(str);
        for (let j = 0; j + NGRAM <= w.length; j++) {
          if (opts.ngrams.has(w.slice(j, j + NGRAM).join(" "))) { err(`reproduces ${NGRAM}+ consecutive words from the source: "${w.slice(j, j + NGRAM).join(" ")}..."`); break; }
        }
      }
    }
  });
  return errors;
}

/** Load n-grams from any extracted .txt files under kb-source/ (gitignored). */
export function loadSourceNgrams(dir = join(root, "kb-source")) {
  if (!existsSync(dir)) return null;
  const out = new Set();
  let files = 0;
  const walk = (d) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.txt$/i.test(f)) { for (const g of buildNgramSet(readFileSync(p, "utf8"))) out.add(g); files++; }
    }
  };
  walk(dir);
  return files ? out : null;
}

// CLI
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const entries = JSON.parse(readFileSync(KB_PATH, "utf8"));
  const ngrams = loadSourceNgrams();
  const errors = validateKb(entries, { ngrams });
  console.log(`[validate-kb] ${entries.length} entries${ngrams ? ", checked against local kb-source text" : ", no kb-source text found (verbatim check skipped)"}`);
  if (errors.length) { console.error(errors.map((e) => "  - " + e).join("\n")); process.exit(1); }
  console.log("[validate-kb] OK");
}
