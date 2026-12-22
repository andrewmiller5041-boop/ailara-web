import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

// These article numbers were once given as sources but belong to unrelated papers, or to none (checked against NIH's
// records in December 2026). Before adding a study link, open it and check the title.
const WRONG = /(PMC|pubmed\.ncbi\.nlm\.nih\.gov\/)(5470769|5470765|5470771|6090881|8387576|6019055|5371618|5485209|6683612|7082718|11474336|16436927|17465683|6815507|21297517|10694106|23038727|19124971|23329633|19927022|15212745|17200321|20584758|25846015|22230713|25103631|28765217|19077704|12840644|19855310|21659892|18845960|23016051|12436270|18362694|20647837|20010127)(?!\d)/;

const files = [
  '../src/App.jsx', '../server/prompts.js',
  ...readdirSync(new URL('../server/reference/', import.meta.url)).map((f) => `../server/reference/${f}`),
];

test('no study link that points at the wrong paper is shown or sent to the coach', () => {
  for (const file of files) {
    const hit = readFileSync(new URL(file, import.meta.url), 'utf8').match(WRONG);
    assert.equal(hit, null, `${file} has ${hit?.[0]}`);
  }
});
