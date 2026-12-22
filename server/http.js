// Checks every API request goes through before anything else: our own web app, POST only, not too fast.
const PROD_ORIGINS = [
  'https://ailara.app',
  'https://www.ailara.app',
  'https://ailara-web.vercel.app',
];
const DEV_ORIGINS = ['http://localhost:3000', 'http://localhost:5173'];

const RATE_PER_MIN   = 30;
const RATE_PER_HOUR  = 300;

export function allowedOrigins() {
  const list = new Set(PROD_ORIGINS);
  if (process.env.VERCEL_ENV !== 'production') DEV_ORIGINS.forEach(o => list.add(o));
  // This deployment's own URLs (previews, and the production deployment URL)
  [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]
    .filter(Boolean).forEach(h => list.add(`https://${h}`));
  return list;
}

// Best-effort in-memory limiter (per warm instance; not shared across instances).
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 3_600_000);
  const lastMin = recent.filter(t => now - t < 60_000).length;
  if (lastMin >= RATE_PER_MIN || recent.length >= RATE_PER_HOUR) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some(t => now - t < 3_600_000)) hits.delete(k);
  }
  return false;
}

export function clientIp(req) {
  const h = req.headers;
  return (h['x-real-ip'] || (h['x-forwarded-for'] || '').split(',')[0] || 'unknown').trim();
}

// Answers the request itself and returns true when it should go no further.
export function turnedAway(req, res) {
  const origin = req.headers.origin || '';
  const allowed = allowedOrigins().has(origin);

  res.setHeader('Vary', 'Origin');
  if (allowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }

  if (req.method === 'OPTIONS') { res.status(allowed ? 204 : 403).end(); return true; }
  if (req.method !== 'POST')    { res.status(405).json({ error: 'Method not allowed' }); return true; }

  // Enforced server-side (CORS alone only restrains browsers). Browsers always
  // send Origin on POST; a missing or foreign Origin is not our web app.
  if (!allowed) { res.status(403).json({ error: 'Forbidden' }); return true; }

  if (rateLimited(clientIp(req))) {
    res.setHeader('Retry-After', '60');
    res.status(429).json({ error: 'Too many requests. Please slow down.' });
    return true;
  }
  return false;
}
