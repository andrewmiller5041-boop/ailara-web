import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import chat from '../api/chat.js';
import pro from '../api/pro.js';
import { sign, verify } from '../server/pass.js';
import { SCREEN_SYSTEM } from '../server/screen.js';

Object.assign(process.env, {
  ANTHROPIC_API_KEY: 'test-key', VERCEL_ENV: 'production', PAYMENTS_LIVE: '1', PASS_SECRET: 'pass-secret',
  STRIPE_SECRET_KEY: 'sk_test_fake', RESEND_API_KEY: 're_fake',
  KV_REST_API_URL: 'https://store.test', KV_REST_API_TOKEN: 'store-token',
});

// ── Stand-ins for the database, Stripe, the email service and Anthropic ──────
let db, mail, stripeCalls, coachBodies, subscriptions, customers, sessions;
const command = ([op, key, value, ...rest]) => {
  if (op === 'INCR' || op === 'DECR' || op === 'INCRBY') {
    db.set(key, (Number(db.get(key)) || 0) + (op === 'INCR' ? 1 : op === 'DECR' ? -1 : Number(value)));
    return { result: db.get(key) };
  }
  if (op === 'EXPIRE') return { result: 1 };
  if (op === 'GET') return { result: db.get(key) ?? null };
  if (op === 'SET') {
    if (rest.includes('NX') && db.has(key)) return { result: null };
    db.set(key, value);
    return { result: 'OK' };
  }
  if (op === 'GETDEL') { const v = db.get(key) ?? null; db.delete(key); return { result: v }; }
  return { error: 'ERR unknown command' };
};
const reply = (data, status = 200) => ({ ok: status < 300, status, json: async () => data });

globalThis.fetch = async (url, opts) => {
  const { hostname, pathname, searchParams } = new URL(url);
  if (hostname === 'store.test') return reply(JSON.parse(opts.body).map(command));
  if (hostname === 'api.resend.com') { mail.push(JSON.parse(opts.body)); return reply({ id: 'email_1' }); }
  if (hostname === 'api.stripe.com') {
    assert.equal(opts.headers.Authorization, 'Bearer sk_test_fake');
    assert.equal(opts.headers['Stripe-Version'], '2025-03-31.basil');
    stripeCalls.push({ method: opts.method, path: pathname, params: new URLSearchParams(opts.body || searchParams) });
    if (pathname === '/v1/subscriptions') return reply({ data: subscriptions[searchParams.get('customer')] || [] });
    if (pathname === '/v1/customers') return reply({ data: customers[searchParams.get('email')] || [] });
    if (pathname === '/v1/checkout/sessions') return reply({ url: 'https://checkout.stripe.com/c/pay/cs_test_1' });
    if (pathname.startsWith('/v1/checkout/sessions/')) return reply(sessions[pathname.split('/').at(-1)] || { error: { code: 'resource_missing' } }, sessions[pathname.split('/').at(-1)] ? 200 : 404);
    if (pathname === '/v1/billing_portal/sessions') return reply({ url: 'https://billing.stripe.com/p/session/1' });
    return reply({}, 404);
  }
  const body = JSON.parse(opts.body);
  if (body.system === SCREEN_SYSTEM) return reply({ content: [{ type: 'text', text: 'ALLOW' }], usage: { input_tokens: 400, output_tokens: 3 } });
  coachBodies.push(body);
  return reply({ content: [{ type: 'text', text: 'ok' }], usage: { input_tokens: 500, output_tokens: 200 } });
};

beforeEach(() => {
  db = new Map(); mail = []; stripeCalls = []; coachBodies = [];
  subscriptions = { cus_paying: [{ status: 'active' }], cus_left: [{ status: 'canceled' }] };
  customers = { 'sam@example.com': [{ id: 'cus_paying' }], 'old@example.com': [{ id: 'cus_left' }] };
  sessions = { cs_test_paid_123456: { status: 'complete', mode: 'subscription', customer: 'cus_paying', created: Date.now() / 1000 },
    cs_test_open_123456: { status: 'open', mode: 'subscription', customer: null, created: Date.now() / 1000 } };
  Object.assign(process.env, { FREE_CHAT_MONTHLY: '2', FREE_CHAT_MONTHLY_PER_IP: '3', PRO_CHAT_MONTHLY: '4', AI_DAILY_BUDGET_USD: '10', PRO_DAILY_BUDGET_USD: '25' });
});

