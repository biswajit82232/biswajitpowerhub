/**
 * Browser ErrorBoundary / unhandledrejection ingest.
 * Writes to Vercel logs only — no PII store.
 */
const recent = new Map();
const WINDOW_MS = 60_000;
const MAX_PER_IP = 20;
const MAX_IPS = 1024;
const MAX_REPORTS_PER_WINDOW = 100;
let globalWindow = 0;
let globalCount = 0;

function clientIp(req) {
  const headers = req?.headers || {};
  const vercel = String(headers['x-vercel-forwarded-for'] || '').split(',')[0].trim();
  if (vercel) return vercel;
  const real = String(headers['x-real-ip'] || '').trim();
  if (real) return real;
  const hops = String(headers['x-forwarded-for'] || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (hops.length) return hops[hops.length - 1];
  return req.socket?.remoteAddress || 'unknown';
}

function allow(ip) {
  const now = Date.now();
  if (now - globalWindow >= WINDOW_MS) {
    globalWindow = now;
    globalCount = 0;
    for (const [key, bucket] of recent) {
      if (now >= bucket.until) recent.delete(key);
    }
  }
  if (globalCount >= MAX_REPORTS_PER_WINDOW) return false;
  const existing = recent.get(ip);
  const bucket = existing && now < existing.until ? existing : { until: now + WINDOW_MS, count: 0 };
  if (bucket.count >= MAX_PER_IP) return false;
  if (!existing && recent.size >= MAX_IPS) return false;
  bucket.count += 1;
  globalCount += 1;
  recent.set(ip, bucket);
  return true;
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const ip = clientIp(req);
  if (!allow(ip)) return res.status(429).json({ error: 'rate limited' });

  if (typeof req.body === 'string' && Buffer.byteLength(req.body) > 4096) {
    return res.status(413).json({ error: 'Report too large' });
  }

  let body = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  } catch {
    return res.status(400).json({ error: 'Invalid JSON' });
  }

  const source = body?.source;
  if (source !== 'error-boundary' && source !== 'unhandledrejection') return res.status(204).end();
  const area = body?.area === 'admin' ? 'admin' : body?.area === 'storefront' ? 'storefront' : 'unknown';
  const payload = { source, area };

  console.error('[client-error]', JSON.stringify(payload));
  return res.status(204).end();
}
