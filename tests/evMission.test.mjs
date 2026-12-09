import assert from 'node:assert/strict';
import test from 'node:test';
import { estimatePetrolDisplaced, evMissionCopy, EV_MISSION_SOURCES } from '../src/data/evMission.js';

test('estimator compares the same trips and does not treat missing inputs as zero', () => {
  assert.equal(estimatePetrolDisplaced('60', '40'), 78);
  assert.equal(estimatePetrolDisplaced('0', '40'), 0);
  for (const v of ['', '-1', '1001', 'Infinity', 'not a number']) assert.equal(estimatePetrolDisplaced(v, '40'), null);
  for (const v of ['', '0', '151', 'Infinity']) assert.equal(estimatePetrolDisplaced('20', v), null);
});
test('English and Bengali content separate the research result from local product claims', () => {
  for (const locale of ['en', 'bn']) assert.equal(evMissionCopy(locale).facts.length, 3);
  assert.match(evMissionCopy('en').facts[1][1], /not a claim about any model/i);
  assert.ok(EV_MISSION_SOURCES.every(({ href }) => href.startsWith('https://')));
});
