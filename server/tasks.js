// Turns a client "task" request into an Anthropic request. The browser never
// supplies a model, system prompt, token limit, or tool definitions — only a
// task name and small, validated variables. Everything else lives here.
import {
  CHAT_SYSTEM, CHAT_CONTEXT, MEAL_DAY_SYSTEM, PLAN_SYSTEM, WORKOUT_PROGRAM_SYSTEM, IMAGE_CONTEXT, FORM_FEEDBACK_SYSTEM, FORM_FEEDBACK_MEASURED_SYSTEM,
} from './prompts.js';
import { referenceFor } from './reference.js';
import { AILARA_TOOLS } from './tools.js';
import { COMPENSATIONS } from '../src/formcheck/corrective.js';
import { FEATURES } from '../src/formcheck/config.js';

const MODEL = 'claude-sonnet-5';
// Short summarising task: a small model is plenty and far cheaper than the coach.
const FORM_MODEL = 'claude-haiku-5-5';
// The coach instructions and tools are about 60,000 tokens and the same for everyone, so they are cached. A cached
// read costs about a tenth of the normal price; writing the cache costs a quarter more. The default cache lasts
// 5 minutes from its last use. With steady traffic (a few chat questions an hour or more) { type: 'ephemeral', ttl: '1h' }
// is cheaper; with less, its higher write price costs more than it saves.
const COACH_CACHE = { type: 'ephemeral' };
// Most conversation one chat request may send. Without this a single scripted request could send millions of
// characters and cost dollars. Older turns are left out first.
export const MAX_CHAT_CHARS = 100_000;
export const MAX_CHAT_IMAGES = 4;
const FORM_LIFTS = { squat: 'Squat', deadlift: 'Deadlift', bench: 'Bench press', ohp: 'Overhead press' };
const FORM_VIEWS = { side: 'side-on', front: 'front-on', rear: 'rear (filmed from behind)' };
// Check labels come from the app's own check list; allow only plain label characters.
// Units a check may report, mapped to words for the model. Anything else is rejected.
const CHECK_UNITS = { '\u00b0': 'degrees', torso: 'torso lengths', s: 'seconds', forearm: 'forearm lengths', 'hip-widths': 'hip widths' };
const LABEL_RE = /^[A-Za-z0-9 ,.'\u2019/()%\u00b0-]{1,60}$/;
export const MAX_MESSAGES = 200;

const PLAN_TYPES = new Set(['FAT SHRED', 'BALANCE BOOSTER', 'ENDURANCE', 'MASS BUILDER']);
const WEEKDAYS = new Set(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);
// 'thinking' blocks come back from the model and are echoed on tool follow-ups.
const BLOCK_TYPES = new Set(['text', 'image', 'tool_use', 'tool_result', 'thinking', 'redacted_thinking']);

// Structured-JSON tasks: thinking tokens count against max_tokens and truncate the JSON.
const NO_THINKING = { type: 'disabled' };

const isStr = (v, max) => typeof v === 'string' && v.length <= max;
const isNum = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const bad = (msg) => ({ error: msg });

// Single-pass fill: values are inserted literally and never re-scanned, so user
// text containing "{MEMORY}" or "$&" cannot alter or expand the template.
function fill(template, values) {
  return template.replace(/\{([A-Z_]+)\}/g, (m, k) => (Object.hasOwn(values, k) ? String(values[k]) : m));
}

function validMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) return false;
  if (messages[messages.length - 1].role !== 'user') return false;
  return messages.every((m) => {
    if (!m || (m.role !== 'user' && m.role !== 'assistant')) return false;
    if (typeof m.content === 'string') return m.content.length <= 60000;
    if (!Array.isArray(m.content) || m.content.length > 50) return false;
    return m.content.every((b) => {
      if (!b || !BLOCK_TYPES.has(b.type)) return false;
      if (b.type === 'text') return isStr(b.text, 60000);
      if (b.type === 'image') {
        return b.source?.type === 'base64' && IMAGE_TYPES.has(b.source.media_type) && isStr(b.source.data, 3_000_000);
      }
      if (b.type === 'thinking') return isStr(b.thinking ?? '', 60000) && isStr(b.signature ?? '', 20000);
      if (b.type === 'redacted_thinking') return isStr(b.data ?? '', 60000);
      return true;
    });
  });
}

