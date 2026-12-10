# AILARA Trainer Redesign — Plan

Branch: `trainer-redesign` (local only; nothing pushed, nothing deployed).
Status: **plan only — no feature code written. Waiting for approval.**

## 1. Goal

Turn AILARA from a single-user consumer coach into a platform where **personal trainers** run their clients:
trainer + client accounts, invites, intake, program building, AI drafts in the trainer's style, workout logging,
an AI coach that speaks in the trainer's voice (trainer-approved by default), weekly summaries, adherence flags,
and trainer billing with per-trainer AI cost tracking.

## 2. What the code is today (verified)

| Area | Finding |
|---|---|
| Frontend | `src/App.jsx` — one 13,539-line React file. `AilaraApp` (line 13162) holds tab state; no router. Tabs: Coach, Workouts, Resources, Meals, Supplements, Progress, Profile. |
| Persistence | **No backend, no database, no accounts.** Everything is `localStorage` via `src/storagePolyfill.js` (`window.storage`), keys `ailara:*` (profile, chatHistory, workouts, weightLog, checked, mealPlan, tier, isPro, …). |
| Workout log shape | `ailara:workouts` = array of `{type, duration, feel, creator, videoTitle, notes, date, id, loggedByAI}`. No sets/reps/weight. |
| AI | 5 call sites `fetch("/api/chat")` (profile plan L4696, meals L5363, coach L7181/L7218, workouts L10510), all `claude-sonnet-5`. Coach uses tool-calling (`AILARA_TOOLS`, L6727: log_workout, log_weight, log_habit, update_profile, search_workouts, …). |
| Proxy | `api/chat.js` — forwards to Anthropic, model allowlist, `max_tokens` ≤ 8000, logs cost. **No authentication, no per-user limit.** |
| Billing | **Does not exist.** `handleUpgrade` (L13182) sets `tier` in localStorage for free. No Stripe code anywhere. |
| Safety | `CHAT_SYSTEM` (L1375) has a prompt-only emergency rule (chest pain/stroke etc.) and a "never diagnose" rule. **Nothing handles self-harm, and nothing is enforced outside the prompt.** |
| Build | `npm run build` passes on this branch (bundle 1.5 MB / 313 KB gzip). No tests, no linter, no router. |
| Deploy | Vercel, GitHub-connected. Pushes to `main` deploy production (`ailara.app`). A pushed branch gets a preview deploy. |

### Problems found that the redesign must address (not caused by this work)

1. **`/api/chat` is open to the internet.** CORS only restrains browsers; `curl` can call it with any prompt and burn the Anthropic key (Opus is allowlisted, 8000 tokens). Per-trainer cost tracking is meaningless until callers are authenticated.
2. **README overstates security.** It claims input sanitization, a tool-call allowlist, a 14-field `update_profile` allowlist, and Haiku routing via `classifyMessage()`. None of those exist in `App.jsx`: `update_profile` writes any field the model names, and every call uses Sonnet. I will fix the README as part of Phase 1 rather than build on false assumptions.
3. **Tier gating is client-side only** (and prices disagree: README $7.99/$14.99 and 3 msgs/day vs. app $4.99/$12.99 and 5/day). Existing "Pro/Elite" is cosmetic.
4. **Cost formula hardcodes Sonnet rates** for every model (`api/chat.js`), so Haiku/Opus costs would be wrong.

## 3. Target architecture

```
Consumer app (existing, repo root)  — NOT modified by this work
  └─ its own Vercel project, ailara.app, own /api/chat

Trainer platform (NEW separate app, repo folder `trainer/`, its own Vercel project)
Browser (Vite/React)
  ├─ Trainer UI  trainer/src/trainer/* (Clients, Builder, Inbox, Summaries, Billing)
  └─ Client UI   trainer/src/client/*  (Program, Log, Messages, Intake)
        │  Authorization: Bearer <session JWT>
Vercel Functions (api/*)  ── all authz + AI happens here, never in the browser
  ├─ api/auth/*  api/trainer/*  api/client/*  api/billing/*  api/ai/*  api/webhooks/*
  └─ lib/ (db, authz, triage, callModel, prompts, pricing)
        │
Postgres (data)   Anthropic (via one choke-point `callModel()`)   Stripe (billing)
```

Principles:
- **Separate app (decided).** The trainer platform is its own app in `trainer/` with its own `package.json`, own Vercel project, own database and own API. `src/App.jsx` and the consumer deploy are not touched. Shared content (e.g. the workout library) is copied or imported read-only, never edited in place.
- **One choke point for model calls** (`lib/callModel.js`): authenticates, checks budget, logs usage/cost, applies triage. No feature calls Anthropic any other way.
- **Server owns IDs and roles.** Every query is scoped by `trainer_id` / `client_id` derived from the verified session, never from request bodies.
- **Consumer app is left alone.** The trainer app never calls the consumer `/api/chat`; all its AI goes through authenticated `/api/ai/*` endpoints where the server builds the prompt. The open-proxy and README issues in §2 are in the consumer app and are **out of scope here** — I'll flag them as a separate change for you to schedule.

