import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../src/pages/public/SalesTerms.jsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('sales terms preserve bilingual print identity and consumer rights', () => {
  for (const exactPhrase of [
    'Biswajit Power Hub is not the warrantor. This does not affect any rights the customer has under applicable law.',
    'As a shop policy, goods once sold are not exchanged or refunded, except where applicable law requires or we agree in writing.',
    'Ask us to record the agreed model, battery, price, warranty and benefits in writing.',
    'By signing below, the customer confirms having read and agreed to these Terms &amp; Conditions for this sale.',
    'বিশ্বজিৎ পাওয়ার হাব ওয়ারেন্টার নয়। প্রযোজ্য আইন অনুযায়ী গ্রাহকের যে অধিকার আছে, তা এই শর্তে ক্ষুণ্ণ হয় না।',
    'নিচে স্বাক্ষর করার মাধ্যমে গ্রাহক নিশ্চিত করেন যে তিনি এই বিক্রয়ের শর্তাবলী পড়েছেন এবং মেনে নিয়েছেন।',
    'Customer / গ্রাহক',
    'Invoice / ইনভয়েস',
    'Date / তারিখ',
    'T&amp;C v18 · Dec 2026',
    'Website updates do not change an earlier sale agreement.',
    'The showroom’s responsibilities under applicable law are unaffected.',
    'Powering Every Ride',
    'E-Scooty | Battery',
    'Biswajit Power Hub | Chunakhali Bus Stand, Nimtala, Berhampore, Murshidabad, West Bengal {SHOWROOM_PIN} | +91 96355 05436 | T&amp;C v18 · Dec 2026',
  ]) {
    assert.ok(page.includes(exactPhrase), `missing supplied phrase: ${exactPhrase}`);
  }
  assert.match(page, /path="\/sales-terms"/);
  assert.doesNotMatch(page, /<input\b|value="(?:INV|BPH|\d{2,})/i);
});

test('sales terms are a separate direct public route from website terms', () => {
  assert.match(app, /path="terms" element={<Terms \/>}/);
  assert.match(app, /path="sales-terms" element={<SalesTerms \/>}/);
});
