import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { availableBatteryServiceTimes, batteryServiceErrors, buildBatteryServiceRow, describeServiceBooking, isSameBookingRetry, showroomDate } from '../src/features/leads/batteryServiceBooking.js';

const fixture = { name: 'Synthetic Rider', phone: '+91 98765 43210', date: '2099-12-10', time: '11:30 AM', address: ' Synthetic Street ', invoice: ' INV-FIXTURE ', serial: ' BAT-FIXTURE ', model: '  Test Pack  ', details: '  Inspect charging  ', loaner: true };
const meta = { id: '9ffcebb1-d967-48a0-b6a5-a9350b277222', visitorId: 'synthetic', attribution: null };

test('preferred dates are tested in showroom time and reject past or nonexistent dates', () => {
  assert.equal(showroomDate(new Date('2026-12-08T20:00:00Z')), '2026-12-09');
  assert.equal(batteryServiceErrors({ ...fixture, date: '2026-12-08' }, new Date('2026-12-08T20:00:00Z')).date, 'batteryService.errDate');
  assert.equal(batteryServiceErrors({ ...fixture, date: '2099-02-29' }).date, 'batteryService.errDate');
  assert.equal(batteryServiceErrors({ ...fixture, date: 'junk' }).date, 'batteryService.errDate');
  const instant = new Date('2026-12-09T06:00:00Z'); // 11:30 IST
  assert.deepEqual(availableBatteryServiceTimes('2026-12-09', instant), ['1:00 PM','3:00 PM','4:30 PM','6:00 PM']);
  assert.equal(availableBatteryServiceTimes('2026-12-10', instant).includes('10:00 AM'), true);
  assert.equal(batteryServiceErrors({...fixture, date:'2026-12-09', time:'11:30 AM'}, instant).time, 'batteryService.errTime');
  assert.deepEqual(batteryServiceErrors(fixture), {});
});

test('booking reuses known database category and transparently restores the battery label and loaner state', () => {
  const row = buildBatteryServiceRow(fixture, meta);
  assert.equal(row.id, meta.id);
  assert.equal(row.phone, '9876543210');
  assert.equal(row.service_kind, 'paid');
  assert.equal(row.preferred_date, fixture.date);
  assert.equal(row.preferred_time, '11:30 AM');
  assert.equal(row.scooter, 'Test Pack');
  assert.ok(!('status' in row), 'database default preserves requested status');
  assert.deepEqual(describeServiceBooking(row), {kind: 'battery', loaner: true, address:'Synthetic Street', invoice:'INV-FIXTURE', serial:'BAT-FIXTURE', details: 'Inspect charging'});
  assert.deepEqual(describeServiceBooking(buildBatteryServiceRow({...fixture, loaner:false, invoice:'', serial:'', details:''}, meta)), {kind: 'battery', loaner: false, address:'Synthetic Street', invoice:'', serial:'', details: ''});
  assert.deepEqual(describeServiceBooking({service_kind:'paid', details:'repair'}), {kind: 'paid', loaner: false, details: 'repair'});
  assert.deepEqual(describeServiceBooking({service_kind:'free_1', details:row.details}), {kind: 'free_1', loaner:false, details:row.details});
  const invalid = { ...fixture, time:'now', address:'', model:'', invoice:'x'.repeat(61), serial:'y'.repeat(61) };
  assert.deepEqual(Object.keys(batteryServiceErrors(invalid)), ['time','model','address','invoice','serial']);
  assert.deepEqual(describeServiceBooking({service_kind:'paid',details:'[bph:battery-service:v1;loaner=1]\nlegacy'}), {kind:'battery',loaner:true,details:'legacy'});
  assert.throws(() => buildBatteryServiceRow({...fixture, phone:'bad'},meta), /Invalid battery/);
});

test('only a duplicate service request ID can reconcile an unchanged retry', () => {
  assert.equal(isSameBookingRetry({code:'23505', message:'duplicate key value violates unique constraint "service_bookings_pkey"'}), true);
  assert.equal(isSameBookingRetry({code:'23505', message:'another constraint'}), false);
  assert.equal(isSameBookingRetry({code:'42501', message:'RLS'}), false);
  const page = readFileSync(new URL('../src/pages/public/BatteryService.jsx', import.meta.url), 'utf8');
  assert.match(page, /submitLock.current \|\| status === 'done'/);
  assert.match(page, /fingerprint !== fingerprint/);
  const service = readFileSync(new URL('../src/features/leads/leadService.js', import.meta.url), 'utf8');
  assert.match(service, /submitBatteryServiceBooking[\s\S]{0,550}throw new Error\('Booking is currently unavailable.'\)/);
});
