import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const page = read('../src/pages/public/WarrantyServiceHelp.jsx');
const app = read('../src/App.jsx');
const servicePage = read('../src/pages/public/Service.jsx');
const footer = read('../src/components/layout/Footer.jsx');
const sitemap = read('../scripts/generate-sitemap.mjs');
const prerender = read('../scripts/fallback-prerender.mjs');
const messages = read('../src/i18n/messages.js');

test('Warranty & Service Help has a canonical route, sitemap and prerender entry', () => {
  assert.match(app, /path="warranty-service-help" element={<WarrantyServiceHelp \/>}/);
  assert.match(page, /path="\/warranty-service-help"/);
  assert.match(sitemap, /path: '\/warranty-service-help'/);
  assert.match(prerender, /path: '\/warranty-service-help'/);
});

test('Warranty & Service Help links the existing service form, Sales Terms, and showroom contact', () => {
  assert.match(page, /to="\/service#book"/);
  assert.match(page, /to="\/sales-terms"/);
  assert.match(page, /to="\/contact"/);
  assert.match(servicePage, /to="\/warranty-service-help"/);
  assert.match(footer, /to: '\/warranty-service-help'/);
});

test('Warranty guidance is bilingual, requests no invoice upload, and adds no new coverage promise', () => {
  for (const key of [
    'warranty.manufacturerTitle', 'warranty.manufacturerBody', 'warranty.bringTitle',
    'warranty.bringInvoice', 'warranty.bringModel', 'warranty.bringIssue',
    'warranty.serviceBody', 'warranty.bookService',
  ]) {
    assert.equal((messages.match(new RegExp(`'${key}':`, 'g')) || []).length, 2, `${key} needs EN and Bengali values`);
  }
  assert.match(messages, /do not upload it to this website/);
  assert.match(messages, /ওয়েবসাইটে আপলোড করবেন না/);
  assert.match(messages, /'warranty\.manufacturerTitle': 'Manufacturer warranty claims'/);
  assert.doesNotMatch(messages, /warranty\.duration|warranty\.coveragePeriod/);
});
