# AILARA form analysis: resources pack

Added to the repo root on the form-check branch on 2026-12-21 (the pack said trainer-platform; this repo has form-check and trainer-redesign). The pack's README.md is kept here as PACK-README.md so it does not replace the main README.

```
resources/
  SOURCES.md        Every dataset, paper, model and tool, with license and allowed use
  ATTRIBUTION.md    Credit text required by CC BY 4.0 datasets (show in-app)
  DOWNLOAD.md       Step-by-step download instructions for each dataset
  references.bib    Citations (BibTeX) for the Quantic paper and docs
labeling/
  label-studio-config.xml   Label Studio setup for rep, phase and fault labels (verify tags at labelstud.io/tags)
src/components/
  VideoConsentScreen.jsx    Required analysis consent + optional training consent, versioned and timestamped
data/
  .gitignore        Keeps raw videos out of git
  MANIFEST.md       Record of each dataset on disk and whether it may be used for training
```

## Rules
1. Train only on consented AILARA clips and datasets marked commercial use = Yes in `resources/SOURCES.md`.
2. Research-only datasets go in `data/research-only/` and are used for evaluation only.
3. Never commit videos, images or PDFs of copyrighted papers. Link to them instead.
4. Fill in every TODO and [AUTHORS] before release or citation.
5. Have a privacy lawyer review `VideoConsentScreen.jsx` wording before launch.

If the repo is public, make sure nothing in `data/` is pushed; the `.gitignore` handles this, but check with `git status` before each commit.
