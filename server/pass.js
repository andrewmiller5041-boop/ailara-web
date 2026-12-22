// Signed tokens that say which Stripe customer someone is, without accounts or passwords. A "pass" stays in the
// browser; a "link" goes out by email and works once. Neither grants anything by itself: the subscription is checked.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const PASS_SECONDS = 35 * 24 * 60 * 60; // renewed every time the app checks in
export const LINK_SECONDS = 30 * 60;

const mac = (body) => createHmac('sha256', process.env.PASS_SECRET).update(body).digest('base64url');

export function sign(kind, customer, seconds, now = Date.now()) {
  if (!process.env.PASS_SECRET) throw new Error('PASS_SECRET is not set');
  const body = Buffer.from(JSON.stringify({ k: kind, c: customer, e: Math.floor(now / 1000) + seconds, n: randomBytes(6).toString('hex') })).toString('base64url');
  return `${body}.${mac(body)}`;
}

// The customer ID, or null for anything forged, expired or of the wrong kind.
export function verify(kind, token, now = Date.now()) {
  if (!process.env.PASS_SECRET || typeof token !== 'string' || token.length > 600) return null;
  const [body, signature, extra] = token.split('.');
  if (!body || !signature || extra !== undefined) return null;
  const given = Buffer.from(signature);
  const wanted = Buffer.from(mac(body));
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString());
    return data.k === kind && typeof data.c === 'string' && data.e * 1000 > now ? data.c : null;
  } catch {
    return null;
  }
}
