// Daily limits and a daily spending cap, counted on the server so they cannot be reset from the browser.
// Counts live in Upstash Redis (added to the Vercel project as "Upstash for Redis"), reached over its REST API.
// There are no accounts, so a "person" is a random ID kept in the browser plus the network address. Clearing the
// browser gets a new ID; the per-address limit and the spending cap still hold.
import { createHmac } from 'node:crypto';

const DAY_SECONDS = 2 * 24 * 60 * 60; // keys outlive their day a little, then delete themselves
const FOLLOW_UP_SECONDS = 5 * 60;

const setting = (name, fallback) => {
  const n = Number(process.env[name]);
  return process.env[name] !== undefined && process.env[name] !== '' && Number.isFinite(n) && n >= 0 ? n : fallback;
};
export const limits = () => ({
  chatPerDevice: setting('CHAT_DAILY_PER_DEVICE', 5),
  chatPerAddress: setting('CHAT_DAILY_PER_IP', 20), // higher than per device: a home or gym shares one address
  otherPerAddress: setting('AI_DAILY_OTHER_PER_IP', 30), // plans, meal days (7 per weekly plan) and form cues
  budgetUsd: setting('AI_DAILY_BUDGET_USD', 10),
});

// Set aside before a request runs, then corrected to what it really cost. At or above the worst case for each task,
// so requests arriving together cannot run past the cap.
export const RESERVE_USD = { coach: 0.35, plan: 0.05, meal_day: 0.02, workout_program: 0.04, form_feedback: 0.002 };

const store = () => {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
};

async function run(db, commands) {
  const response = await fetch(`${db.url}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${db.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(3000),
  });
  const data = await response.json();
  if (!response.ok || !Array.isArray(data) || data.some((r) => r.error)) throw new Error(`limit store ${response.status}`);
  return data.map((r) => r.result);
}

const micro = (usd) => Math.round(usd * 1_000_000);
const toolResults = (m) => (m && Array.isArray(m.content) ? m.content.filter((b) => b.type === 'tool_result') : []);

const refuse = (status, message) => ({ ok: false, status, message });
export const UNAVAILABLE = 'AI features are temporarily unavailable. Please try again in a few minutes.';

let warned = false;

// Call before spending anything. Returns a refusal, or a ticket to settle once the request is done.
export async function openGate({ task, messages, address, deviceId }) {
  const nothing = { ok: true, settle: async () => {}, release: async () => {}, allowFollowUp: async () => {} };
  const db = store();
  if (!db) {
    if (!warned) console.warn('[AILARA] No limit store configured: daily limits and the spending cap are OFF.');
    warned = true;
    return nothing;
  }
  const cap = limits();
  const day = new Date().toISOString().slice(0, 10);
  const hide = (value) => createHmac('sha256', db.token).update(String(value)).digest('hex').slice(0, 32);
  const spendKey = `spend:${day}`;
  const reserved = micro(RESERVE_USD[task] ?? RESERVE_USD.coach);
  const giveBack = [];

  try {
    const [spent] = await run(db, [['INCRBY', spendKey, reserved], ['EXPIRE', spendKey, DAY_SECONDS]]);
    giveBack.push(['INCRBY', spendKey, -reserved]);
    if (spent > micro(cap.budgetUsd)) {
      await run(db, giveBack);
      console.warn(`[AILARA] Daily spending cap reached (${cap.budgetUsd} USD).`);
      return refuse(503, 'AI features have reached their limit for today. Please try again tomorrow.');
    }

    // The second half of an answer that used a tool is not a new question. It is only free if we saw the model ask for
    // exactly those tools a moment ago, so it cannot be faked to get round the limit.
    let followUp = false;
    const results = task === 'coach' ? toolResults(messages?.at(-1)) : [];
    if (results.length && results.length === messages.at(-1).content.length) {
      const found = await run(db, results.map((r) => ['GETDEL', `followup:${hide(r.tool_use_id)}`]));
      followUp = found.every(Boolean);
    }

    if (!followUp) {
      const counted = task === 'coach'
        ? [[`q:device:${day}:${hide(deviceId || address)}`, cap.chatPerDevice], [`q:address:${day}:${hide(address)}`, cap.chatPerAddress]]
        : [[`other:address:${day}:${hide(address)}`, cap.otherPerAddress]];
      const counts = await run(db, counted.flatMap(([key]) => [['INCR', key], ['EXPIRE', key, DAY_SECONDS]]));
      counted.forEach(([key]) => giveBack.push(['DECR', key]));
      if (counted.some(([, max], i) => counts[2 * i] > max)) {
        await run(db, giveBack);
        return refuse(429, task === 'coach'
          ? "You've used today's questions. They reset at midnight UTC."
          : "You've reached today's limit for this. It resets at midnight UTC.");
      }
    }
  } catch (err) {
    // If the counts cannot be read, stop rather than run without limits.
    console.error('[AILARA] limit store failed:', err.message);
    return refuse(503, UNAVAILABLE);
  }

  const quietly = async (commands) => {
    try { await run(db, commands); } catch (err) { console.error('[AILARA] limit store failed:', err.message); }
  };
  return {
    ok: true,
    settle: (usd) => quietly([['INCRBY', spendKey, micro(usd) - reserved]]),
    // The request failed: it does not count, and only what was really spent (the screening call) stays on the total.
    release: (usd = 0) => quietly([...giveBack, ['INCRBY', spendKey, micro(usd)]]),
    allowFollowUp: (ids) => (ids.length ? quietly(ids.map((id) => ['SET', `followup:${hide(id)}`, '1', 'EX', FOLLOW_UP_SECONDS])) : Promise.resolve()),
  };
}
