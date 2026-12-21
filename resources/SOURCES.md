# AILARA form analysis: external sources

Last checked: 2026-12-21. Licenses change; re-check each source page before you download or ship.

Legend for **Commercial use**: Yes = allowed with attribution; No = research or academic use only; Unknown = license not stated, do not use until confirmed.

## Datasets

| Dataset | What it contains | License | Commercial use | How AILARA uses it | Link |
|---|---|---|---|---|---|
| MyDeadlift (2026) | 191 side-view deadlift videos, 7 male lifters, labeled Correct / Rounded Back / Knees Beyond Toes; iPhone 13, 1920x1080, 30 fps; MediaPipe-derived angles | CC BY 4.0 | Yes | Test and tune deadlift rules (eval Set C) | https://data.mendeley.com/datasets/w5prmmxyt9/1 |
| Multi-view seven-exercise dataset (2026) | 7 exercises incl. bodyweight squat, push-up, dumbbell press; 26 subjects; front, side, diagonal views; good/bad form labels | CC BY 4.0 | Yes | Robustness testing across camera views | https://data.mendeley.com/datasets/kgbb3yn47p/3 |
| Deadlift Pose Estimation (Roboflow, 2023) | 70 images, Good Form / Bad Form | CC BY 4.0 | Yes | Small extra deadlift check | https://universe.roboflow.com/daniel-sinabutar/deadlift-pose-estimation |
| AIST++ (Google) | Multi-view 3D keypoints of dance | Annotations CC BY 4.0; videos under AIST Dance DB terms | Annotations yes; videos check | General 3D pose pretraining only | https://google.github.io/aistplusplus_dataset/ |
| Gym Workout/Exercises Video (Kaggle, Philosopher0808, 2023) | General gym exercise videos | Not stated | Unknown | Hold until license confirmed | https://www.kaggle.com/datasets/philosopher0808/gym-workoutexercises-video |
| M3GYM (CVPR 2025) | Real gym with two floor mirrors, 8 cameras, 50+ subjects, 82 sessions | Non-commercial academic research only | No | Test mirror and multi-person handling only | https://finalyou.github.io/M3GYM |
| Fitness-AQA (ECCV 2022) | Back squat, overhead press, barbell row with expert error labels | Non-commercial only | No | Evaluation for the Quantic paper only | https://github.com/ParitoshParmar/Fitness-AQA |
| FLEX (2025) | 20 weight-loaded exercises, 38 subjects, multi-view, sEMG | CC BY-NC-SA 4.0 | No | Evaluation only | https://github.com/HaoYin116/FLEX |
| QEVD (Qualcomm) | 148 exercises incl. common mistakes; coaching feedback videos | Data License Agreement, Research Use | No | Evaluation only | https://www.qualcomm.com/developer/software/qevd-dataset |
| FitAQA (2026) | 38-error taxonomy, QA benchmark (videos come from QEVD and others, not redistributed) | See dataset card; source videos keep their own licenses | Taxonomy: cite; videos: No | Taxonomy skeleton (cited); evaluation | https://huggingface.co/datasets/Kelly0510/FitAQA |
| Human3.6M | 3D pose benchmark | Academic use only | No | Not planned | http://vision.imar.ro/human3.6m/ |
| Corrective Exercise and Sports Performance evidence pack | 186 cases, 832 open-access paper excerpts (42 PMC papers), 60 glossary terms | CC BY 4.0 / CC BY 3.0 per excerpt | Yes, with attribution | Design reference for checks, wording and tests; not shipped, not a threshold source | resources/corrective-sports-evidence/ |
| Exercise library (1,096 exercises) | Camera view, what to observe, when to abstain, review mode and variant links per exercise; no angles or thresholds; every record flagged for manual review; names matched to public directories (no third-party text) | Not stated by the author | Confirm before publishing | Exercise names and aliases, which camera view to ask for, variant handling (Romanian and stiff-leg vs conventional deadlift), equipment tags; not a threshold source | resources/exercise-library/ |
| Camera assessment library (1,096 exercises) | Per-exercise camera view, phases, angle definitions, abstention rules and cue candidates, plus a dependency-free geometry module; no accepted target angles; real-video and clinical validation both false | Not stated by the author | Confirm before publishing | Design reference for measurement conventions, abstention gates and per-person calibration; not a threshold source and not wired to the consumer app (it needs a trainer present) | resources/camera-library/ |

