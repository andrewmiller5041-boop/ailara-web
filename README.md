# AILARA — AI Health & Fitness Coaching Platform

> **Live App:** [ailara.app](https://ailara.app)

An AI health coaching web app built solo from concept to deployed product. AILARA provides personalized guidance across fitness, nutrition, supplementation, and wellness, powered by Claude.

![AILARA Screenshot](Screenshots/hero_2.png)![AILARA Screenshot](./Screenshots/hero_3.png)
---

## What It Does

Users get a personal AI health coach that:

- **Answers fitness and nutrition questions**, with source citations (Pro)
- **Builds custom workout programs** tailored to their goals, equipment, and schedule, linked to a library of 1,800+ workout videos
- **Generates personalized meal plans** from a library of 500+ recipes, with dietary-restriction filters
- **Tracks supplements, habits, and progress** with trend analytics and weight logging
- **Logs actions from chat**: the coach can log workouts, weight, and habits through tool calls
- **Checks lifting form from a video** (Form Check tab): on-device pose analysis of squat, deadlift, bench and overhead press, with movement-compensation findings (measurements only, no muscle or cause claims yet)

---

## Technical Architecture

### Frontend
- **React 18**: single-file component architecture (`src/App.jsx`, ~13,500 lines)
- **Vite**: compiled for production
- **PWA**: installable via "Add to Home Screen", offline-capable via a service worker
- Mobile-first responsive design
- **No accounts and no database.** All user data (profile, chat history, logs, meal plans) lives in the browser's `localStorage` through `src/storagePolyfill.js`. Data is per-device.

### AI
- **Model:** every AI call uses `claude-sonnet-5` (coach chat with tool calling, profile plan, meal plans, workout programs).
- **Prompts live on the server** (`server/prompts.js`, `server/tools.js`, `server/tasks.js`). The browser sends only a task name (`coach`, `meal_day`, `plan`, `workout_program`) and small variables; the server supplies the model, system prompt, token limit and tool definitions.
- **System prompt:** the coach prompt is large (~207 KB, measured at about 97k input tokens per call) and is sent with every coach message. The app does not mark any content with `cache_control`, so prompt caching is **not** active. Adding it is the biggest available cost reduction.
- **Thinking:** Sonnet 5 can emit a `thinking` block before its answer, and thinking tokens count against `max_tokens`. The JSON-only tasks (meal day, plan, workout program) disable thinking so their JSON is not truncated; client code reads the `text` block rather than `content[0]`.
- **No model routing.** There is no cheap-model/expensive-model classifier.

### Security
What exists:
- **Server-side API proxy** (`api/chat.js`): the Anthropic key never reaches the browser.
- **Proxy hardening** (anonymous app, so this is abuse-resistance, not user authentication):
  - requests must carry an `Origin` header matching this site (browsers always send it on POST); anything else gets `403` and never reaches Anthropic. Note a script can forge this header, so it raises the bar but is not a guarantee;
  - **task-based requests only:** callers cannot choose the model, system prompt, `max_tokens` or tools, and requests in the old free-form format are rejected; every variable and message is validated for type, size and shape; user text is inserted into prompt templates literally (no placeholder or `$`-pattern expansion);
  - best-effort per-IP rate limit in the function (30/min, 300/hour per server instance), plus a Vercel Firewall rate-limit rule on `/api/chat` (30 requests/60 s per IP) that is enforced platform-wide;
  - generic error responses; token usage and approximate cost logged per request.
- AI output is rendered through React (no `dangerouslySetInnerHTML` anywhere in the app).

Known limitations (not yet addressed):
- No user authentication, because there are no accounts. A determined attacker who forges headers and rotates IPs can still use the proxy; the Anthropic console spend limit and a platform-level rate limit/bot rule are the backstops.
- A forged request can still send ordinary chat messages to the coach (that is what the chat box does), within the validation, size and rate limits. It cannot supply its own system prompt, model or tools.
- No prompt-injection filtering and no output sanitization beyond React's escaping.
- The `update_profile` tool will write any profile field the model names; there is no field allowlist.
- Tool calls execute in the browser.

### Backend / Deployment
- **Vercel**: static hosting plus one serverless function (`/api/chat`), automatic deploys from GitHub.
- Set `ANTHROPIC_API_KEY` in the Vercel project's environment variables.

### Form Check (video lift analysis)

Users record or upload a clip of a set. Everything below runs **in the browser**; the video is never uploaded or stored.

- **Pose estimation:** MediaPipe Pose Landmarker (`@mediapipe/tasks-vision`, Apache-2.0). The WASM runtime and the "full" model (about 9 MB) are served from our own origin under `/mediapipe/` and are loaded only when a user opens the tab (lazy chunks; the main bundle is unchanged). The WASM is copied from `node_modules` by `scripts/copy-mediapipe.mjs` before `dev`/`build`; the model file is committed.
- **Analysis** (`src/formcheck/analysis.js`, pure and unit-tested): smoothing, rep segmentation, joint angles, bar path (estimated from the wrist, or the shoulder for squats), tempo, bar speed (m/s only if the profile has a height; otherwise torso-lengths per second) and a per-rep checklist with a 0-100 score.
- **Equipment tracking** (`src/formcheck/tracker.js`): for a barbell the plate is found in the pixels (circular Hough transform plus a circle fit, pure JS) and its centre is the bar. A standard plate is 450 mm across (changeable in the UI), which gives real-world scale, so bar speed in m/s needs no height. Dumbbells, kettlebells and bands have no plate, so the grip point from the hand landmarks is used. If nothing can be followed it falls back to the wrist or shoulder and says so. This is coaching feedback: smartphone bar tracking is less valid than a dedicated velocity device (Puppyn and Brughelli, 2026). Pueo et al. (2021) is not copied here because it needs coloured tape on the bar, markers on a Smith machine and a high-speed camera.
- **Six quality dimensions** (after the FitAQA benchmark, arXiv 2608.08736): every check is tagged alignment, symmetry, stability, coordination, tempo or completeness, and results show a score for each (or "not measured from this angle"). A video-quality gate flags dim light, a small or partly hidden lifter, cropped feet and a camera that is not side-on or front-on. Flagged phases (lowering, lifting) are marked per rep on the bar-height chart.
- **Two camera angles.** *Side view* checks technique and compensations (depth, torso angle, heels, bar path, lockout, arching, arms falling forward). *Front view* (squat, deadlift, overhead press) checks left/right differences: knees caving in, weight shift, uneven hips/shoulders, uneven lockout.
- **Measurement-only for now.** `FEATURES.causeClaims` in `src/formcheck/config.js` is **off**: results say what was measured ("knees moved toward each other in 8 of 12 reps") and do not name muscles, corrective plans or NASM, because that content is unreviewed and the checks are unvalidated. The AI coaching text is told the same on the server. The paragraph below describes the dormant layer.
- **Compensations → corrective plans** (dormant, `src/formcheck/corrective.js`): each finding maps to the muscles *commonly associated* with that pattern and a four-step plan in the order the NASM corrective exercise continuum uses (Inhibit, Lengthen, Activate, Integrate), with links to NASM's public articles. The wording is original. NASM is named only as the framework followed; the app is not affiliated with or endorsed by NASM.
- **AI coaching text** (`form_feedback` task, Claude Haiku): receives only structured numbers and whitelisted ids, never video or free text, and is counted against the free tier's daily AI limit.
- **History:** only the numbers (score, reps, compensations flagged) are saved in `localStorage` (`ailara:formchecks`). Patterns that recur across recent sets are surfaced with their plan.

**Limits, stated plainly**

- A phone video shows how someone moved, not which muscles are tight or weak. The muscle lists are hypotheses to test, never a diagnosis, and the UI says so.
- It is a 2D estimate. Accuracy depends on camera angle, lighting and the whole body being in frame; the bar is tracked from the plate only when a plate is visible; the wrist, hands or shoulder stand in otherwise. Hip or shoulder rotation, spinal rounding and head position cannot be seen, and the results screen says so.
- **All thresholds are coaching heuristics that have only been checked against synthetic skeleton data (`tests/formcheck*.mjs`), not against real lifters.** They need tuning on real clips before the results are relied on.
- The muscle/exercise mappings should be reviewed by a NASM-certified professional.
- Front view is not available for the bench press. Clips are limited to 60 seconds.

### Payments
**Not implemented.** The upgrade screen shows Pro ($4.99/mo) and Elite ($12.99/mo), but tapping "Upgrade" only sets a flag in `localStorage`; no payment is taken and nothing is enforced server-side. Anyone can set the flag themselves. Real billing needs accounts plus a payment provider (for example Stripe) with server-side verification.

---

## Tiers (as currently coded in the app)

| Feature | Free | Pro / Elite* |
|---------|------|-----|
| AI coach messages | 5 per day | Unlimited |
| Meal plan generations | 1 | Unlimited |
| Custom AI workout programs | No | Yes |
| Source citations on answers | No | Yes |
| Image analysis | No | Yes |
| Progress tracker, supplements, nutrition hub, workout library | Yes | Yes |

\*Elite's extra features (wearable sync, proactive check-ins, recovery coaching) are listed as "coming soon" and are not built.

These limits are enforced in the browser only.

---

## Cost

There is no verified cost model. Measured: a coach call sends about 97k input tokens (the system prompt), uncached, and a message that triggers a tool call makes two API calls. At the rate the proxy assumes for its logging ($3 per million input tokens) that is roughly $0.29 per call. Use the per-request cost lines in the Vercel function logs for real numbers.

---

## Project Structure

```
ailara-web/
├── api/
│   └── chat.js          # Vercel serverless proxy — holds the API key server-side
├── src/
│   ├── App.jsx          # The whole app
│   ├── main.jsx         # React entry
│   ├── storagePolyfill.js  # window.storage backed by localStorage
│   └── formcheck/       # Form Check (lazy-loaded)
│       ├── FormCheck.jsx   # UI: capture, player + overlay, findings, history
│       ├── pose.js         # MediaPipe loading + frame extraction (on-device)
│       ├── analysis.js     # Reps, angles, scoring, findings (pure)
│       ├── lifts.js        # Side-view lift definitions + checks
│       ├── front.js        # Front-view asymmetry checks
│       ├── geometry.js     # Shared math helpers
│       └── corrective.js   # Compensation → muscles → corrective plan
├── server/              # Server-only: never imported by src/
│   ├── prompts.js       # System prompts
│   ├── tools.js         # Coach tool definitions
│   └── tasks.js         # Task → Anthropic request builder + validation
├── public/mediapipe/    # Pose model (committed) + WASM (generated at build)
├── scripts/copy-mediapipe.mjs
├── tests/
│   ├── chat.test.mjs    # Proxy hardening tests (npm test)
│   ├── formcheck.test.mjs  # Analysis + corrective-data tests, synthetic lifter
│   └── formcheck-synth.mjs # Synthetic skeleton generator
├── assets/ icons/ Screenshots/
├── index.html           # App shell
├── manifest.json        # PWA manifest
├── sw.js                # Service worker
├── privacy.html terms.html
└── vercel.json          # Routing + security headers
```

---

## Key Engineering Decisions

**Why a single-file React component?**
It started as a Claude.ai artifact for rapid prototyping and was shipped as is. It works, but the file is very large; splitting it is future work.

**Why a serverless proxy?**
It keeps the API key off the client with no server to manage.

**Why PWA over native app?**
Faster to market, no App Store review, works on iOS and Android.

---

## Running Locally

```bash
git clone https://github.com/andrewmiller5041-boop/ailara-web.git
cd ailara-web
npm install

# Set your Anthropic API key (see .env.example)
cp .env.example .env   # then fill in ANTHROPIC_API_KEY

# Serves both the app and the /api/chat proxy
npx vercel dev
```

Open `http://localhost:3000`. Run the proxy tests with `npm test`.

---

## Deployment

Pushing to `main` deploys to production through the Vercel GitHub integration. Set `ANTHROPIC_API_KEY` in Vercel → Settings → Environment Variables.

---

## Built By

**Andrew Miller**
AI Engineer · Supply Chain Senior Consultant · U.S. Army Officer
[LinkedIn](https://linkedin.com/in/andrew-miller-56115a20a) · [andrewmiller5041@gmail.com](mailto:andrewmiller5041@gmail.com)

---

## License

MIT — feel free to fork and adapt.
