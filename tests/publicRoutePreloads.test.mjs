import assert from 'node:assert/strict';
import test from 'node:test';
import { addPublicRoutePreload, publicRouteEntry, stripPublicRoutePreloads } from '../scripts/public-route-preloads.mjs';

const manifest = {
  'src/pages/public/Home.jsx': { file: 'assets/Home-abc.js', isDynamicEntry: true },
  'src/pages/public/ScooterDetails.jsx': { file: 'assets/ScooterDetails-xyz.js', isDynamicEntry: true },
  'src/pages/public/Finance.jsx': { file: 'https://example.com/no.js', isDynamicEntry: true },
};

test('prerender preloads only the route in the current document', () => {
  const shell = '<head></head>';
  const home = addPublicRoutePreload(shell, '/', manifest);
  assert.match(home, /Home-abc\.js/);
  assert.doesNotMatch(home, /ScooterDetails/);
  assert.match(home, /data-bph-home-font/);
  assert.doesNotMatch(addPublicRoutePreload(shell, '/scooters/single-light', manifest), /data-bph-home-font/);
  assert.equal(stripPublicRoutePreloads(home).replace(/\s/g, ''), shell);
  assert.equal(publicRouteEntry('/scooters/single-light', manifest), '/assets/ScooterDetails-xyz.js');
});

test('admin and unknown paths or invalid manifest entries get no public preload', () => {
  for (const route of ['/admin/login', '/admin/desk', '/crm', '/404', '/finance', '/not-present']) {
    assert.equal(publicRouteEntry(route, manifest), '', route);
  }
});
