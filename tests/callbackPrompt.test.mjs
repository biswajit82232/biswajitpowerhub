import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CALLBACK_PROMPT_DELAY_MS,
  CALLBACK_PROMPT_MAX_WAIT_MS,
  CALLBACK_PROMPT_RETRY_MS,
  intersectsViewport,
  CALLBACK_PROMPT_STORAGE_KEY,
  callbackAnalyticsMetadata,
  isCallbackPromptRouteEligible,
  markCallbackPromptSeen,
  readCallbackPromptSeen,
  shouldShowCallbackPrompt,
} from '../src/features/leads/callbackPrompt.js';
import { orderCallbacksForAdmin, runCallbackSubmission } from '../src/features/leads/callbackFlow.js';

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) || null,
    setItem: (key, value) => values.set(key, String(value)),
    values,
  };
}

test('callback prompt opens once after the delay, and the seen flag stores no personal details', () => {
  const storage = memoryStorage();
  assert.equal(CALLBACK_PROMPT_DELAY_MS, 8000);
  assert.equal(CALLBACK_PROMPT_RETRY_MS, 1000);
  assert.equal(CALLBACK_PROMPT_MAX_WAIT_MS, 24000);
  const first = readCallbackPromptSeen(storage);
  assert.equal(shouldShowCallbackPrompt({ pathname: '/', seen: first.seen }), true);
  assert.equal(markCallbackPromptSeen(storage), true);
  assert.equal(storage.values.size, 1, 'only one first-party seen flag is stored');
  assert.ok([...storage.values.keys()].includes(CALLBACK_PROMPT_STORAGE_KEY));
  assert.equal(readCallbackPromptSeen(storage).seen, true, 'shown or dismissed prompt stays closed on return visits');
  assert.equal(shouldShowCallbackPrompt({ pathname: '/scooters', seen: readCallbackPromptSeen(storage).seen }), false);
});

test('callback prompt skips private, legal, form-driven, focused, or already-modal states', () => {
  for (const path of ['/admin', '/admin/callbacks', '/privacy', '/terms', '/sales-terms', '/contact', '/service', '/test-ride-berhampore', '/warranty-service-help']) {
    assert.equal(isCallbackPromptRouteEligible(path), false, `route should be skipped: ${path}`);
  }
  assert.equal(isCallbackPromptRouteEligible('/scooters/activa'), true);
  assert.equal(shouldShowCallbackPrompt({ pathname: '/', seen: false, hasDialog: true }), false);
  assert.equal(shouldShowCallbackPrompt({ pathname: '/', seen: false, hasVisibleForm: true }), false);
  assert.equal(shouldShowCallbackPrompt({ pathname: '/', seen: false, inputFocused: true }), false);
  assert.equal(shouldShowCallbackPrompt({ pathname: '/', seen: false, pageHidden: true }), false);
});

test('a form below or beside the viewport does not hide the first-visit prompt', () => {
  const view = { width: 390, height: 844 };
  const size = { width: 200, height: 100 };
  assert.equal(intersectsViewport({ ...size, top: 1010, bottom: 1110, left: 0, right: 200 }, view), false);
  assert.equal(intersectsViewport({ ...size, top: 20, bottom: 120, left: 410, right: 610 }, view), false);
  assert.equal(intersectsViewport({ ...size, top: 820, bottom: 920, left: 0, right: 200 }, view), true);
  assert.equal(intersectsViewport({ ...size, width: 0, top: 20, bottom: 120, left: 0, right: 0 }, view), false);
});

test('blocked storage suppresses the popup to avoid a repeat on later visits', () => {
  const denied = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  const state = readCallbackPromptSeen(denied);
  assert.deepEqual(state, { available: false, seen: true });
  assert.equal(markCallbackPromptSeen(denied), false);
});

test('callback autofill markup provides only name and phone fields with standard autocomplete', () => {
  const source = readFileSync(new URL('../src/features/leads/CallbackForm.jsx', import.meta.url), 'utf8');
  const prompt = readFileSync(new URL('../src/components/common/FirstVisitCallbackPrompt.jsx', import.meta.url), 'utf8');
  const publicLayout = readFileSync(new URL('../src/components/layout/PublicLayout.jsx', import.meta.url), 'utf8');
  const service = readFileSync(new URL('../src/features/leads/leadService.js', import.meta.url), 'utf8');
  const adminPage = readFileSync(new URL('../src/pages/admin/Callbacks.jsx', import.meta.url), 'utf8');
  assert.match(source, /name="name"[\s\S]*?autoComplete="name"/);
  assert.match(source, /name="phone"[\s\S]*?type="tel"[\s\S]*?inputMode="tel"[\s\S]*?autoComplete="tel"/);
  assert.equal((source.match(/<Field label=/g) || []).length, 2, 'callback form has exactly two visible labeled fields');
  assert.match(prompt, /<CallbackForm compact \/>/);
  assert.match(prompt, /<Modal[\s\S]*?onClose={dismiss}/);
  assert.match(publicLayout, /FirstVisitCallbackPrompt/);
  assert.match(service, /from\('callbacks'\)/);
  assert.match(adminPage, /getCallbacks/);
});

test('callback save confirms before tracking, succeeds into the admin callback fixture, and tracks no PII', async () => {
  const rows = [];
  const order = [];
  const syntheticRow = { id: 'fixture-1', name: 'Synthetic Rider', phone: '9876543210', created_at: '2026-12-01T10:00:00Z' };
  const result = await runCallbackSubmission({
    persist: async () => { order.push('saved'); rows.push(syntheticRow); return true; },
    track: () => { order.push('tracked'); },
    updateLead: async () => { order.push('lead-updated'); },
  });
  assert.deepEqual(result, { ok: true });
  assert.deepEqual(order, ['saved', 'tracked', 'lead-updated']);
  assert.equal(orderCallbacksForAdmin(rows)[0].id, 'fixture-1');
  assert.deepEqual(callbackAnalyticsMetadata({ interest: 'fixture' }), { hasInterest: true });
  assert.deepEqual(callbackAnalyticsMetadata({}), {});
  assert.doesNotMatch(JSON.stringify(callbackAnalyticsMetadata({ interest: 'fixture' })), /name|phone|Synthetic Rider|9876543210/i);
});

test('callback persistence failure reports no success, tracking event, or admin row', async () => {
  const tracked = [];
  const rows = [];
  await assert.rejects(runCallbackSubmission({
    persist: async () => { throw new Error('save failed'); },
    track: () => tracked.push(true),
    updateLead: async () => {},
  }), /save failed/);
  assert.equal(tracked.length, 0);
  assert.deepEqual(orderCallbacksForAdmin(rows), []);
});