**Rule for the product:** train only on (a) your own clips with training consent and (b) datasets marked Commercial use = Yes. Everything else is for measuring accuracy in research and in the Quantic paper.

## Papers and reports (link and cite; do not copy PDFs into the repo)

| Source | Why it matters | Link |
|---|---|---|
| Zheng et al. 2026, FitAQA (arXiv 2608.08736) | Multimodal models judge form poorly from video alone but very well when given correct perception evidence; supports the pose + rules + LLM design | https://arxiv.org/abs/2608.08736 |
| Turner, Clark and Keshtmand 2026 (arXiv 2608.24384) | Squat reference criteria; bench press had far fewer usable pose frames than squat and deadlift; camera rotation shifts knee angles | https://arxiv.org/abs/2608.24384 |
| Alluri, Martheswaran and Thomas 2024 (Stanford CS231n) | Rule-based powerlifting judging from keypoints; rules beat their CNN on squat | https://cs231n.stanford.edu/2024/papers/automating-powerlifting-judging-through-keypoint-detection.pdf |
| Camilleri 2025 (University of Malta MSc) | Powerlifting pose model; reported joint-angle error. All rights reserved: methods only | https://www.um.edu.mt/library/oar/handle/123456789/138342 |
| Pueo et al. 2021, Sensors 21(3):925 | Automatic smartphone barbell tracking for back squat | https://doi.org/10.3390/s21030925 |
| Taber et al. 2023, International Journal of Strength and Conditioning | Video app valid vs motion capture for bench, squat, deadlift bar displacement and velocity | https://doaj.org/article/887ae648a0a24632bb23dcb29a32fcee |
| Dix et al. 2019, Physical Therapy in Sport 37:197-209 | Hip strength and knee valgus: link depends on the task | https://doi.org/10.1016/j.ptsp.2018.05.015 |
| Alzahrani et al. 2021, IJERPH 18(14):7669 | Hip strength and knee valgus evidence is conflicting | https://doi.org/10.3390/ijerph18147669 |
| Bakhtiari Khou, Saki and Tahayori 2024, BMC Musculoskeletal Disorders 25:652 | Muscle activation in knee valgus during single-leg and overhead squats | https://doi.org/10.1186/s12891-024-07759-6 |
| Sahabuddin et al. 2021, PeerJ (CC BY 4.0) | Hip- and ankle-focused exercise to reduce knee valgus | https://doi.org/10.7717/peerj.11731 |
| Currier et al. 2026, ACSM Position Stand, Med Sci Sports Exerc 58(4):851-872 | Resistance training prescription evidence | https://doi.org/10.1249/MSS.0000000000003897 |
| FDA 2026, General Wellness: Policy for Low Risk Devices | Wellness vs medical device line | https://www.fda.gov/regulatory-information/search-fda-guidance-documents/general-wellness-policy-low-risk-devices |
| FTC 2024, Health Breach Notification Rule (16 CFR 318) | Health app breach and disclosure duties | https://www.federalregister.gov/documents/2024/05/30/2024-10855/health-breach-notification-rule |

## Models and tools

| Tool | Use | License | Link |
|---|---|---|---|
| MediaPipe Pose Landmarker (@mediapipe/tasks-vision) | In-browser pose, 33 landmarks, world coordinates in meters | Code samples Apache 2.0; check model card for the .task files | https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker |
| RTMPose / MMPose | Second pose model for cross-checking | Apache 2.0 | https://github.com/open-mmlab/mmpose |
| Label Studio Community | Rep, phase and fault timeline labeling | Apache 2.0 | https://github.com/HumanSignal/label-studio |
| CVAT Community | Frame-by-frame keypoint (skeleton) correction | MIT | https://github.com/cvat-ai/cvat |
