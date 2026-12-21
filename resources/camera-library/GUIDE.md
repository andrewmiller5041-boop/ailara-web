# Camera assessment library • 1.0

This release preserves EX0001 through EX1096. It adds measurement specifications, movement phases, trainer checks and cue candidates. It is an independent research-informed design for qualified trainers working with symptom-free adults. The code does not access a camera, find people, locate equipment, estimate poses, classify exercises or segment phases. No clinical or real-video validation has been completed.

## Choose one import

- Existing library — merge CameraRules.jsonl on id. Reject unknown IDs or a mismatching name. Store the object as camera_assessment. Do not insert a second exercise.
- New library — ExercisesWithCamera.jsonl contains the original exercise fields and camera_assessment. Use id as a unique key. Do not concatenate these files.
- SQLite — ExercisesWithCamera.sqlite contains the original database plus camera_rules, exercise_evidence and evidence. Join camera_rules.exercise_id to exercises.id. Parse rules_json. Check original manual_review_required and the stricter camera feedback_window together.
- CameraRules.json is an array of all camera objects. CameraRules.csv is a flat inspection export. JSON or SQLite retains the full logic.
- Browse.html is a local searchable reference with no tracking, camera access or external dependencies. Opening a reference link requires internet. Metrics.json and Sources.json are global dictionaries. Coverage.json summarizes coverage.

## Evidence boundary

Each record links the relevant research and explains the support and limits of each reference. The original background_urls are separate from the camera evidence. POSE documents landmark conventions, not measurement accuracy. VIEW concerns walking. LOW covers multiple lower-body systems. ARM concerns measured elbow flexion. FRONT, LAND and RUN describe task-specific limitations. CUE supports testing feedback in resistance training. AR and BR readings are contextual biomechanics evidence. No paper establishes this full rule set, the exact cue text, the proposed phase state machine or a safe angle range for every client. An unrelated movement using the same joint does not inherit the study's accuracy. Manual-only and blocked entries intentionally omit unreliable target angles. Do not sell these rules as validated diagnostic software.

## Capture protocol

1. Establish consent, intended exercise and setup, training history relevant to the task, active side, load, planned assistance, symptom status and safe stopping plan. Prefer on-device processing. Minimize stored footage and separate medical information from pose logs.
2. Fix the camera outside the travel and drop zone. Centre on the working area, level it and avoid an ultra-wide edge view. Check headroom and the lowest position. Confirm an anatomical side with a named hand. Undo any mirror, crop, rotation or letterboxing before converting normalized coordinates. Do not infer side from screen position.
3. Record an unscored familiar trial. Identify the near side for side views. A front projection and a side projection answer different questions. Never combine successive attempts as though synchronized. When a limb crosses the camera axis, use a separate view or abstain. If the framing conflicts with a safe spotter position, keep the spotter and skip the measurement.
4. An external detector or trainer confirms contact, implement path, assistance, support points, grip and phase. A wrist location is not the bar. A shoe landmark is not force or contact. Never interpolate an occluded key event. No repeated trial should be requested solely to recover tracking.

## Measurement definitions

MediaPipe Pose indices are supplied for both anatomical sides. A plain point name uses the verified working side. A left_ or right_ prefix names the actual landmark regardless of side. The points list is ordered. With image coordinates normalized separately by width and height, first use x_px = x * width and y_px = y * height. A normalized square calculation on a rectangular image distorts angles. Use only the original orientation with square pixels and no unresolved perspective distortion.

For points A, B and C, let u = A - B and v = C - B. The included angle is atan2(abs(u_x v_y - u_y v_x), dot(u,v)) in degrees. Bend is 180 minus this angle. A straight elbow is therefore near 0 degrees of bend, not 180. Horizontal inclination is atan2(abs(dy),abs(dx)), vertical inclination is atan2(abs(dx),abs(dy)). All are unsigned and projected. A 90-degree projected knee bend is a geometry example, not a squat standard. Never use these measures for a direction sign, spinal curvature, joint moment, ground reaction, ACL risk, tissue length, muscle strength or activation.

Use a task-specific clinical or instrumented reference if anatomical angles are necessary. Contact timing, when validated, uses capture timestamps. Cycle duration is the time between confirmed equivalents. Do not derive timing from playback speed. Drop unresolved cycles from comparisons and report the excluded count.

## Calibration and validation

The application starts with no accepted targets. For each person, exercise, intended variant, setup, side, load, equipment, assistance, camera, device, pose-model version and focus phase, collect multiple comparable repetitions judged acceptable by a qualified trainer. Log symptoms and ordinary variability. Keep calibration and evaluation people and sessions separate when assessing model performance. A personal reference describes a chosen task and is not proof of safety.

Choose a coach-approved low and high band in projected degrees. Establish errorDeg using independent reference measurements for this exact task, phase, camera and model. Document systematic error, absolute error, limits of agreement and missing-data rates. An error margin is not a probability statement. If precision cannot separate the intended bands, remove that metric from decision making and leave the configuration unapproved. Never silently reuse a threshold from another movement.

For a measured x and uncertainty e, the comparison is above only if x - e > high and below only if x + e < low. An overlapping boundary is uncertain. A whole interval inside the range means within the chosen band, not safe or correct. A larger angle is not inherently preferable. Do not prescribe deeper range, more weight or faster movement based on a number. For short reversals use post-rep manual annotation if the validated dwell cannot be met. Do not shorten the dwell just to produce more cues.

