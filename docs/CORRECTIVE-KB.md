# Corrective exercise knowledge base

File: `src/formcheck/corrective_exercise_kb.json`. Validate with `npm run validate:kb` (also runs in `npm test`).

## Rules

1. **Original wording only.** Paraphrase. Never paste passages from NASM material. Cite NASM in `source`.
2. **Fill muscle lists and correctives only from the material Andrew provides**, never from model memory. If the source is unclear, leave the field empty, set `needs_review` to `true`, and say what is unclear in `review_notes`.
3. **Keep source files out of git.** Put them in `kb-source/` (gitignored). If you also put extracted `.txt` files there, the validator flags any KB text that repeats 8 or more consecutive words from them.
4. No em dashes in any field.
5. One entry per assessment + checkpoint + compensation.

## Fields

| Field | Notes |
|---|---|
| `id` | lowercase kebab-case, unique, for example `ces-knees-cave-in` |
| `title` | up to 120 chars |
| `source` | must mention NASM, for example `NASM Corrective Exercise Specialist (paraphrased)` |
| `url` | empty string or an https link |
| `category` | always `corrective-exercise` |
| `assessment` | for example `overhead-squat` |
| `view` | `side`, `front`, `rear` or `any` |
| `checkpoint` | for example `knees` |
| `compensation` | for example `knees-move-inward` |
| `likely_overactive`, `likely_underactive` | arrays of short strings (max 12 items, 160 chars each) |
| `corrective_sequence` | object with `inhibit`, `lengthen`, `activate`, `integrate` arrays of strings |
| `summary` | 2 to 4 plain-language sentences, up to 600 chars (may be empty only while `needs_review` is true) |
| `coach_cue` | one short cue, up to 160 chars |
| `form_analysis_links` | check ids such as `squat:heels` or `front-squat:knees-in`; the list lives in `CHECK_IDS` in `src/formcheck/config.js` |
| `needs_review` | boolean. A reviewed entry (`false`) needs a summary, a cue and at least one exercise |
| `review_notes` | optional, up to 400 chars |
