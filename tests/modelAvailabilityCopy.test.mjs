import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const publicCopyFiles = [
  'src/pages/public/seo/NearMeBerhampore.jsx',
  'src/pages/public/seo/BatteryScootyBerhampore.jsx',
  'src/pages/public/seo/TestRide.jsx',
  'src/components/engagement/SmartAssist.jsx',
  'src/data/seoContent.js',
  'src/data/locations.js',
  'src/i18n/messages.js',
  'scripts/fallback-prerender.mjs',
];

test('public and fallback model copy confirms availability before a visit', async () => {
  const sources = await Promise.all(publicCopyFiles.map((path) => readFile(path, 'utf8')));
  const combined = sources.join('\n');

  assert.doesNotMatch(
    combined,
    /\bstocks?\b[^.!?\n]{0,180}\b(?:Activa|Zoom|Single Light|Double Light)\b/i,
    'named models must not be presented as unconditionally in stock',
  );
  assert.doesNotMatch(combined, /are stocked for quick test rides/i);
  assert.doesNotMatch(combined, /Premium low-speed \$\{name\} available at Biswajit Power Hub/i);
  assert.doesNotMatch(combined, /Try Activa, Zoom, Double Light, or Single Light before you buy/i);

  assert.match(combined, /confirm your preferred model is available before coming/i);
  assert.match(combined, /free walk-in test ride/i);
  assert.match(combined, /Call or WhatsApp/i);
});