Collect synchronized expert or instrument annotations of phase events and angles with independent assessors. Evaluate visibility, signed bias, error distribution, precision and recall for each proposed flag, false prompts per workout, missed stop signals, cue latency, wrong-side rate and abstention rate. Stratify by exercise, camera, clothing, body shape, skin tone, devices and experience. Review adverse and ambiguous cases before release. Revalidate when changing the model or preprocessing. No numerical acceptance cutoffs are asserted here.

## Real-time module

camera.mjs is dependency-free ECMAScript. Run node test.mjs in this directory for synthetic regression tests. No test fixture or its timing, visibility or angle values are production recommendations.

Import { session, measure, angle2D, compareBand } from './camera.mjs'. Create one evaluator per verified setup. Example integration pseudocode with host-provided inputs follows.

    const handle = session(cameraRecord, verifiedConfiguration)
    const result = handle(frameFromYourAdapter)
    if (result.state === 'stop') showSafetyWorkflow(result)
    if (result.state === 'trainer_flag') showPrivateTrainerPreview(result)
    if (result.state === 'human_review') requestHumanReview(result)
    if (result.state === 'cue') presentOneApprovedPrompt(result.cue)

The four UI functions above are illustrative placeholders your app must supply. measure is a geometry helper only. Never send measure output directly to the client. Handle missing frames and camera disconnects in the host, clear stale audio and use a separate always-available stop control.

### Configuration contract

- exerciseId, side (left or right), view (side, front or rear), phase (the record's focus_phase), setupId and profileId. Bind setupId to the complete calibration key. Bind profileId to the person, device, model, reference and review version. Recreate the session on change. Do not use a mutable client switch to approve calibration.
- minVisibility in (0,1], minSegmentPx, maxGapMs, dwellMs and cooldownMs must be positive and validated for the capture pipeline. No universal defaults. Visibility is a detector score, not the probability that an angle is accurate.
- validationApproved defaults to false if omitted. A band in bands is keyed by a metric code and contains low, high, errorDeg and validated. Only supply approved task-specific bands. Metrics without a band can be displayed privately as geometry, not used for automatic comparison. The reference evaluator conservatively requires every listed angle to be visible on all frames of an angle-enabled attempt.

### Frame contract

- ms is a strictly increasing nonnegative capture timestamp in milliseconds. frame must include unique attemptId, matching exerciseId, profileId, setupId, side, view, width and height. phase is a key p0, p1 and so on. Start at p0 and use consecutive phase keys. Frames can repeat within a phase. One attempt is a repetition, a complete same-side cycle, one hold or one defined segment. Restart at p0 with a new attemptId after invalidation. Stop states are latched.
- points is indexed by the provided MediaPipe map. Each required point supplies x,y in [0,1], visibility, occluded:false and interpolated:false. Explicitly establish occlusion, interpolation and inPlane[metricCode] in your adapter. Do not invent these flags or assume a tracker provides them.
- For a verified attempt require true values for trackingValid, level, cameraFixed, sideVerified, subjectVerified, setupVerified, phaseVerified, trainerPresent, safetyClear and contextVisible. True stop, symptoms or lossOfControl preempts every cue and latches the session. All three must be explicitly false for processing. A human must assess symptoms outside the camera pipeline.
- Optional manual evidence uses event='pattern' at the focus phase or event='variant' with observationConfirmedByTrainer=true. These flags require an actual trainer observation, not LLM guesses. The optional secondary_check is for a separate human review. Never use the primary angle thresholds there.
- Private flags can appear during movement. A client prompt requires validationApproved, a matching trainerApprovedCue key for the current pending event, contextVisible, safeWindow, elapsed cooldown and a permitted window. For between_attempts the final phase also needs attemptComplete. The host must confirm equipment is secured and the participant can attend. Stable_hold_or_between_attempts additionally permits a trainer-confirmed stableHold during the focus phase. A pending hold deviation must still be present. Use the same attempt ID when approving a flag. One cue per attempt, with priority to the safety stop then confirmed trainer events over angle events. A skipped phase invalidates that attempt. Reopen only with a new attempt and safe setup.
- coach_review_after_set returns human_review for confirmed observations only at a safe completed final phase with setComplete=true. manual_after_attempt permits human review only. Neither delivers client cues. blocked returns specialist_only. No automatic speech during flight, catches, explosive lifting or other high-consequence transitions. No medical or injury prediction use.

### Worked example • bodyweight squat EX0139

Use a near-side shot, verified stance and visible shoe support. The ordered phases are stand, descend, bottom reversal, rise and stand again. At the bottom compare the same leg's hip-knee-ankle geometry with its calibrated reference. A projected bend change is not evidence of a lifted heel. Only confirm the heel event if the image shows a gap at the actual support. On an approved wedge measure against the wedge. After the athlete finishes securely, the trainer can approve a cue to use a higher target. For a separate front capture document relative knee-to-shoe travel and any foot turn. No muscle diagnosis follows. Retest one changed condition at a time.

## Safety

For healthy adult trainer use. Stop exercise safely and seek appropriate help for symptoms or loss of control. A new acute injury, severe symptoms or emergency warning signs override recording and scoring. Use local emergency procedures. After an injury, deformity or a numb or cold limb needs emergency assessment. See SAFE in Sources.json. Camera feedback cannot clear someone for training. Specialist-only cases deliberately withhold automated instruction.
Run node example.mjs for a synthetic demonstration of the trainer-confirmed pattern flag, deferred approval and end-of-repetition cue. The simulated trainer input is independent of the sample coordinates. Never copy demonstration flags into a real session.
