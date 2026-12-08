import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const finance = readFileSync(new URL('../src/pages/public/Finance.jsx', import.meta.url), 'utf8');
const locales = readFileSync(new URL('../src/i18n/messages.js', import.meta.url), 'utf8');

test('Bajaj CTA links directly to the exact owner-supplied URL in a separate safe tab', () => {
  const href = finance.match(/const BAJAJ_LIMIT_URL =\s*'([^']+)'/)[1];
  assert.equal(href, 'https://www.bajajfinserv.in/qr-code-web-page?xc=lGtTDSzKYqFXZhMtJJEVnv3zi9F5Y7oM6absbAXUi5OE2sMQD0+7PZ0S48HVL63m&utm_source=ACMS');
  assert.match(finance, /<a\s+href=\{BAJAJ_LIMIT_URL\}\s+target="_blank"\s+rel="noopener noreferrer"\s+aria-describedby="bajaj-limit-note"/);
  assert.doesNotMatch(finance, /<iframe\b|<script\b/i);
});

test('English and Bengali CTA copy keeps eligibility with the lender and leaves EMI available', () => {
  for (const key of ['fin.bajajShowroom', 'fin.bajajCheck', 'fin.bajajNote']) {
    assert.equal(locales.split(`'${key}':`).length, 3);
  }
  assert.match(locales, /Bajaj Finance decides eligibility and approval/);
  assert.match(finance, /<EMICalculator[\s\S]*id="bajaj-limit-note"/);
  assert.match(finance, /<ShowroomCtaRow/);
});

test('Bajaj artwork is local; Akasa routes a neutral enquiry via the configured showroom WhatsApp', () => {
  assert.match(finance, /src="\/bajaj-finserv-logo\.png"/);
  assert.match(finance, /href=\{whatsappUrl\(t\('fin.akasaMessage'\), site\)\}/);
  assert.match(locales, /Akasa Finance decides eligibility and approval/);
  for (const key of ['fin.bajajName', 'fin.akasaName', 'fin.akasaNote', 'fin.akasaAsk', 'fin.akasaMessage']) {
    assert.equal(locales.split(`'${key}':`).length, 3);
  }
});
