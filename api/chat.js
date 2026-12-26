// ── AILARA API Proxy — Vercel Serverless Function ─────────────────────────
// Anonymous consumer app: no user accounts, so this is abuse hardening, not
// user authentication. The browser sends only a task name + small validated
// variables; the model, system prompts, token limits and tool definitions all
// live on the server (see server/tasks.js), so a caller cannot supply their
// own system prompt or pick a model. Layers: Origin check, task validation,
// per-IP rate limit (here + a Vercel Firewall rule), daily limits and a daily spending cap (server/limits.js),
// a topic screen for chat (server/screen.js), and the Anthropic spend limit.
import { buildRequest } from '../server/tasks.js';
import { estimateCost } from '../server/pricing.js';
import { openGate, paymentsLive, RESERVE_USD, UNAVAILABLE } from '../server/limits.js';
import { turnedAway, clientIp } from '../server/http.js';
import { subscriberFor } from '../server/stripe.js';
import { screen, REFUSAL } from '../server/screen.js';

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';

const MAX_BODY_CHARS = 3_500_000; // Vercel's own limit is 4.5 MB

const hasImage = (messages) => Array.isArray(messages)
  && messages.some((m) => Array.isArray(m?.content) && m.content.some((b) => b?.type === 'image'));

// The browser's word for its own plan is not trusted: that line is replaced with what the server knows.
function withPlan(body, pro) {
  const status = body.vars?.planStatus;
  if (typeof status !== 'string') return body;
  const used = Number(status.match(/PLANS_USED=(\d{1,4})/)?.[1] || 0);
  const line = `{USER_TIER: ${pro ? 'PRO' : 'FREE'}, CITATIONS_ENABLED=${pro ? 'YES' : 'NO'}, PRO=${pro ? 'YES' : 'NO'}, PLANS_USED=${used}, FREE_PLANS_USED=${used}, PAID_PLANS=YES}`;
  return { ...body, vars: { ...body.vars, planStatus: line + status.replace(/^\s*\{[^{}]*\}/, '') } };
}

export default async function handler(req, res) {
  if (turnedAway(req, res)) return;

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'Service not configured' });

  let size = 0;
  try { size = JSON.stringify(req.body || {}).length; } catch { size = Infinity; }
  if (size > MAX_BODY_CHARS) return res.status(413).json({ error: 'Request too large' });

  let body = req.body || {};
  let subscriber = null;
  if (paymentsLive()) {
    try {
      if (body.pass) subscriber = await subscriberFor(body.pass);
    } catch (err) {
      console.error('[AILARA] subscription check failed:', err.message);
      return res.status(503).json({ error: UNAVAILABLE });
    }
    if (!subscriber && body.task === 'workout_program') return res.status(403).json({ error: 'Personalized workout programs are part of Pro.' });
    if (!subscriber && body.task === 'form_feedback') return res.status(403).json({ error: 'Form Check is part of Pro.' });
    if (!subscriber && body.task === 'coach' && hasImage(body.messages)) return res.status(403).json({ error: 'Photo analysis is part of Pro.' });
    if (body.task === 'coach') body = withPlan(body, Boolean(subscriber));
  }

  const built = buildRequest(body);
  if (built.error) return res.status(400).json({ error: built.error });

  const task = body.task;
  const send = (payload) => fetch(ANTHROPIC_URL, {
    method: 'POST',
    headers: {
      'Content-Type':      'application/json',
      'x-api-key':         apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify(payload),
  });

  const deviceId = /^[A-Za-z0-9-]{8,64}$/.test(body.deviceId || '') ? body.deviceId : null;
  const gate = await openGate({ task, messages: built.payload.messages, address: clientIp(req), deviceId, subscriber });
  if (!gate.ok) return res.status(gate.status).json({ error: gate.message });

  let spent = 0;
  try {
    if (task === 'coach') {
      const verdict = await screen(built.payload.messages, send);
      spent += verdict.cost;
      if (!verdict.allowed) {
        await gate.settle(spent);
        console.log('[AILARA] coach question screened out');
        return res.status(200).json({ content: [{ type: 'text', text: REFUSAL }], stop_reason: 'end_turn', blocked: true });
      }
    }

    const response = await send(built.payload);
    const data = await response.json();

    if (data.usage) {
      const { input_tokens: i=0, output_tokens: o=0,
              cache_read_input_tokens: cr=0,
              cache_creation_input_tokens: cw=0 } = data.usage;
      const cost = estimateCost(built.payload.model, data.usage);
      spent += cost ?? RESERVE_USD[task] ?? 0;
      console.log(`[AILARA] ${task} ${built.payload.model} | in:${i} out:${o} cache-write:${cw} cache-read:${cr} | ${cost === null ? 'no price listed' : '~$' + cost.toFixed(5)}`);
    }

    if (!response.ok) {
      // The details stay in the log: they can describe the account behind the API key.
      console.error(`[AILARA] Anthropic ${response.status}:`, JSON.stringify(data).slice(0,200));
      await gate.release(spent);
      return res.status(response.status).json({ error: "The AI couldn't answer just now. Please try again in a moment." });
    }

    await gate.settle(spent);
    await gate.allowFollowUp((data.content || []).filter((b) => b.type === 'tool_use').map((b) => b.id));
    return res.status(response.status).json(data);

  } catch (err) {
    console.error('[AILARA proxy error]', err.message);
    await gate.release(spent);
    return res.status(500).json({ error: 'Proxy error' });
  }
}
