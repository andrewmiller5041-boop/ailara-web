# Camera assessment library (1,096 exercises)

Reference data and a small geometry module for Form Check. It is not shipped in the app bundle and nothing in `src/` imports it.

| File | What it is |
|---|---|
| `camera-rules.jsonl.gz` | One camera record per exercise (same ids and names as `../exercise-library/exercises.jsonl`): view, setup, ordered phases, angle definitions, abstention rules, feedback window, cue candidates and evidence ids. Gzip it back with `gunzip -c`. |
| `camera.mjs` | Dependency-free module (`angle2D`, `measure`, `compareBand`, `session`). It does not touch a camera or run a model. |
| `GUIDE.md` | The author's guide: capture protocol, angle definitions, calibration, the frame and configuration contracts, safety. Read it before using `camera.mjs`. |
| `metrics.json` | The ten angle measures (K, E, H, A, R, T, F, P, Q, B) with their points, operation and limits, and the MediaPipe landmark indices. |
| `sources.json` | The evidence entries the records point to, each with what it does and does not support. |
| `coverage.json` | The author's own counts. It says `real_video_testing: false`, `clinical_validation: false`, `production_integration: false`. |

Not copied here: `ExercisesWithCamera.jsonl` and `.sqlite` (the exercise library merged with the camera records, 15 MB and 18 MB), `CameraRules.json`, `.jsonl` and `.csv`, `Browse.html`, `example.mjs` and `test.mjs`. They stay in the author's `CameraLibrary` folder. `tests/camera-library.test.mjs` replaces their test.

## How it relates to Form Check

- **Different job.** `camera.mjs` is a trainer-in-the-loop gate: `session()` drops every frame unless a trainer is present and has verified side, setup, phase and symptoms. Form Check is a consumer app that analyses a finished clip, so this module cannot be wired in as it stands. Use the data and the conventions as a design reference.
- **No accepted thresholds.** Records ship with no target angles. Bands must come from calibration per person, exercise, setup and camera. Form Check's fixed thresholds in `src/formcheck/config.js` are the opposite approach and stay marked "TODO: validate".
- **Angle convention differs.** The library's knee and elbow "bend" is 0 when straight. Form Check's knee angle is the interior angle, 180 when straight. Bend = 180 minus interior, so the deadlift start-position thresholds of 125 and 140 degrees are bends of 55 and 40.
- **Same measure, same moment.** For a conventional deadlift the library tracks knee bend (K) and trunk-to-thigh fold (H) at "take up tension". Form Check's start-position check is the knee angle at the start of the pull.
- **Stricter about missing data.** The library refuses interpolated or occluded points and wants every listed angle visible on every frame. Form Check interpolates gaps and treats a landmark as present from visibility 0.3 (`pipeline.minVisibility`). Only foot drift is skipped for hidden feet, at 0.7.
- **Bench view.** The earlier exercise library said bench is a front-oblique view. These records make side view primary with an optional front review, which matches Form Check.

## Rules for using it

- Every record is `manual_review_required` and its evidence status says the phases, conditions, cue wording and timing "are proposals, not validated for this individual exercise".
- Keep the cue text and trainer-only fields out of the consumer app. Form Check is measurement-only (`FEATURES.causeClaims = false`).
- Never use these measures for spinal curvature, joint loads, injury risk or muscle strength. The guide says so, and the MyDeadlift test agreed that a side camera cannot see rounding.
- The author's README states no licence. Confirm it is yours to publish before this folder is pushed to a public repository.

## Checks

`npm test` runs `tests/camera-library.test.mjs`: ids, names and review modes match the exercise library, the counts match `coverage.json`, every landmark index, angle code and evidence id resolves, no record carries a numeric angle target, and `camera.mjs` behaves as documented (angle maths, band comparison, safety latch, no cue without validation).
