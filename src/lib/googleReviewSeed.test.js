import test from 'node:test';
import assert from 'node:assert/strict';
import { buildGoogleReviewsWidgetDocument, GOOGLE_REVIEWS_ATTRIBUTION, GOOGLE_REVIEWS_PLACE_ID, SELECTED_GOOGLE_REVIEWS } from './googleReviewSeed.js';

test('Google review widget uses the approved listing and isolated flow-layout settings', () => {
  const source = buildGoogleReviewsWidgetDocument();
  assert.equal(GOOGLE_REVIEWS_PLACE_ID, 'ChIJP_miqYx9-TkR9z1fb-iGyxI');
  assert.match(source, /data-place-id','ChIJP_miqYx9-TkR9z1fb-iGyxI/);
  assert.match(source, /data-layout','list/);
  assert.match(source, /data-theme','light/);
  assert.match(source, /data-min-rating','4/);
  assert.match(source, /data-size','3/);
  assert.match(source, /data-autoplay','0/);
  assert.match(source, /ResizeObserver/);
  assert.match(source, /grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(source, /grid-auto-columns:47%/);
  assert.match(source, /scrollbar-width:none/);
  assert.match(source, /height>4000/);
});

test('selected review fallback preserves owner supplied dates and copy without freshness claims', () => {
  assert.equal(SELECTED_GOOGLE_REVIEWS.length, 5);
  assert.deepEqual(SELECTED_GOOGLE_REVIEWS.map(({ name, date }) => [name, date]), [
    ['sanjoy roy chowdhury', '2026-09-25'],
    ['KRISHNENDU MANDAL', '2026-08-12'],
    ['Ramkrishna Biswas', '2026-08-12'],
    ['sariful auto mobiles', '2026-08-12'],
    ['SUMAN DAS', '2026-08-12'],
  ]);
  assert.equal(GOOGLE_REVIEWS_ATTRIBUTION, 'https://www.replyonthefly.com/tools/google-reviews-widget?utm_source=embed-seed&utm_medium=referral&utm_campaign=reviews-widget-badge');
  assert.doesNotMatch(JSON.stringify(SELECTED_GOOGLE_REVIEWS), /December 8|2026-12-08/i);
});
