# Getting the datasets

Do these steps on your own computer. Do **not** commit video files to git: they are large and may contain identifiable people. Keep them in `data/` (ignored by git) or in private cloud storage, and commit only manifests and labels.

## 1. MyDeadlift (CC BY 4.0, commercial use allowed)
1. Open https://data.mendeley.com/datasets/w5prmmxyt9/1
2. Click **Download All**.
3. Unzip into `data/external/mydeadlift/`.
4. Copy the author names into `resources/ATTRIBUTION.md`.

## 2. Seven-exercise multi-view set (CC BY 4.0)
1. Open https://data.mendeley.com/datasets/kgbb3yn47p/3
2. Download and unzip into `data/external/seven-exercise/`.
3. Copy the author names into `resources/ATTRIBUTION.md`.

## 3. Roboflow deadlift set (CC BY 4.0)
1. Open https://universe.roboflow.com/daniel-sinabutar/deadlift-pose-estimation
2. Sign in to Roboflow (free), choose **Download Dataset**, pick a keypoint export format (e.g., COCO).
3. Unzip into `data/external/roboflow-deadlift/`.

## 4. Kaggle gym workout videos (license not stated)
1. Open https://www.kaggle.com/datasets/philosopher0808/gym-workoutexercises-video
2. Check the **License** field on the dataset page. If it is missing or non-commercial, do not use it for the product. Record what you found in `resources/SOURCES.md`.

## 5. Research-only sets (evaluation only, never training)
- M3GYM: fill in the Data Access Protocol Form at https://finalyou.github.io/M3GYM ; link arrives by email after approval.
- Fitness-AQA: request through https://github.com/ParitoshParmar/Fitness-AQA (non-commercial).
- FLEX: follow the access procedure at https://github.com/HaoYin116/FLEX (CC BY-NC-SA 4.0).
- QEVD: accept the Research Use agreement at https://www.qualcomm.com/developer/software/qevd-dataset

Keep research-only data in `data/research-only/` so it can never be mixed into a training set by accident.

## 6. Record every download
Add a line per dataset to `data/MANIFEST.md`: name, version, download date, license, folder, allowed use (train / eval only).
