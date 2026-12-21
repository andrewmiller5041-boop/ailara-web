# Exercise library (1,096 exercises)

Reference data for Form Check. It is not shipped in the app bundle and no code reads it yet.

| File | What it is |
|---|---|
| `exercises.jsonl` | 1,096 exercises, one JSON object per line. Keep `id`. `parent_id` points to a related base exercise (629 records have one). The first 403 (EX0001 to EX0403) are the earlier edition, refreshed; 693 are new (`profile_status` is `retained` or `expanded`). |
| `crosswalk.csv` | Which names on the public exercise directories match which `id`. In this edition every captured label has an id. |
| `validation.json` | The author's own counts. It says `app_integration_tested: false` and `clinical_validation: false`. |
| `SOURCE-README.txt` | The author's original README, unedited. Read its "Application rules" section before using any record. |

Not copied here: `Exercises.csv`, `.json`, `.md`, `.sqlite` and `Browse.html` (same records, other formats), `New_only.jsonl` (the 693 new records only; never import it together with the full file) and `Resolved.csv` (maps former unmatched labels, already inside the crosswalk). They stay in the author's `ExerciseDB_Expanded` folder.

## Fields worth using

- `camera_view`: where to put the camera (side 169, front 74, side oblique 42, front oblique 36, front and side separately 34, and a few others).
- `camera_observation`, `measurement`: what a camera can look at for that exercise.
- `abstain_if`: when to withhold a judgement (landmarks hidden, equipment or intent unclear, laterality unconfirmed, view moves).
- `review_mode`: `trainer_review` (777), `live_coach_required` (272), `specialist_review_only` (47).
- `manual_review_required`: `true` on every record. Nothing here is approved for users until a qualified person has reviewed it.
- `aliases`, `equipment`, `parent_id`: naming, which tracking mode to use, and variant handling (Romanian and stiff-leg deadlifts are separate records from the conventional one).

## Rules for using it

- Form Check is measurement-only (`FEATURES.causeClaims = false`). Do not show `possible_muscle_imbalance`, `corrective_exercise`, `correction_rule` or `matched_retest` to users. They are written for a trainer.
- Muscle roles are indexing aids, not measured activation. A visible sign never establishes an overactive or underactive muscle.
- Records are drafts. The author's README says they need professional review before production, and every record is flagged `manual_review_required`.
- The app schema was never tested against these records.
- The library has no angles, thresholds or labelled clips. It cannot validate any check.

## Licence

The author's README states no licence. Confirm it is yours to publish before this folder is committed to a public repository. No third-party exercise text, videos or images are included; the directory links record naming matches only.

## Checks

`npm test` runs `tests/exercise-library.test.mjs` (unique ids, the first 403 ids kept, parent links resolve, required fields, allowed review modes and statuses, every record flagged for review, crosswalk ids exist).
