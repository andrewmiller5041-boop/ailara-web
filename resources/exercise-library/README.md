# Exercise library (403 exercises)

Reference data for Form Check. It is not shipped in the app bundle and no code reads it yet.

| File | What it is |
|---|---|
| `exercises.jsonl` | 403 exercises, one JSON object per line. Keep `id`. `parent_id` points to a related base exercise (103 records have one). |
| `crosswalk.csv` | Which names on the five public exercise directories match which `id`, including labels with no match. |
| `SOURCE-README.txt` | The author's original README, unedited. Read its "Application rules" section before using any record. |

Not copied here: `Exercises.csv`, `.json`, `.md`, `.sqlite` and `Browse.html` (same records, other formats) and `Unmatched.csv` (the README says never to serve it as guidance). They stay in the author's `ExerciseDB` folder.

## Fields worth using

- `camera_view`: where to put the camera (side 169, front 74, side oblique 42, front oblique 36, front and side separately 34, and a few others).
- `camera_observation`, `measurement`: what a camera can look at for that exercise.
- `abstain_if`: when to withhold a judgement (landmarks hidden, equipment or intent unclear, laterality unconfirmed, view moves).
- `review_mode`: `trainer_review` (345), `live_coach_required` (53), `specialist_review_only` (5, neck exercises and Bradford press).
- `aliases`, `equipment`, `parent_id`: naming, which tracking mode to use, and variant handling (Romanian and stiff-leg deadlifts are separate records from the conventional one).

## Rules for using it

- Form Check is measurement-only (`FEATURES.causeClaims = false`). Do not show `possible_muscle_imbalance`, `corrective_exercise`, `correction_rule` or `matched_retest` to users. They are written for a trainer.
- Muscle roles are indexing aids, not measured activation. A visible sign never establishes an overactive or underactive muscle.
- Records have not been reviewed by a qualified specialist. The author's README says to do that before production.
- The app schema was never tested against these records.
- The library has no angles, thresholds or labelled clips. It cannot validate any check.

## Licence

The author's README states no licence. Confirm it is yours to publish before this folder is committed to a public repository. No third-party exercise text, videos or images are included; the directory links record naming matches only.

## Checks

`npm test` runs `tests/exercise-library.test.mjs` (unique ids, parent links resolve, required fields, allowed review modes, crosswalk ids exist).