// Characters a message costs, not counting image data (images are limited by number instead).
const textSize = (m) => (typeof m.content === 'string' ? m.content.length
  : JSON.stringify(m.content, (k, v) => (k === 'data' && typeof v === 'string' ? '' : v)).length);

// Keeps the newest part of a conversation that fits, starting on a real user message, and only the newest images.
function trimHistory(messages) {
  let start = messages.length;
  for (let used = 0; start > 0 && used + textSize(messages[start - 1]) <= MAX_CHAT_CHARS; start--) used += textSize(messages[start - 1]);
  const opens = (m) => m.role === 'user' && !(Array.isArray(m.content) && m.content.some((b) => b.type === 'tool_result'));
  while (start < messages.length && !opens(messages[start])) start++;
  if (start === messages.length) return null;
  let images = 0;
  return messages.slice(start).reverse().map((m) => (Array.isArray(m.content)
    ? { ...m, content: m.content.map((b) => (b.type === 'image' && ++images > MAX_CHAT_IMAGES ? { type: 'text', text: '[An earlier image is no longer attached]' } : b)) }
    : m)).reverse();
}

// User-supplied text cannot close the context block early and pose as instructions.
const asData = (v) => v.replace(/<\s*\/?\s*app_context[^>]*>/gi, '');

const TASKS = {
  plan(v) {
    if (!isStr(v.profileText, 6000) || !v.profileText) return bad('Invalid profile');
    return {
      max_tokens: 3000,
      thinking: NO_THINKING,
      system: PLAN_SYSTEM,
      messages: [{ role: 'user', content: `Generate my personalized plan based on this profile:\n${v.profileText}\n\nReturn ONLY valid JSON.` }],
    };
  },

  meal_day(v) {
    const ok = PLAN_TYPES.has(v.planType) && WEEKDAYS.has(v.dayName)
      && isNum(v.calories, 500, 8000) && isNum(v.protein, 0, 1000) && isNum(v.carbs, 0, 1500)
      && isNum(v.fat, 0, 700) && Number.isInteger(v.mealCount) && v.mealCount >= 1 && v.mealCount <= 8
      && isStr(v.profile, 500) && isStr(v.allergies, 300)
      && Array.isArray(v.avoid) && v.avoid.length <= 40 && v.avoid.every((a) => isStr(a, 80));
    if (!ok) return bad('Invalid meal plan request');
    const system = fill(MEAL_DAY_SYSTEM, {
      PLAN_TYPE: v.planType, CALORIES: v.calories, PROTEIN: v.protein, CARBS: v.carbs,
      FAT: v.fat, MEAL_COUNT: v.mealCount, PROFILE: v.profile, ALLERGIES: v.allergies,
    });
    const avoid = v.avoid.length ? `Avoid repeating: ${v.avoid.join(', ')}.` : '';
    return {
      max_tokens: 1500,
      thinking: NO_THINKING,
      system,
      messages: [{ role: 'user', content: `Generate meals for ${v.dayName}. ${avoid} Return JSON only.` }],
    };
  },

  workout_program(v) {
    if (!isStr(v.profileText, 1000) || !v.profileText) return bad('Invalid profile');
    return {
      max_tokens: 3000,
      thinking: NO_THINKING,
      system: WORKOUT_PROGRAM_SYSTEM,
      messages: [{ role: 'user', content: `Build a weekly workout program for: ${v.profileText} Return JSON only.` }],
    };
  },

  // Input is structured numbers + whitelisted ids only (no free text from the browser).
  form_feedback(v) {
    if (!Object.hasOwn(FORM_LIFTS, v.lift) || !Object.hasOwn(FORM_VIEWS, v.view)) return bad('Invalid form request');
    const lift = FORM_LIFTS[v.lift];
    const view = FORM_VIEWS[v.view];
    const pctOk = (x) => x === null || x === undefined || isNum(x, 0, 100);
    if (!Number.isInteger(v.reps) || v.reps < 1 || v.reps > 100) return bad('Invalid form request');
    if (!pctOk(v.velocityLossPct)) return bad('Invalid form request'); // an older client may still send avgScore: it is ignored
    if (!Array.isArray(v.checks) || v.checks.length > 16 || !Array.isArray(v.findings) || v.findings.length > 9) return bad('Invalid form request');
    const countOk = (n, min) => Number.isInteger(n) && n >= min && n <= 100;
    const valueOk = (c) => (c.value === undefined && c.unit === undefined) || (isNum(c.value, -1000, 1000) && Object.hasOwn(CHECK_UNITS, c.unit));
    const checksOk = v.checks.every((c) => c && typeof c.label === 'string' && LABEL_RE.test(c.label) && countOk(c.flagged, 0) && countOk(c.total, 1) && valueOk(c));
    const findingsOk = v.findings.every((f) => f && typeof f.comp === 'string' && Object.hasOwn(COMPENSATIONS, f.comp)
      && (f.severity === 'warn' || f.severity === 'fail') && countOk(f.flagged, 1) && countOk(f.total, 1));
    if (!checksOk || !findingsOk) return bad('Invalid form request');

    const lines = [
      `Lift: ${lift} (filmed ${view}). Reps analysed: ${v.reps}.`,
      v.velocityLossPct ? `Bar speed dropped about ${Math.round(v.velocityLossPct)}% from the first to the last rep.` : '',
      'Check results (a "problem" means the check FAILED or was borderline on that rep):',
      ...v.checks.map((c) => (c.flagged === 0
        ? `- ${c.label}: fine in all ${c.total} reps`
        : `- ${c.label}: a PROBLEM in ${c.flagged} of ${c.total} reps${c.value === undefined ? '' : `, typical measured value on those reps: ${c.value} ${CHECK_UNITS[c.unit]}`}`)),
    ];
    if (v.findings.length) {
      lines.push('Movement compensations flagged (most important first):');
      for (const f of v.findings) {
        const c = COMPENSATIONS[f.comp];
        if (!FEATURES.causeClaims) { lines.push(`- ${c.name} (${f.severity}, ${f.flagged}/${f.total} reps): ${c.observed}`); continue; }
        const plan = ['inhibit', 'lengthen', 'activate', 'integrate']
          .map((p) => `${p}: ${c.plan[p].map((e) => e.name).join(' / ')}`).join('; ');
        lines.push(`- ${c.name} (${f.severity}, ${f.flagged}/${f.total} reps). `
          + (c.overactive.length ? `Commonly associated overactive: ${c.overactive.join(', ')}. Underactive: ${c.underactive.join(', ')}. ` : 'Left/right pattern; no specific muscles listed. ')
          + `Corrective plan - ${plan}.`);
      }
    } else {
      lines.push('No movement compensations were flagged.');
    }
    return {
      model: FORM_MODEL,
      max_tokens: 700,
      thinking: NO_THINKING,
      system: FEATURES.causeClaims ? FORM_FEEDBACK_SYSTEM : FORM_FEEDBACK_MEASURED_SYSTEM,
      messages: [{ role: 'user', content: lines.filter(Boolean).join('\n') }],
    };
  },

  coach(v, messages) {
    const ok = isStr(v.profile, 4000) && isStr(v.planStatus, 8000) && isStr(v.memory, 4000)
      && Object.hasOwn(IMAGE_CONTEXT, v.imageContext);
    if (!ok) return bad('Invalid coach context');
    if (!validMessages(messages)) return bad('Invalid messages');
    const recent = trimHistory(messages);
    if (!recent) return bad('That message is too long. Please shorten it and try again.');
    const context = fill(CHAT_CONTEXT, {
      PROFILE: asData(v.profile), PLAN_STATUS: asData(v.planStatus), MEMORY: asData(v.memory),
      IMAGE_CONTEXT: IMAGE_CONTEXT[v.imageContext],
    });
    const reference = referenceFor(recent, v.planStatus);
    return {
      max_tokens: 4000,
      // Order matters: tools, the rules everyone gets, then any reference material this question needs (each cached up to
      // there), then what differs per user.
      system: [
        { type: 'text', text: CHAT_SYSTEM, cache_control: COACH_CACHE },
        ...(reference ? [{ type: 'text', text: reference, cache_control: COACH_CACHE }] : []),
        { type: 'text', text: context },
      ],
      tools: AILARA_TOOLS,
      messages: recent,
    };
  },
};

// Returns { payload } ready for Anthropic, or { error } for the client.
export function buildRequest(body) {
  const { task, vars, messages } = body || {};
  if (typeof task !== 'string' || !Object.hasOwn(TASKS, task)) {
    return bad('Please refresh the page to get the latest version of AILARA.');
  }
  if (vars === null || typeof vars !== 'object' || Array.isArray(vars)) return bad('Invalid request');
  const built = TASKS[task](vars, messages);
  if (built.error) return built;
  return { payload: { model: MODEL, ...built } };
}
