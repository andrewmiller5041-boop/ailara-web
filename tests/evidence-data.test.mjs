import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const DIR = new URL("../resources/corrective-sports-evidence/", import.meta.url);
const read = (f) =>
  readFileSync(new URL(f, DIR), "utf8").trim().split("\n").map((l) => JSON.parse(l));

const cases = read("cases.jsonl");
const excerpts = read("excerpts.jsonl");
const glossary = read("glossary.jsonl");

const has = (r, keys) => keys.every((k) => r[k] !== undefined && r[k] !== null && r[k] !== "");

test("evidence pack: record counts", () => {
  assert.equal(cases.length, 186);
  assert.equal(excerpts.length, 832);
  assert.equal(glossary.length, 60);
});

test("evidence pack: ids are unique in each file", () => {
  for (const set of [cases, excerpts, glossary]) {
    assert.equal(new Set(set.map((r) => r.id)).size, set.length);
  }
});

test("cases: required fields and a source list", () => {
  for (const r of cases) {
    assert.ok(
      has(r, ["id", "volume", "page", "topic", "task", "context", "procedure", "interpretation", "limits", "scope"]),
      r.id
    );
    assert.ok(Array.isArray(r.sources) && r.sources.length > 0, r.id + " sources");
  }
});

test("excerpts: link to a case, carry an open licence and a source", () => {
  const caseIds = new Set(cases.map((r) => r.id));
  for (const r of excerpts) {
    assert.ok(has(r, ["id", "case", "volume", "page", "topic", "section", "text", "scope", "limits"]), r.id);
    assert.ok(caseIds.has(r.case), r.id + " has no case " + r.case);
    assert.match(r.source.license, /creativecommons\.org\/licenses\/by\/[34]\.0/, r.id);
    assert.ok(r.source.doi || r.source.url, r.id + " needs a DOI or URL");
    assert.ok(has(r.source, ["title", "authors", "year", "changes"]), r.id + " source fields");
  }
});

test("glossary: required fields", () => {
  for (const r of glossary) {
    assert.ok(has(r, ["id", "volume", "page", "term", "definition"]), r.id);
    assert.ok(Array.isArray(r.background), r.id + " background");
  }
});

test("attribution file credits every paper in the excerpts", () => {
  const att = readFileSync(new URL("ATTRIBUTION.md", DIR), "utf8");
  for (const pmc of new Set(excerpts.map((r) => r.source.pmc))) {
    assert.ok(att.includes(pmc), pmc + " missing from ATTRIBUTION.md");
  }
});
