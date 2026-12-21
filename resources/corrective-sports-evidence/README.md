# Corrective Exercise and Sports Performance evidence pack

Reference data for Form Check. It is not shipped in the app bundle and no code reads it yet. Nothing here is a threshold: use it to design checks, wording and tests, then validate against labelled clips.

| File | Records | What it is |
|---|---|---|
| `cases.jsonl` | 186 | Measurement cases in two volumes (Corrective Exercise 94, Sports Performance 92). Each has a task, context, procedure, interpretation, limits, scope and a list of PubMed sources. IDs: `AC`/`BC` (practical cases), `AR`/`BR` (research-linked cases, 22 and 20). |
| `excerpts.jsonl` | 832 | Open-access excerpts (CC BY) from the 42 papers behind the `AR`/`BR` cases. Each record carries its own `source` (authors, year, DOI, licence, notice, URL, PMC id, changes). |
| `glossary.jsonl` | 60 | Short definitions of measurement terms (validity, reliability, agreement, bias, planes, FPPA, dynamic knee valgus, 1RM, RPE/RIR, kinematics, kinetics, CMJ, COD and others), each with background papers. |
| `ATTRIBUTION.md` | 42 papers | Credit lines for every excerpt. Generated from `excerpts.jsonl`. |

## Rules for using it

- Keep the `source`, `license` and `notice` fields with any excerpt you quote, and keep `ATTRIBUTION.md` in the repo. CC BY requires credit, a licence link and a note of changes.
- Excerpts are context only. Each record says to check the sample, methods and limitations in the full paper before applying anything.
- Every record's `limits` field applies: healthy adult coaching only, no diagnosis, no injury prediction, no inferring muscle strength from appearance, and withhold judgements when evidence is missing.
- Form Check is measurement-only (`FEATURES.causeClaims = false`). Do not turn a case's interpretation into a cause claim, muscle claim or corrective plan without review.
- Do not copy excerpt text into user-facing copy. Write original wording and cite the paper.

## Checks

`npm test` runs `tests/evidence-data.test.mjs`, which checks required fields, unique ids, that every excerpt links to a case, and that every excerpt names an open licence.

## Known gaps

- One paper (PMC4916995, Prinold and Bull 2015, 11 excerpts) has an empty `notice` field in the data as supplied. Add its copyright line from the paper before any public credit screen uses it.
- The claims inside each excerpt and case were not independently checked against the full papers. The 19 PubMed ids from an earlier, smaller set were checked for title match only.