### Proposed services (all via Vercel Marketplace; **none installed until you approve**)

| Need | Proposal | Notes |
|---|---|---|
| Database | **Neon Postgres** | Free tier available; separate dev and prod databases. |
| Auth | **Clerk** (React SDK works with Vite) | Roles stored in our DB, not trusted from client. Free up to a MAU cap. |
| Payments | **Stripe**, **test mode only** until you approve live | Trainers pay AILARA (subscriptions). Stripe Connect is *not* needed in this scope. |
| Email (invites, flag alerts) | Decision needed — see §8 | In-app notifications work without it. |

## 4. Data model (Postgres)

`users` (id, auth_id, role: trainer|client|owner) · `trainers` (user_id, display_name, voice_profile jsonb, ai_approval_required default **true**, plan_id) · `clients` (id, user_id nullable until accepted, trainer_id, status: invited|active|paused|archived, goals, flags jsonb) · `invites` (token_hash, trainer_id, email, expires_at, accepted_at) · `intake_templates` / `intake_responses` (incl. health-screen answers, consent timestamps) · `exercises` (library ref or custom) · `programs` / `program_days` / `program_exercises` (sets, reps, load, rest, notes) · `assignments` (client ↔ program, start date) · `workout_logs` (assignment_id, date, per-set reps/weight/RPE, feel, notes) · `messages` (thread, sender, body, `origin`: human|ai_draft, `status`: held_for_trainer|pending_approval|sent|rejected) · `safety_flags` (message_id, category, severity, reviewed_by/at) · `weekly_summaries` · `adherence_flags` · `plans` (name, client_limit, monthly_ai_budget_usd, stripe_price_id) · `subscriptions` · `ai_usage` (trainer_id, client_id, feature, model, input/output/cache tokens, cost_usd, created_at) · `audit_log`.

Migrations are plain SQL files in `db/migrations/`, applied to **dev** only by me; production migrations only on your explicit go-ahead.

## 5. Phases (I stop for your review after each)

### Phase 1 — Accounts, invites, intake
- Auth + roles; trainer signup; trainer dashboard shell; client list.
- Invite flow: trainer enters email → single-use, expiring, hashed token link → client signs up → linked to that trainer. Trainers can only see their own clients (enforced + tested).
- Intake: trainer-editable template (defaults seeded from the existing onboarding fields + a PAR-Q-style health screen); client completes it; consent for trainer access + AI processing recorded.
- **Foundations shipped here:** scaffold `trainer/` app, dev database + auth wired, Vitest with authz tests for tenant isolation.
- Done when: two trainers + their clients exist in dev and a cross-tenant read/write is provably rejected by tests; consumer app untouched.

### Phase 2 — Program builder, AI drafts, workout logging
- Builder UI (weeks → days → exercises → sets/reps/load), exercise picker backed by the existing `WORKOUT_LIBRARY`, templates, duplicate/assign.
- **AI program drafts in the trainer's style:** trainer supplies a voice/method profile (philosophy, preferred exercises, cue style, 3–5 sample programs or messages) saved to `voice_profile`. Draft = structured JSON validated against a schema, shown as an editable draft; nothing reaches a client until the trainer assigns it.
- Client logging: per-set reps/weight/RPE against the assigned day (new `workout_logs`; consumer `ailara:workouts` stays as is).
- Done when: trainer builds, AI-drafts, edits and assigns a program; client logs a session; trainer sees it.

### Phase 3 — AI coach in the trainer's voice, with mandatory safety routing
- Client ↔ trainer messaging thread. AI produces a **draft reply in the trainer's voice**; with `ai_approval_required = true` (default) the trainer approves/edits/rejects before the client sees anything. Turning approval off is allowed per trainer but never applies to flagged messages.
- **Safety triage (§6) runs before any generation.** Pain, injury, medical, and self-harm messages are held for the trainer and the AI is never invoked on them.
- Client UI labels AI-assisted replies (wording in §8).
- Done when: the red-team corpus (§6) passes 100% and every flagged message demonstrably produces zero model calls.

### Phase 4 — Weekly summary and adherence flags
- Scheduled job (Vercel Cron) per client: adherence %, volume trend, bodyweight, notable PRs, plus a short narrative. Trainer sees it in a weekly digest; optional client-facing version goes through the same approval gate.
- Adherence flag: configurable (default: no logged workout for N days or < X% of scheduled sessions). Flags surface in the trainer dashboard with one-click "message client" (draft + approval).
- Summary narratives are generated from structured stats only (no free-text client messages), to keep health disclosures out of unreviewed AI output.

