import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SHOWROOM_PIN, GOOGLE_SITE_VERIFICATION } from '../src/config/businessFacts.js';

test('public shell contains exactly one owner supplied verification tag and the canonical showroom PIN', () => {
  const shell = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const matches = [...shell.matchAll(/<meta\s+name="google-site-verification"\s+content="([^"]+)"\s*\/?\s*>/gi)];
  assert.equal(matches.length, 1);
  assert.equal(matches[0][1], GOOGLE_SITE_VERIFICATION);
  assert.ok(shell.includes(`West Bengal ${SHOWROOM_PIN}`));
  assert.ok(!shell.includes('742149'));
});

