import assert from 'node:assert/strict';
import test from 'node:test';
import { initialShowroomSlot, isShowroomBookingDate, showroomBookingDate, showroomBookingTimes } from '../src/features/leads/showroomBookingTime.js';

test('next available slot uses the showroom clock, not the visitor or UTC date', () => {
  const now = new Date('2026-12-09T19:30:00Z');
  assert.equal(showroomBookingDate(now), '2026-12-10');
  assert.deepEqual(initialShowroomSlot(now), { date: '2026-12-10', time: '10:00 AM' });
  assert.equal(isShowroomBookingDate('2026-12-09', now), false);
  assert.equal(isShowroomBookingDate('2027-02-29', now), false);
});

test('slots at or before the current showroom time cannot be booked', () => {
  const now = new Date('2026-12-09T09:30:00Z');
  assert.deepEqual(showroomBookingTimes('2026-12-09', now), ['4:30 PM', '6:00 PM']);
  assert.equal(showroomBookingTimes('2026-12-10', now).length, 6);
  assert.deepEqual(showroomBookingTimes('', now), []);
});

test('at final slot, the selected day rolls forward cleanly over a year boundary', () => {
  const now = new Date('2026-12-31T12:30:00Z');
  assert.deepEqual(showroomBookingTimes('2026-12-31', now), []);
  assert.deepEqual(initialShowroomSlot(now), { date: '2027-01-01', time: '10:00 AM' });
});
