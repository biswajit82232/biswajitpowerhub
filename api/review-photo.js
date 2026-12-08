/**
 * Rate-limited public review photo upload.
 * Replaces direct anon Storage inserts (closed in harden_review_photos_auth_and_rates.sql).
 *
 * Env (Vercel):
 *   SUPABASE_URL / VITE_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 */
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';

const FILE_LIMIT = 2 * 1024 * 1024;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_IP = 4;
const MAX_GLOBAL = 24;
const recentByIp = new Map();
let globalHits = [];

function readEnv(map, name, ...aliases) {
  for (const key of [name, ...aliases]) {
    const v = map?.[key];
    if (v && String(v).trim()) return String(v).trim();
  }
  return '';
}

function clientIp(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return forwarded || req.socket?.remoteAddress || 'unknown';
}

function prune(now) {
  globalHits = globalHits.filter((t) => now - t < WINDOW_MS);
  for (const [ip, hits] of recentByIp) {
    const next = hits.filter((t) => now - t < WINDOW_MS);
    if (next.length) recentByIp.set(ip, next);
    else recentByIp.delete(ip);
  }
}

function allow(ip) {
  const now = Date.now();
  prune(now);
  if (globalHits.length >= MAX_GLOBAL) return false;
  const hits = recentByIp.get(ip) || [];
  if (hits.length >= MAX_PER_IP) return false;
  hits.push(now);
  recentByIp.set(ip, hits);
  globalHits.push(now);
  return true;
}

export class ReviewPhotoError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function normalizeReviewPhoto(base64, encode = sharp) {
  if (typeof base64 !== 'string' || !base64 || base64.length > Math.ceil(FILE_LIMIT / 3) * 4) {
    throw new ReviewPhotoError(413, 'Use an image no larger than 2 MB, or compress it first.');
  }
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64) || base64.length % 4 !== 0) {
    throw new ReviewPhotoError(400, 'Invalid image encoding.');
  }
  const bytes = Buffer.from(base64, 'base64');
  if (!bytes.length || bytes.length > FILE_LIMIT || bytes.toString('base64') !== base64) {
    throw new ReviewPhotoError(400, 'Invalid image encoding.');
  }

  let file;
  try {
    const image = encode(bytes, { limitInputPixels: 20_000_000, failOn: 'error' });
    const meta = await image.metadata();
    if (!['jpeg', 'png', 'webp', 'gif'].includes(meta.format) || (meta.pages || 1) > 1) {
      throw new Error('Unsupported format');
    }
    file = await image
      .rotate()
      .resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 78 })
      .toBuffer();
    if (file.length > 400 * 1024) {
      file = await encode(file)
        .resize({ width: 900, height: 900, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 65 })
        .toBuffer();
    }
  } catch {
    throw new ReviewPhotoError(400, 'Choose a valid, still JPEG, PNG, WebP, or GIF image.');
  }
  if (!file.length || file.length > 400 * 1024) {
    throw new ReviewPhotoError(413, 'This image could not be reduced enough. Try a smaller photo.');
  }
  return file;
}

function readBody(req) {
  const raw = req.body;
  const len = Number(req.headers['content-length']);
  if (len > 3_000_000 || (typeof raw === 'string' && raw.length > 3_000_000)) {
    throw new ReviewPhotoError(413, 'This request is too large.');
  }
  let body;
  try {
    body = typeof raw === 'string' ? JSON.parse(raw || '{}') : (raw || {});
  } catch {
    throw new ReviewPhotoError(400, 'Send valid JSON.');
  }
  if (!body || Array.isArray(body) || typeof body !== 'object') {
    throw new ReviewPhotoError(400, 'Send a JSON object.');
  }
  return body;
}

async function uploadWithServiceRole(supabaseUrl, serviceKey, path, file) {
  const res = await fetch(`${supabaseUrl}/storage/v1/object/review-photos/${path}`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'image/webp',
      'x-upsert': 'false',
    },
    body: file,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new ReviewPhotoError(502, `Photo storage failed (${res.status}): ${text.slice(0, 160)}`);
  }
  return `${supabaseUrl}/storage/v1/object/public/review-photos/${path}`;
}

export function createReviewPhotoHandler({
  env: envMap = process.env,
  encodePhoto = normalizeReviewPhoto,
  uploadObject = uploadWithServiceRole,
  ipLimiter = allow,
} = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return res.status(405).json({ error: 'Method not allowed.' });
    }

    try {
      if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) {
        throw new ReviewPhotoError(415, 'Send application/json.');
      }
      if (!ipLimiter(clientIp(req))) {
        throw new ReviewPhotoError(429, 'Too many photo uploads. Try again in a few minutes.');
      }

      const supabaseUrl = readEnv(envMap, 'SUPABASE_URL', 'VITE_SUPABASE_URL');
      const serviceKey = readEnv(envMap, 'SUPABASE_SERVICE_ROLE_KEY');
      if (!supabaseUrl || !serviceKey) {
        throw new ReviewPhotoError(503, 'Photo upload is not configured on the server.');
      }

      const body = readBody(req);
      const file = await encodePhoto(body.base64);
      const path = `reviews/${Date.now().toString(36)}-${randomUUID().slice(0, 8)}.webp`;
      const url = await uploadObject(String(supabaseUrl).replace(/\/$/, ''), serviceKey, path, file);
      return res.status(200).json({ url });
    } catch (error) {
      const expected = error instanceof ReviewPhotoError;
      return res.status(expected ? error.status : 502).json({
        error: expected
          ? error.message
          : 'Photo upload could not be completed. Try again with a smaller image.',
      });
    }
  };
}

export default createReviewPhotoHandler();