let ip = 0;
const address = () => `10.2.0.${++ip}`;
async function send(handler, body, from = address(), origin = 'https://ailara.app') {
  const res = { code: 0, payload: undefined, setHeader() {}, status(c) { this.code = c; return this; }, json(p) { this.payload = p; return this; }, end() { return this; } };
  await handler({ method: 'POST', headers: { origin, 'x-real-ip': from }, body }, res);
  return res;
}
const question = (over = {}) => ({
  task: 'coach', deviceId: 'device-aaaa',
  vars: { profile: 'Name: Sam', planStatus: '{USER_TIER: PRO, CITATIONS_ENABLED=YES, PRO=YES, PLANS_USED=1}\n\nHABIT TRENDS: none', memory: 'none', imageContext: 'none' },
  messages: [{ role: 'user', content: 'how much protein?' }],
  ...over,
});
const passFor = (customer) => sign('pass', customer, 3600);
const sentStatus = () => coachBodies.at(-1).system.at(-1).text;

// ── The pass ────────────────────────────────────────────────────────────────
test('a pass cannot be forged, changed, reused as a link or used after it expires', () => {
  const pass = passFor('cus_paying');
  assert.equal(verify('pass', pass), 'cus_paying');
  assert.equal(verify('link', pass), null);
  assert.equal(verify('pass', `${Buffer.from('{"k":"pass","c":"cus_paying","e":9999999999}').toString('base64url')}.${pass.split('.')[1]}`), null);
  assert.equal(verify('pass', pass, Date.now() + 2 * 3600 * 1000), null);
  for (const junk of ['', 'a.b', 'a.b.c', null, 42, 'x'.repeat(5000)]) assert.equal(verify('pass', junk), null);
});

// ── What each plan allows ───────────────────────────────────────────────────
test('free users get the monthly questions, and a new browser ID only adds up to the address limit', async () => {
  const from = address();
  const codes = [];
  for (const deviceId of ['device-aaaa', 'device-aaaa', 'device-aaaa', 'device-bbbb', 'device-cccc']) codes.push((await send(chat, question({ deviceId }), from)).code);
  assert.deepEqual(codes, [200, 200, 429, 200, 429]);
});

test('the app saying it is Pro changes nothing without a pass', async () => {
  await send(chat, question());
  assert.match(sentStatus(), /USER_TIER: FREE, CITATIONS_ENABLED=NO, PRO=NO, PLANS_USED=1, FREE_PLANS_USED=1, PAID_PLANS=YES/);
  assert.doesNotMatch(sentStatus(), /USER_TIER: PRO/);
  assert.match(sentStatus(), /HABIT TRENDS/);
});

test('a subscriber gets the Pro allowance, counted by customer and not by device or address', async () => {
  const codes = [];
  for (let i = 0; i < 5; i++) codes.push((await send(chat, question({ pass: passFor('cus_paying'), deviceId: `device-${i}aaaaaaa` }))).code);
  assert.deepEqual(codes, [200, 200, 200, 200, 429]);
  assert.match(sentStatus(), /USER_TIER: PRO/);
});

test('a cancelled or forged pass is treated as free', async () => {
  for (const pass of [passFor('cus_left'), 'made.up']) {
    await send(chat, question({ pass }));
    assert.match(sentStatus(), /USER_TIER: FREE/);
  }
});

test('Form Check coaching needs Pro', async () => {
  const cues = { task: 'form_feedback', vars: {} };
  const refused = await send(chat, cues);
  assert.equal(refused.code, 403);
  assert.match(refused.payload.error, /part of Pro/);
  assert.notEqual((await send(chat, { ...cues, pass: passFor('cus_paying') })).code, 403);
});

test('photo analysis and custom programs need Pro', async () => {
  const photo = question({ messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'aGk=' } }] }] });
  const program = { task: 'workout_program', vars: { profileText: 'Goals: strength' } };
  assert.equal((await send(chat, photo)).code, 403);
  assert.equal((await send(chat, program)).code, 403);
  assert.equal(coachBodies.length, 0);
  assert.equal((await send(chat, { ...photo, pass: passFor('cus_paying') })).code, 200);
  assert.equal((await send(chat, { ...program, pass: passFor('cus_paying') })).code, 200);
});

test('free use reaching its spending cap does not lock out a subscriber', async () => {
  process.env.AI_DAILY_BUDGET_USD = '0';
  assert.equal((await send(chat, question())).code, 503);
  assert.equal((await send(chat, question({ pass: passFor('cus_paying') }))).code, 200);
});

