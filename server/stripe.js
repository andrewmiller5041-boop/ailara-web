// The few Stripe calls the app needs, and whether a customer's subscription is current.
import { store, run, hide } from './limits.js';
import { verify } from './pass.js';

const API = 'https://api.stripe.com/v1';
// Managed Payments needs this version or later. Fixed here so an account setting cannot change the answers.
const VERSION = '2025-03-31.basil';
export const PRICE_CENTS = 799;
// past_due: a renewal card failed and Stripe is still retrying it, so they keep access meanwhile.
const CURRENT = new Set(['active', 'trialing', 'past_due']);
const REMEMBER_SECONDS = 10 * 60;

export async function stripe(method, path, params) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error('STRIPE_SECRET_KEY is not set');
  const form = params ? new URLSearchParams(params).toString() : '';
  const response = await fetch(method === 'GET' && form ? `${API}${path}?${form}` : `${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${key}`, 'Stripe-Version': VERSION, ...(method === 'POST' ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
    body: method === 'POST' ? form : undefined,
    signal: AbortSignal.timeout(10_000),
  });
  const data = await response.json();
  // Stripe's message can quote what was sent, so only its short code is kept.
  if (!response.ok) throw new Error(`Stripe ${response.status} ${data?.error?.code || data?.error?.type || ''}`.trim());
  return data;
}

export async function isSubscribed(customer) {
  const db = store();
  const key = db && `sub:${hide(db, customer)}`;
  if (db) {
    const [known] = await run(db, [['GET', key]]);
    if (known === '1' || known === '0') return known === '1';
  }
  const list = await stripe('GET', '/subscriptions', { customer, status: 'all', limit: '20' });
  const current = list.data.some((s) => CURRENT.has(s.status));
  if (db) await run(db, [['SET', key, current ? '1' : '0', 'EX', REMEMBER_SECONDS]]);
  return current;
}

// The paying customer behind a pass, or null. Throws if Stripe or the store cannot be reached, so that someone who
// has paid is told to try again rather than being quietly treated as free.
export async function subscriberFor(pass) {
  const customer = verify('pass', pass);
  return customer && (await isSubscribed(customer)) ? customer : null;
}
