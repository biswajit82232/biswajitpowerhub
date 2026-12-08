/**
 * Verify Supabase app connection and report which tables/columns are missing.
 * Usage: node scripts/check-supabase.mjs
 */
import { loadEnv } from './load-env.mjs';

async function probe(url, key, path) {
  const res = await fetch(`${url}/rest/v1/${path}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  const body = await res.text();
  return { ok: res.ok, status: res.status, body };
}

const env = loadEnv();
const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_ANON_KEY;

console.log('\nBISWAJIT POWER HUB — Supabase status\n');

if (!url || !key) {
  console.log('❌ App not connected — add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env');
  process.exit(1);
}

console.log(`✓ Credentials found (${url})\n`);

const checks = [
  { name: 'scooters', path: 'scooters?select=id&limit=1' },
  { name: 'finance_settings', path: 'finance_settings?select=id,interest_rate,file_charges&limit=1' },
  { name: 'site_settings', path: 'site_settings?select=id&limit=1' },
  { name: 'promotional_offers', path: 'promotional_offers?select=id&limit=1' },
  { name: 'accessories', path: 'accessories?select=id&limit=1' },
  { name: 'vyapar_settings', path: 'vyapar_settings?select=id&limit=1' },
  { name: 'vyapar_items', path: 'vyapar_items?select=id&limit=1' },
  { name: 'admin_push_subscriptions', path: 'admin_push_subscriptions?select=id&limit=1' },
];

const missing = [];

for (const check of checks) {
  const { status, body } = await probe(url, key, check.path);
  if (status === 200) {
    if (check.name === 'finance_settings' && body.includes('file_charges does not exist')) {
      console.log(`⚠  ${check.name} — missing column: file_charges`);
      missing.push('add_file_charges.sql');
    } else {
      console.log(`✓  ${check.name}`);
    }
  } else if (status === 400 && body.includes('file_charges')) {
    console.log(`⚠  finance_settings — missing column: file_charges`);
    missing.push('add_file_charges.sql');
  } else if (status === 404 || body.includes('Could not find the table') || body.includes('schema cache')) {
    console.log(`❌ ${check.name} — table missing`);
    if (check.name === 'promotional_offers') missing.push('add_promotional_offers.sql');
    if (check.name === 'accessories') {
      missing.push('add_accessories.sql', 'create_accessory_images_bucket.sql');
    }
    if (check.name === 'vyapar_settings' || check.name === 'vyapar_items') {
      missing.push('add_vyapar_sync.sql');
    }
    if (check.name === 'admin_push_subscriptions') {
      missing.push('add_admin_push_subscriptions.sql');
    }
  } else if (
    (check.name === 'vyapar_settings' || check.name === 'vyapar_items' || check.name === 'admin_push_subscriptions')
    && (status === 401 || status === 403 || body.includes('JWT') || body.includes('permission'))
  ) {
    // Auth-only RLS — anon probe cannot read; table may still exist
    console.log(`✓  ${check.name} (auth-only — expected for anon key)`);
  } else {
    console.log(`?  ${check.name} — HTTP ${status}: ${body.slice(0, 120)}`);
  }
}

console.log('');
if (missing.length === 0) {
  console.log('✓ Database schema looks up to date.\n');
} else {
  const unique = [...new Set(missing)];
  console.log('Pending migrations:');
  unique.forEach((m) => console.log(`  • supabase/migrations/${m}`));
  console.log('\nRun: npm run db:migrate\n');
}

if (!env.SUPABASE_DB_PASSWORD && !env.DATABASE_URL) {
  console.log('Tip: add SUPABASE_DB_PASSWORD to .env or .env.local (Supabase → Settings → Database) to run migrations locally.\n');
}

console.log('RLS verify: after applying harden_rls_storage_and_rpc.sql, run');
console.log('  supabase/migrations/verify_harden_rls.sql in the SQL editor.');
console.log('  Expect zero leftover policies named "auth all site settings" / "auth all offers".\n');
console.log('Also ensure VITE_ADMIN_EMAILS matches every row in public.admin_allowlist.\n');
console.log('Auth: disable public sign-ups in the Supabase dashboard (config.toml alone does not flip production).\n');

let failed = false;

// Anon must not be able to insert catalog rows (open RLS / using(true) footgun).
const rlsProbe = await fetch(`${url}/rest/v1/scooters`, {
  method: 'POST',
  headers: {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    Prefer: 'return=minimal',
  },
  body: JSON.stringify({
    id: '__rls_probe_do_not_keep__',
    name: 'RLS probe',
    price: 0,
  }),
});
if (rlsProbe.status === 201) {
  await fetch(`${url}/rest/v1/scooters?id=eq.__rls_probe_do_not_keep__`, {
    method: 'DELETE',
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  console.log('❌ RLS probe: anon INSERT into scooters succeeded — database is NOT production-safe.');
  console.log('   Apply lock_admin_rls_allowlist.sql + harden_rls_storage_and_rpc.sql, then re-run.\n');
  failed = true;
} else {
  console.log(`✓ RLS probe: anon INSERT into scooters rejected (HTTP ${rlsProbe.status}) — expected.`);
}

const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
const storageProbePath = `reviews/__rls_probe_${Date.now()}_${Math.random().toString(36).slice(2, 10)}.png`;
const storageProbe = await fetch(
  `${url}/storage/v1/object/review-photos/${storageProbePath}`,
  {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'image/png',
      'x-upsert': 'false',
    },
    body: tinyPng,
  },
);
const storageBody = await storageProbe.text();
if (storageProbe.ok) {
  console.log('❌ Storage probe: anon upload to review-photos succeeded — apply harden_review_photos_auth_and_rates.sql.');
  failed = true;
} else if (
  storageProbe.status === 400 || storageProbe.status === 403 || storageProbe.status === 401
) {
  const denied = /AccessDenied|row-level security|Unauthorized|not allowed|policy/i.test(storageBody)
    || storageProbe.status === 401
    || storageProbe.status === 403;
  if (denied) {
    console.log(`✓ Storage probe: anon review-photos upload rejected (HTTP ${storageProbe.status}) — expected.`);
  } else {
    console.log(`? Storage probe: unexpected rejection (HTTP ${storageProbe.status}): ${storageBody.slice(0, 160)}`);
    console.log('   Re-run after confirming Storage policies; do not treat this as a pass.');
    failed = true;
  }
} else {
  console.log(`? Storage probe: unexpected HTTP ${storageProbe.status}: ${storageBody.slice(0, 160)}`);
  failed = true;
}

try {
  const settings = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
  if (settings.ok) {
    const body = await settings.json();
    if (body.disable_signup === true) {
      console.log('✓ Auth probe: public sign-up is disabled.');
    } else {
      console.log('❌ Auth probe: public sign-up is still enabled — turn it off in Authentication → Providers.');
      failed = true;
    }
  } else {
    console.log(`? Auth probe: could not read /auth/v1/settings (HTTP ${settings.status}).`);
  }
} catch (err) {
  console.log(`? Auth probe failed: ${err.message}`);
}

console.log('');
if (failed) process.exit(1);