### Phase 5 — Trainer billing and AI cost tracking
- Plans with **client limits** (e.g. Starter / Pro / Studio — *numbers and prices are yours to decide*; I will use clearly marked placeholders). Limit enforced server-side on invite creation and acceptance. Downgrades never delete clients; they just block adding new ones.
- Stripe Checkout + Customer Portal + webhook (signature-verified, idempotent) → `subscriptions`. **Test mode only**; creating live prices or going live needs your explicit approval.
- AI cost: `callModel()` writes an `ai_usage` row per call using a per-model price table (fixes 2.4). Owner view: cost, revenue and margin per trainer; per-plan monthly AI budget with soft warning and hard cap (hard cap degrades to "no AI drafts", never to unreviewed sends).
- Retire the fake `handleUpgrade` path for the consumer app only if you want it replaced (decision §8).

## 6. Safety design for Phase 3

Requirement: messages about **pain, injury, medical issues, or self-harm always go to the trainer and never get an AI reply.**

1. **Layer 1 — deterministic lexicon** (regex, run server-side, before anything else): pain/hurt/ache/sore-that-won't-go, injury/strain/sprain/torn, numbness/tingling, dizzy/faint, chest/heart, medication/diagnosis/doctor/pregnant, and self-harm phrasing incl. euphemisms and common misspellings.
2. **Layer 2 — classifier** (cheap model, JSON-only output, no free text). **Fail closed:** timeout, error, malformed output or low confidence ⇒ treat as flagged.
3. A flag creates a `safety_flags` row, sets the message `held_for_trainer`, notifies the trainer in-app (self-harm = urgent priority), and **returns without calling the generation model.** The generation prompt never contains the flagged text. **Decided: for self-harm the client sees no automated reply or notice at all** (to be revisited later; the plan's earlier proposal of a fixed 988/911 notice is parked).
4. **Output check:** AI drafts are re-scanned; a draft that gives medical/pain advice is downgraded to held and not shown to the client.
5. Thread stays trainer-only after a flag until the trainer clears it (proposed; see §8).
6. Tests: a red-team corpus (target ≥ 150 phrasings, including indirect and misspelled ones) must hold 100%; a test asserts the model client is never called for flagged input.

Honest limit: no filter has perfect recall. That is why trainer approval is on by default and why layers 1+2 fail closed. I will report the corpus results rather than claim a guarantee.

## 7. Guardrails I will follow

- Work only on `trainer-redesign`; **no push to `main`, no deploy, no production changes.** I will not push the branch either unless asked (a push triggers a Vercel preview build).
- Dev database and dev Stripe test keys only; production migrations/keys only with your explicit approval.
- I will ask before: deleting any data, changing live prices, adding a paid service, or touching production.
- No secrets in the repo (`.env*` stays gitignored; I will extend `.env.example` with names only).
- I will pause and wait after every phase.

## 8. Decisions I need from you

1. **Services:** OK to provision Neon (DB) + Clerk (auth) + Stripe (test mode) via the Vercel Marketplace, in a dev environment first? Any of them you'd rather swap (e.g. Supabase for DB+auth in one)?
2. **Consumer app:** keep it working as-is for non-trainer users (recommended), or retire it once trainers launch?
3. **Self-harm handling:** you said no AI reply. I propose showing the client a *fixed, pre-written* notice (not AI-generated) that their trainer has been alerted, plus 988/911 resources. Okay, or hold completely silently?
4. **Post-flag behaviour:** lock the thread to trainer-only until cleared (recommended)?
5. **AI disclosure to clients:** label approved AI-assisted messages as "Drafted with AI, approved by <trainer>" (recommended), or say nothing?
6. **Notifications:** in-app only for now, or add an email service (another provider) for invites and urgent flags?
7. **Plan structure:** how many trainer plans, their client limits and prices (I'll use placeholders until you say).
8. **Also treat eating-disorder and pregnancy content as always-route-to-trainer?** (Not in your list; I'd add them.)
9. **Legal:** client health data + AI processing need updated `privacy.html` / `terms.html` and consent copy; worth a lawyer's review before real clients. I'll draft, not finalize.

## 9. Risks

- Auth/tenant isolation mistakes leak health data → mitigated by server-derived scoping + isolation tests in Phase 1.
- Keyword/classifier misses → approval-by-default + fail-closed + reported corpus results.
- LLM cost runaway → authenticated calls only, per-trainer budgets, hard caps.
- Single huge `App.jsx` → keep new work out of it; no refactor of the consumer app in this scope.
- Free-tier DB/auth limits → check before launch; flagged in Phase 5.
