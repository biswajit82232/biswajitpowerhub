import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';
import { catalogModelPhotoPath, isCatalogModelUploadUrl } from '../src/lib/catalogModelPhotos.js';
import {
  bounded, DESK_CATALOG_OPS, DESK_CHANNELS, DESK_FILE_LIMIT, DeskError, enquiryDates,
  prepareCatalogueChange, requireUuid, whole,
} from '../src/lib/powerHubDesk.js';

const postFields = 'id,title,body,channel,archived,revision,updated_at';
const reportTables = { leads: 'leads', callbacks: 'callbacks', testRides: 'test_rides', services: 'service_bookings', messages: 'contact_messages' };
const missing = new Set(['42P01', '42883', 'PGRST202', 'PGRST205']);
function pick(result) {
  if (!result.error) return result.data;
  const c = result.error.code;
  if (String(c) === '40001') throw new DeskError(409, 'The draft changed. Refresh and review before trying again.');
  if (missing.has(c)) throw new DeskError(503, 'Admin Desk needs its one-time database setup.');
  if (String(c) === '42501') throw new DeskError(403, 'This account cannot access the Admin Desk.');
  if (String(c) === '23505') throw new DeskError(409, 'This change already exists. Refresh to see the saved result.');
  if (['22023', '23502', '23514'].includes(c)) throw new DeskError(400, 'The draft data did not pass validation.');
  throw new DeskError(502, 'The database could not confirm this request. Refresh before trying again.');
}

function readBody(req) {
  const raw = req.body;
  const len = Number(req.headers['content-length']);
  if (len > 3_000_000 || (typeof raw === 'string' && raw.length > 3_000_000)) {
    throw new DeskError(413, 'This request is too large.');
  }
  let b;
  try { b = typeof raw === 'string' ? JSON.parse(raw) : raw; }
  catch { throw new DeskError(400, 'Send valid JSON.'); }
  if (!b || Array.isArray(b) || typeof b !== 'object') throw new DeskError(400, 'Send a JSON object.');
  return b;
}

const PAGE_SIZE = 20;
async function pagePosts(client, offset, archived) {
  whole(offset, 0);
  if (offset > Number.MAX_SAFE_INTEGER - PAGE_SIZE || typeof archived !== 'boolean') {
    throw new DeskError(400, 'Choose a valid post page.');
  }
  const result = await client.from('power_hub_post_drafts').select(postFields)
    .eq('archived', archived).order('updated_at', { ascending: false }).order('id', { ascending: false })
    .range(offset, offset + PAGE_SIZE);
  const rows = pick(result);
  if (!Array.isArray(rows)) throw new DeskError(502, 'The post drafts could not be loaded.');
  return { posts: rows.slice(0, PAGE_SIZE), postPage: { archived, offset, pageSize: PAGE_SIZE, hasMore: rows.length > PAGE_SIZE } };
}

async function loadDesk(client) {
  const [d, posts, changes] = await Promise.all([
    client.from('catalog_admin_drafts').select('revision,payload,updated_at').eq('id', 1).single(),
    pagePosts(client, 0, false),
    client.from('power_hub_desk_history').select('id,changed_at,operation,target,catalog_revision').order('id', { ascending: false }).limit(25),
  ]);
  const draft = pick(d);
  const recent = pick(changes);
  const undo = pick(await client.from('power_hub_desk_history').select('id')
    .eq('catalog_revision', draft.revision).maybeSingle());
  return { draft, ...posts, changes: recent, canUndoCatalog: Boolean(undo) };
}

async function report(client, days) {
  const { since, until } = enquiryDates(days);
  const counts = await Promise.all(Object.entries(reportTables).map(async ([key, table]) => {
    const result = await client.from(table).select('id', { count: 'exact', head: true }).gte('created_at', since).lt('created_at', until);
    pick(result);
    if (!Number.isSafeInteger(result.count)) throw new DeskError(502, 'One of the enquiry counts could not be verified.');
    return [key, result.count];
  }));
  return { since, until, counts: Object.fromEntries(counts) };
}

