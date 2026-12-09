import { isValidPhone, normalizeIndianMobile } from '../src/features/leads/validation.js';
import { SHOWROOM_PIN } from '../src/config/businessFacts.js';

const directions = 'https://maps.app.goo.gl/2SPHtdi1dhLUHHtb7';
const contact = '/contact';

function publicMobile(value) {
  if (typeof value !== 'string' || value.length > 32 || !/^\+?[\d ()-]+$/.test(value.trim())) return null;
  const digits = normalizeIndianMobile(value);
  return isValidPhone(digits) ? digits : null;
}

function publicWhatsApp(value) {
  if (typeof value !== 'string' || value.length > 32 || !/^\+?[\d ()-]+$/.test(value.trim())) return null;
  const mobile = publicMobile(value);
  if (mobile) return `91${mobile}`;
  const digits = value.replace(/\D/g, '');
  // A full E.164 destination can use a different country code; never derive
  // WhatsApp from the selected primary call number.
  return !digits.startsWith('91') && /^[1-9]\d{10,14}$/.test(digits) ? digits : null;
}

function formatMobile(digits) {
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

function renderDirectory({ phones = [], whatsapp = null } = {}) {
  // Only locally validated digits are interpolated into phone hrefs or display labels.
  const calls = phones.length
    ? `<h2>Call the showroom</h2><ul>${phones.map((p) => `<li><a href="tel:+91${p}">${formatMobile(p)}</a></li>`).join('')}</ul>`
    : '<p>Showroom phone numbers are temporarily unavailable here.</p>';
  const chat = whatsapp ? `<p><a href="https://wa.me/${whatsapp}">Chat on WhatsApp</a></p>` : '';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,follow"><title>Showroom contact | Biswajit Power Hub</title><style>
body{margin:0;background:#f6fbfe;color:#17191b;font:1rem/1.5 system-ui,sans-serif}main{max-width:40rem;margin:2rem auto;padding:0 1rem}a{display:inline-flex;align-items:center;min-height:44px;color:#07577d;font-weight:600;text-underline-offset:.2em}a:focus-visible{outline:2px solid currentColor;outline-offset:2px}li{margin:.125rem 0}
</style></head><body><main><h1>Biswajit Power Hub showroom contact</h1>${calls}${chat}
<h2>Visit the showroom</h2><address>Chunakhali Bus Stand, Nimtala, Berhampore, Murshidabad, West Bengal ${SHOWROOM_PIN}</address>
<p><a href="${directions}">Get directions</a> · <a href="${contact}">Showroom contact page</a></p></main></body></html>`;
}

export function makeShowroomContactHandler({ fetcher = globalThis.fetch, env = process.env } = {}) {
  return async function showroomContact(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex, follow');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return res.status(405).send('Method Not Allowed');
    }
    const prefersJson = String(req.headers?.accept || '').split(',').some((type) => type.trim() === 'application/json');
    res.setHeader('Vary', 'Accept');
    res.setHeader('Content-Type', prefersJson ? 'application/json; charset=utf-8' : 'text/html; charset=utf-8');
    res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
    let directory = {};
    try {
      const url = new URL(env.VITE_SUPABASE_URL);
      const key = String(env.VITE_SUPABASE_ANON_KEY || '').trim();
      if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash || !key) throw new Error('Public settings unavailable');
      const source = `${url.origin}/rest/v1/site_settings?select=phones,whatsapp&id=eq.1`;
      const reply = await fetcher(source, {
        method: 'GET',
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(3500),
        headers: { accept: 'application/json', apikey: key, Authorization: `Bearer ${key}` },
      });
      if (!reply.ok) throw new Error('Public settings unavailable');
      const rows = await reply.json();
      if (!Array.isArray(rows) || rows.length !== 1 || !rows[0] || typeof rows[0] !== 'object') throw new Error('Public settings unavailable');
      const { phones, whatsapp } = rows[0];
      directory = {
        phones: [...new Set((Array.isArray(phones) ? phones : []).map(publicMobile).filter(Boolean))],
        whatsapp: publicWhatsApp(whatsapp),
      };
    } catch {
      // No static phone fallback: the owner may have retired the previous number.
    }
    return res.status(200).send(prefersJson ? JSON.stringify({ phones: directory.phones || [] }) : renderDirectory(directory));
  };
}

export default makeShowroomContactHandler();
