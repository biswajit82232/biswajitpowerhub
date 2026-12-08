/** Deterministic gzip budget for the entry plus one route and their static dependencies. */
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const dist = process.argv[2] || 'dist';
const manifest = JSON.parse(readFileSync(join(dist, '.vite', 'manifest.json'), 'utf8'));
const budgets = [
  ['Home', 'public/Home', 310],
  ['Scooters', 'public/Scooters', 305],
  ['Scooter details', 'public/ScooterDetails', 320],
  ['Finance', 'public/Finance', 305],
  ['Contact', 'public/Contact', 305],
  ['Gallery', 'public/Gallery', 290],
  ['Offers', 'public/Offers', 305],
  ['Service', 'public/Service', 305],
  ['Admin sign-in', 'admin/AdminLogin', 290],
];
const compressed = new Map();
let failed = false;

for (const [name, page, limitKiB] of budgets) {
  const assets = new Set();
  const seen = new Set();
  function visit(key) {
    if (seen.has(key)) return;
    seen.add(key);
    const chunk = manifest[key];
    if (!chunk) throw new Error(`Bundle budget cannot find ${key}`);
    assets.add(chunk.file);
    for (const css of chunk.css || []) assets.add(css);
    for (const dep of chunk.imports || []) visit(dep);
  }
  visit('index.html');
  visit(`src/pages/${page}.jsx`);
  const bytes = [...assets].reduce((sum, file) => {
    if (!compressed.has(file)) compressed.set(file, gzipSync(readFileSync(join(dist, file))).length);
    return sum + compressed.get(file);
  }, 0);
  const pass = bytes <= limitKiB * 1024;
  console.log(`${pass ? 'OK' : 'FAIL'} ${name}: ${(bytes / 1024).toFixed(1)} KiB gzip (budget ${limitKiB} KiB)`);
  failed ||= !pass;
}

const font = statSync(join(dist, 'fonts', 'caveat-latin-700.woff2')).size;
const fontPass = font <= 55 * 1024;
console.log(`${fontPass ? 'OK' : 'FAIL'} Homepage font: ${(font / 1024).toFixed(1)} KiB (budget 55 KiB)`);
if (failed || !fontPass) process.exitCode = 1;
