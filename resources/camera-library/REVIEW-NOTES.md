# Camera review 1.2
Use ExercisesWithCamera.jsonl for staging or use the SQLite camera_rules.rules_json field. The nested camera assessment supersedes legacy camera text. The flat CSV and browser are reference views only. Keep client cues disabled. The library remains experimental. No rule has passed validation. Do not transfer earlier phase bands.
 
## Evidence
{
  "records": 1096,
  "sampled": 585,
  "unscreened": 511,
  "samples": 13280,
  "distinct_assets": 582,
  "same_apparent_view": 152,
  "changes": 142,
  "focus_changes": 107,
  "manual_review": 1096,
  "validated": 0,
  "new_status": {
    "candidate_only": 185,
    "unscreened": 511,
    "excluded_variant": 5,
    "uncertain_variant": 14
  },
  "new_media": {
    "animation": 200,
    "none": 511,
    "human_video": 4
  },
  "new_samples": 3810,
  "new_edits": 30,
  "new_unique": 202
}
 
## Second review
NewScreen.csv covers the original 715 unscreened records. NewCorrections.csv describes edits since release 1.1. Changes.csv is cumulative from the original library. Never treat a sampled candidate as approved. Excluded and uncertain variants are counted in the sampling totals. All measurements from them are retained for debugging only. Unverified links include directory matches, even when the detailed page or video was inaccessible. NASM YouTube links are leads only. Match the exact exercise, apparatus and loading before proceeding.

Name matching used crosswalk labels and normalized terms including reordered tokens and singular forms. Small contact sheets supported visual triage, not precise orientation or phase annotation. FitnessProgramer and Lyfta animations illustrate candidate movements. wger video contributions require independent review of technique. Three band squat IDs share one file. Do not train, evaluate accuracy or calibrate from these materials. No clip was treated as a scientific reference standard.
 
For EX0256 compare recovery sequencing with https://www.concept2.com/training/rowing-technique . For EX0248 review https://www.crossfit.com/essentials/the-wall-ball . These sources explain movement technique. No numeric threshold or cue efficacy is established. Changes to the timing of checks are engineering proposals. Only human observation or independently validated detectors may supply the events.

## First review
StrengthLog supplied 380 GIF loops and one MP4 matched via directory labels. One Handler wall walk was also inspected visually for EX1078. Other first-pass directories are leads only. Check exact variation and asset identity before interpreting any result. A visual estimate from three small sampled frames per file (0%, 40%, 80% of the decoded sequence, rounded to frames) is coarse. Matching view labels do not certify alignment. Some clips start mid-rep or cycle without a complete setup. Never connect the last and first frame to fill a gap.

MediaPipe Pose Landmarker Lite v1 on up to 26 evenly spaced frames per clip in independent image mode, longest edge at most 480 pixels, first pose. Complete means all listed points for that anatomical side were in frame with model visibility at least 0.70. This exploratory filter can miss occlusion or side swaps. Traces and ProjectionScreen use the original aspect ratio, metric-specific points and minimum projected segment length 1% of the shorter image dimension. Both filters are engineering choices. Angles are unverified pixel projections, including off-plane examples. Never use extrema as targets or norms. Missing values mean unavailable. Manual-only metrics remain exploratory. No training media included.

## Review process
Start with priority 1 changes, shared assets and specific observations. Priority 2 covers gaps or missing evidence. Priority 3 still requires review. Changes.csv records rule edits, including edits propagated by shared logic. The software also blocks client cues by default. Guide.md describes the underlying prototype. Tests temporarily enable synthetic fixtures only.

For every ID confirm exact variant, equipment, person, view, working side and supports. Mark phase boundaries independently with two qualified reviewers, resolve disagreements and include both correct and incorrect examples and occlusions. Verify landmarks against hand annotations and angles against a calibrated reference. Evaluate phase timing, missed events, false cues and abstentions on held-out people, cameras and loads. Predefine acceptable errors with a clinical or coaching lead. Document signoff separately before enabling any client feedback. Never infer muscle imbalance or injury risk from these clips.
