import { test } from 'node:test';
import assert from 'node:assert/strict';
import { showroomPhones } from '../src/lib/showroomPhones.js';

test('keeps primary first and uses each valid unique Admin number', () => {
  assert.deepEqual(showroomPhones(['7000000001', '+91 80000 00002', '08000000002', 'Call 9000000003', '0000000000']), ['7000000001','8000000002']);
  assert.deepEqual(showroomPhones(undefined), []);
});