async function normalizePhoto(base64) {
  if (typeof base64 !== 'string' || !base64 || base64.length > Math.ceil(DESK_FILE_LIMIT / 3) * 4) {
    throw new DeskError(413, 'Use an image no larger than 2 MB, or compress it first.');
  }
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64) || base64.length % 4 !== 0) throw new DeskError(400, 'Invalid image encoding.');
  const bytes = Buffer.from(base64, 'base64');
  if (!bytes.length || bytes.length > DESK_FILE_LIMIT || bytes.toString('base64') !== base64) throw new DeskError(400, 'Invalid image encoding.');
  let file;
  try {
    const image = sharp(bytes, { limitInputPixels: 20_000_000, failOn: 'error' });
    const meta = await image.metadata();
    if (!['jpeg', 'png', 'webp'].includes(meta.format) || (meta.pages || 1) > 1) throw new Error('Unsupported format');
    file = await image.rotate().resize({ width: 1500, height: 1500, fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
    if (file.length > 450 * 1024) file = await sharp(file).resize({ width: 980, height: 980, fit: 'inside', withoutEnlargement: true }).webp({ quality: 65 }).toBuffer();
  } catch { throw new DeskError(400, 'Choose a valid, still JPEG, PNG, or WebP image.'); }
  if (!file.length || file.length > 450 * 1024) throw new DeskError(413, 'This image could not be reduced enough. Try a smaller photo.');
  return file;
}

async function catalogue(client, b, encodePhoto) {
  const revision = whole(b.revision);
  const draft = pick(await client.from('catalog_admin_drafts').select('revision,payload').eq('id', 1).single());
  if (draft.revision !== revision) throw new DeskError(409, 'The inventory changed. Refresh to get the current draft.');
  let change = prepareCatalogueChange(draft.payload, b);
  // Preflight the audit migration before any upload. A failed upload does not hide a catalog error.
  pick(await client.from('power_hub_desk_history').select('id').limit(1));
  if (change.uploadModel) {
    const model = change.uploadModel;
    const path = catalogModelPhotoPath(model, randomUUID());
    const bucket = client.storage.from('scooter-images');
    const url = bucket.getPublicUrl(path)?.data?.publicUrl;
    if (!isCatalogModelUploadUrl(url, model)) throw new DeskError(502, 'Photo storage did not return a valid destination.');
    const file = await encodePhoto(b.base64);
    change = prepareCatalogueChange(draft.payload, b, url);
    pick(await bucket.upload(path, file, { contentType: 'image/webp', upsert: false }));
    try {
      return { revision: pick(await client.rpc('power_hub_desk_catalog_change', {
        p_revision: revision, p_operation: b.operation, p_target: change.target, p_payload: change.payload,
      })) };
    } catch (error) {
      // If the outcome is uncertain, do not delete an image a committed draft might reference.
      if ([400, 403, 409, 503].includes(error.status)) await Promise.resolve(bucket.remove([path])).catch(() => {});
      throw error;
    }
  }
  return { revision: pick(await client.rpc('power_hub_desk_catalog_change', {
    p_revision: revision, p_operation: b.operation, p_target: change.target, p_payload: change.payload,
  })) };
}

async function editPost(client, b) {
  const table = client.from('power_hub_post_drafts');
  const id = requireUuid(b.id);
  if (b.operation === 'post.get') return { post: pick(await table.select(postFields).eq('id', id).maybeSingle()) };
  if (b.operation === 'post.archive' || b.operation === 'post.restore') {
    const result = await table.update({ archived: b.operation === 'post.archive' }).eq('id', id).eq('revision', whole(b.revision)).select(postFields).maybeSingle();
    const row = pick(result);
    if (!row) throw new DeskError(409, 'This draft changed. Refresh and review before saving.');
    return { post: row };
  }
  if (!DESK_CHANNELS.includes(b.channel)) throw new DeskError(400, 'Choose a supported post channel.');
  const values = { title: bounded(b.title, 120), body: bounded(b.body, 1600), channel: b.channel };
  if (b.operation === 'post.create') {
    const result = await table.insert({ id, ...values }).select(postFields).single();
    if (result.error?.code !== '23505') return { post: pick(result) };
    const existing = pick(await client.from('power_hub_post_drafts').select(postFields).eq('id', id).maybeSingle());
    if (existing && Object.entries(values).every(([key, value]) => existing[key] === value)) {
      return { post: existing };
    }
    throw new DeskError(409, 'This request ID already saved a different post. Refresh before creating another.');
  }
  const result = await table.update(values).eq('id', id).eq('revision', whole(b.revision)).eq('archived', false).select(postFields).maybeSingle();
  const row = pick(result);
  if (!row) throw new DeskError(409, 'This post is archived or changed. Refresh before saving.');
  return { post: row };
}

export function createPowerHubDeskHandler({
  makeClient = createClient,
  env = process.env,
  encodePhoto = normalizePhoto,
} = {}) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json({ error: 'Method not allowed.' });
    }
    try {
      const token = typeof req.headers.authorization === 'string'
        ? req.headers.authorization.match(/^Bearer ([A-Za-z0-9._-]{16,8192})$/)?.[1] : null;
      if (!token) throw new DeskError(401, 'Sign into Power Hub Admin first.');
      const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
      const key = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
      if (!url || !key) throw new DeskError(503, 'The Admin Desk connection is not configured.');
      const client = makeClient(url, key, {
        global: { headers: { Authorization: `Bearer ${token}` } },
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      });
      const identity = await client.auth.getUser(token);
      if (identity.error || !identity.data?.user?.id) throw new DeskError(401, 'Your admin session expired. Sign in again.');
      const access = await client.rpc('is_admin');
      if (access.error || access.data !== true) throw new DeskError(403, 'This account cannot access the Admin Desk.');
      if (req.method === 'GET') return res.status(200).json(await loadDesk(client));
      if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) throw new DeskError(415, 'Send application/json.');
      const b = readBody(req);
      if (b.operation === 'report.enquiries') return res.status(200).json(await report(client, b.days));
      if (b.operation === 'post.list') return res.status(200).json(await pagePosts(client, b.offset, b.archived));
      if (DESK_CATALOG_OPS.includes(b.operation)) return res.status(200).json(await catalogue(client, b, encodePhoto));
      if (['post.get', 'post.create', 'post.edit', 'post.archive', 'post.restore'].includes(b.operation)) return res.status(200).json(await editPost(client, b));
      throw new DeskError(400, 'This action is not available. Publish, live prices, and permanent deletion are not exposed.');
    } catch (error) {
      const expected = error instanceof DeskError;
      return res.status(expected ? error.status : 502).json({ error: expected
        ? error.message : 'The Admin Desk could not confirm this request. Refresh before trying again.' });
    }
  };
}

export default createPowerHubDeskHandler();