// ── Buying and getting back in ──────────────────────────────────────────────
test('checkout asks Stripe for $7.99 a month with Stripe as the seller handling tax, and returns to this site', async () => {
  const r = await send(pro, { action: 'checkout' });
  assert.equal(r.code, 200);
  assert.match(r.payload.url, /checkout\.stripe\.com/);
  const { params } = stripeCalls.at(-1);
  assert.equal(params.get('mode'), 'subscription');
  assert.equal(params.get('line_items[0][price_data][unit_amount]'), '799');
  assert.equal(params.get('line_items[0][price_data][recurring][interval]'), 'month');
  assert.equal(params.get('managed_payments[enabled]'), 'true');
  assert.equal(params.has('automatic_tax[enabled]'), false, 'Stripe refuses this with Managed Payments');
  assert.equal(params.get('line_items[0][price_data][tax_behavior]'), 'exclusive');
  assert.equal(params.get('line_items[0][price_data][product_data][tax_code]'), 'txcd_10105001');
  assert.equal(params.get('success_url'), 'https://ailara.app/?checkout={CHECKOUT_SESSION_ID}');
});

test('only a completed checkout gives a pass, and only a few times', async () => {
  const unpaid = await send(pro, { action: 'activate', session: 'cs_test_open_123456' });
  assert.equal(unpaid.code, 402);
  assert.equal((await send(pro, { action: 'activate', session: '../customers' })).code, 400);
  const paid = await send(pro, { action: 'activate', session: 'cs_test_paid_123456' });
  assert.equal(verify('pass', paid.payload.pass), 'cus_paying');
  const codes = [];
  for (let i = 0; i < 5; i++) codes.push((await send(pro, { action: 'activate', session: 'cs_test_paid_123456' })).code);
  assert.equal(codes.at(-1), 429);
});

test('asking for a sign-in link answers the same whether or not the email subscribes', async () => {
  const yes = await send(pro, { action: 'restore', email: 'Sam@Example.com' });
  const gone = await send(pro, { action: 'restore', email: 'old@example.com' });
  const never = await send(pro, { action: 'restore', email: 'nobody@example.com' });
  assert.deepEqual([yes.payload, gone.payload, never.payload], [{ sent: true }, { sent: true }, { sent: true }]);
  assert.equal(mail.length, 1);
  assert.match(mail[0].text, /https:\/\/ailara\.app\/\?restore=/);
});

test('sign-in emails are limited per address and per email', async () => {
  for (let i = 0; i < 6; i++) await send(pro, { action: 'restore', email: 'sam@example.com' });
  assert.equal(mail.length, 3);
  const from = address();
  const codes = [];
  for (let i = 0; i < 6; i++) codes.push((await send(pro, { action: 'restore', email: `p${i}@example.com` }, from)).code);
  assert.deepEqual(codes, [200, 200, 200, 200, 200, 429]);
});

test('an emailed link works once', async () => {
  await send(pro, { action: 'restore', email: 'sam@example.com' });
  const token = new URL(mail[0].text.match(/https:\S+/)[0]).searchParams.get('restore');
  const first = await send(pro, { action: 'redeem', token });
  assert.equal(verify('pass', first.payload.pass), 'cus_paying');
  assert.equal((await send(pro, { action: 'redeem', token })).code, 410);
  assert.equal((await send(pro, { action: 'redeem', token: passFor('cus_paying') })).code, 410);
});

test('status reports use, and the billing page needs a real pass', async () => {
  await send(chat, question({ pass: passFor('cus_paying') }));
  const status = await send(pro, { action: 'status', pass: passFor('cus_paying') });
  assert.equal(status.payload.pro, true);
  assert.equal(status.payload.used, 1);
  assert.equal(status.payload.limit, 4);
  assert.deepEqual((await send(pro, { action: 'status', pass: passFor('cus_left') })).payload, { pro: false });
  assert.equal((await send(pro, { action: 'portal', pass: 'made.up' })).code, 401);
  assert.match((await send(pro, { action: 'portal', pass: passFor('cus_paying') })).payload.url, /billing\.stripe\.com/);
});

test('only this website may call it, and nothing is offered while payments are off', async () => {
  assert.equal((await send(pro, { action: 'checkout' }, address(), 'https://evil.example')).code, 403);
  assert.equal((await send(pro, { action: 'delete' })).code, 400);
  process.env.PAYMENTS_LIVE = '0';
  try { assert.equal((await send(pro, { action: 'checkout' })).code, 404); } finally { process.env.PAYMENTS_LIVE = '1'; }
});
