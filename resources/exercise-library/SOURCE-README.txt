EXERCISE LIBRARY  /  Trainer reference and application import

Open Browse.html locally. No installation, login, analytics or network required. Search by name, alias, muscle, pattern or equipment. Click an exercise for its full record. This is a reference library. It does not run pose detection.

For import choose ONE of Exercises.jsonl (UTF-8, one object per line), Exercises.json (array), Exercises.sqlite (tables exercises and names, arrays stored as JSON text), Exercises.csv (flattened display) or Exercises.md (document retrieval). Preserve id. Parent_id points to a related variant when supplied. The variant check takes priority over generic pattern cues. Names and muscle roles are indexing aids. Primary and supporting muscles are typical functional contributors, not measured activation or an exhaustive list. Equipment indicates main equipment and may omit supports or safety systems.

All 1,004 formerly unmatched rows (950 distinct strings) have an ID in this edition. Counts overlap across sites. This covers the earlier directory snapshot, not every current exercise online. Wikipedia and MuscleWiki were sampled. Additional trainer examples have no source match.
700   https://whatmuscle.com/exercises
410   https://liftwithhandler.com/exercise-database/
396   https://www.strengthlog.com/exercise-directory/
10   https://en.wikipedia.org/wiki/List_of_weight_training_exercises
269   https://nishaana.com/exercises/
1   https://musclewiki.com/exercise/dumbbell-concentration-curl
1   https://musclewiki.com/fa-ir/exercise/barbell-bulgarian-split-squat?model=f

Migration
For a new install import Exercises.jsonl. For an existing install upsert the full file on id to refresh all aliases while retaining EX0001 through EX0403. New_only.jsonl is only for adding records and does not refresh existing aliases. Never import both. Use Resolved.csv to map former unmatched labels. Crosswalk.csv includes all captured names. SQLite lookup normalizes names by lowercasing, replacing flyes or flye with fly, single arm with one arm and resistance band with band, then stripping all but a-z and 0-9. Always confirm setup, equipment and intended movement.
Keep variation_check and camera_observation together. Related exercises share pattern guidance. Specialist-only records withhold automated instruction. Source_pages gives selected links for disambiguation. Primary muscle lists for mobility and foam rolling describe target areas. These draft records require professional review. No application-specific schema or production validation was available.

Provenance
Directory links document naming matches only. No third-party exercise videos or images are included. Records combine original shared movement-pattern guidance with individual variation notes. Background links are general anatomy or measurement context, not exercise-specific validation. Some trainer additions have no directory match. Nishaana terminology reference https://nishaana.com/glossary/rpe/
 
Application rules
Keep safety and human review outside retrieval. Use only with symptom-free adults. Ask about current symptoms and recent injury before a trial. Stop with pain, new instability, dizziness or loss of control. Refer unresolved symptoms to a clinician. After injury a deformed, numb or cold limb warrants emergency assessment. See https://www.nhs.uk/conditions/sprains-and-strains/
specialist_review_only = no automatic coaching, loading or retest. live_coach_required = qualified coach on site before trials. trainer_review = human approval of observations and coaching before client delivery. No category constitutes medical clearance.
Record movement intent, load, assistance, camera view, mirror state, anatomical side and visible repetitions. Keep camera stable, square to the target plane and outside equipment travel. Do not request a hazardous repeat. Output observation, phase, readable attempts, uncertainty, alternatives and one appropriate supervised drill. Preserve unknown values. Separate onset from fatigue. A visible sign never establishes an overactive or underactive muscle. Do not assign diagnoses, injury probabilities, joint forces, precise 3D angles or fixed universal thresholds. Treat corrective exercises as practice options, not treatments.
Review the records with qualified specialists before production. Validate each view and movement against independent expert labels using consented clips. Test occlusion, mirroring, missing equipment, atypical body shapes, intentional technique differences and reports of pain. Monitor missed safety alerts, wrong-side reports and abstentions separately. The app schema has not been supplied or tested.
