import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migrationUrl = new URL('../supabase/migrations/harden_review_photos_auth_and_rates.sql', import.meta.url);
const applyUrl = new URL('../scripts/apply-migrations.mjs', import.meta.url);

test('harden review-photos migration closes anon uploads and admin-gates analytics', async () => {
  const sql = await readFile(migrationUrl, 'utf8');
  assert.match(sql, /drop policy if exists "Anon upload review photos"/i);
  assert.match(sql, /drop policy if exists "Public read review photos"/i);
  assert.match(sql, /drop policy if exists "Admin read review photos"/i);
  assert.match(sql, /create policy "Admin upload review photos"/i);
  assert.match(sql, /raise exception 'not authorized'/i);
  assert.match(sql, /assert_review_photo_upload_rate/);
  assert.match(sql, /pg_advisory_xact_lock\(872014351\)/);
  assert.match(sql, /pg_advisory_xact_lock\(hashtext/);
  assert.match(sql, /global_cap := 12/);
  assert.match(sql, />= 12 then/);
});

test('apply-migrations includes harden_review_photos_auth_and_rates.sql', async () => {
  const src = await readFile(applyUrl, 'utf8');
  assert.match(src, /harden_review_photos_auth_and_rates\.sql/);
});
