// Buying Pro and getting it back. There are no accounts: Stripe holds the email and the subscription, and the
// browser holds a signed pass naming the Stripe customer. Card details only ever go to Stripe's own page.
// Sales tax is Stripe's job (Managed Payments), so no tax settings or calculations live here.
import { turnedAway, clientIp } from '../server/http.js';
import { paymentsLive, limits, store, run, hide, usedThisMonth } from '../server/limits.js';
import { sign, verify, PASS_SECONDS, LINK_SECONDS } from '../server/pass.js';
import { stripe, isSubscribed, subscriberFor, PRICE_CENTS } from '../server/stripe.js';

const UNAVAILABLE = 'This is temporarily unavailable. Please try again in a few minutes.';
const LINKS_PER_ADDRESS_HOUR = 5;
const LINKS_PER_EMAIL_DAY = 3;
const EMAIL = /^[^@\s<>,;"]+@[^@\s<>,;"]+\.[^@\s<>,;"]+$/;
const SESSION = /^cs_[A-Za-z0-9_]{10,250}$/;
// Stripe's "Artificial Intelligence as a Service, cloud based, personal use". It decides where the sale is taxed,
// and Managed Payments only accepts eligible codes.
const TAX_CODE = 'txcd_10105001';

const newPass = (customer) => sign('pass', customer, PASS_SECONDS);

async function sendLink(email, link) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.LOGIN_EMAIL_FROM || 'AILARA <login@ailara.app>',
      to: [email],
      subject: 'Your AILARA Pro sign-in link',
      text: `Open this link on the device where you want AILARA Pro:\n\n${link}\n\nIt works once, for 30 minutes. If you did not ask for it, you can ignore this email.`,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`email service ${response.status}`);
}

// The first customer with this address who is paying. Stripe matches email exactly, so try it as typed and lowercase.
async function payingCustomer(email) {
  for (const address of new Set([email, email.toLowerCase()])) {
    const found = await stripe('GET', '/customers', { email: address, limit: '10' });
    for (const customer of found.data) if (await isSubscribed(customer.id)) return customer.id;
  }
  return null;
}

const ACTIONS = {
  async checkout(body, { origin }) {
    if (!process.env.PASS_SECRET) return { status: 503, data: { error: UNAVAILABLE } };
    const session = await stripe('POST', '/checkout/sessions', {
      mode: 'subscription',
      'line_items[0][quantity]': '1',
      'line_items[0][price_data][currency]': 'usd',
      'line_items[0][price_data][unit_amount]': String(PRICE_CENTS),
      'line_items[0][price_data][recurring][interval]': 'month',
      'line_items[0][price_data][product_data][name]': 'AILARA Pro',
      'line_items[0][price_data][product_data][tax_code]': TAX_CODE,
      'line_items[0][price_data][tax_behavior]': 'exclusive', // tax is added on top of the price
      // Managed Payments: Stripe (as Link) is the seller, so it works out, collects and files the sales tax, on the
      // first payment and every renewal. It has to be switched on in the Stripe dashboard or checkout fails.
      'managed_payments[enabled]': 'true',
      success_url: `${origin}/?checkout={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/`,
    });
    return { data: { url: session.url } };
  },

  // Back from Stripe's checkout page.
  async activate(body) {
    if (!SESSION.test(body.session || '')) return { status: 400, data: { error: 'Invalid request' } };
    const db = store();
    if (db) {
      const key = `activate:${hide(db, body.session)}`;
      const [tries] = await run(db, [['INCR', key], ['EXPIRE', key, 2 * 24 * 60 * 60]]);
      if (tries > 5) return { status: 429, data: { error: 'That checkout has already been used. Use "Email me a sign-in link".' } };
    }
    const session = await stripe('GET', `/checkout/sessions/${body.session}`);
    const fresh = Date.now() / 1000 - session.created < 24 * 60 * 60;
    if (session.status !== 'complete' || session.mode !== 'subscription' || !session.customer || !fresh) {
      return { status: 402, data: { error: 'That payment did not complete.' } };
    }
    return { data: { pro: true, pass: newPass(session.customer) } };
  },

  // Always answers the same, so nobody can use it to find out who subscribes.
  async restore(body, { origin, address }) {
    const email = String(body.email || '').trim();
    if (email.length > 254 || !EMAIL.test(email)) return { status: 400, data: { error: 'Enter the email you paid with.' } };
    const db = store();
    if (!db || !process.env.RESEND_API_KEY || !process.env.PASS_SECRET) return { status: 503, data: { error: UNAVAILABLE } };
    const now = new Date().toISOString();
    const byAddress = `link:address:${now.slice(0, 13)}:${hide(db, address)}`;
    const byEmail = `link:email:${now.slice(0, 10)}:${hide(db, email.toLowerCase())}`;
    const [fromHere, , toThem] = await run(db, [['INCR', byAddress], ['EXPIRE', byAddress, 3600], ['INCR', byEmail], ['EXPIRE', byEmail, 24 * 60 * 60]]);
    if (fromHere > LINKS_PER_ADDRESS_HOUR) return { status: 429, data: { error: 'Too many tries. Please wait an hour.' } };
    if (toThem <= LINKS_PER_EMAIL_DAY) {
      const customer = await payingCustomer(email);
      if (customer) await sendLink(email, `${origin}/?restore=${sign('link', customer, LINK_SECONDS)}`);
    }
    return { data: { sent: true } };
  },

  // The emailed link was opened.
  async redeem(body) {
    const customer = verify('link', body.token);
    const expired = { status: 410, data: { error: 'That link has expired or was already used. Ask for a new one.' } };
    if (!customer) return expired;
    const db = store();
    if (db) {
      const [first] = await run(db, [['SET', `used:${hide(db, body.token)}`, '1', 'NX', 'EX', LINK_SECONDS]]);
      if (first !== 'OK') return expired;
    }
    if (!(await isSubscribed(customer))) return { status: 402, data: { error: 'That subscription has ended.' } };
    return { data: { pro: true, pass: newPass(customer) } };
  },

  async status(body) {
    const customer = await subscriberFor(body.pass);
    if (!customer) return { data: { pro: false } };
    return { data: { pro: true, pass: newPass(customer), used: await usedThisMonth(customer), limit: limits().proChatPerMonth } };
  },

  // Stripe's own page to change the card, see receipts or cancel.
  async portal(body, { origin }) {
    const customer = verify('pass', body.pass);
    if (!customer) return { status: 401, data: { error: 'Please sign in again with "Email me a sign-in link".' } };
    const session = await stripe('POST', '/billing_portal/sessions', { customer, return_url: `${origin}/` });
    return { data: { url: session.url } };
  },
};

export default async function handler(req, res) {
  if (turnedAway(req, res)) return;
  if (!paymentsLive()) return res.status(404).json({ error: 'Not available' });

  const body = req.body || {};
  if (typeof body.action !== 'string' || !Object.hasOwn(ACTIONS, body.action)) return res.status(400).json({ error: 'Invalid request' });

  try {
    const { status = 200, data } = await ACTIONS[body.action](body, { origin: req.headers.origin, address: clientIp(req) });
    return res.status(status).json(data);
  } catch (err) {
    console.error(`[AILARA] pro ${body.action} failed:`, err.message);
    return res.status(503).json({ error: UNAVAILABLE });
  }
}
