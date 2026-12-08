import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getChargingHabit, hasSimulatorInputs, projectSavings, simulate, wallEnergyWhPerKm } from '../src/lib/simulator.js';
import { parseBatteryKwhOrNull } from '../src/lib/battery.js';

test('daily km above range asks for more than one charge', () => {
  const habit = getChargingHabit(0.4);
  assert.match(habit.label, /more than once/i);
});

test('unknown battery capacity does not invent 1.5 kWh', () => {
  assert.equal(parseBatteryKwhOrNull(''), null);
  assert.equal(parseBatteryKwhOrNull('n/a'), null);
  const r = simulate({
    scooter: { batteryCapacity: '', range: 80 },
    dailyDistance: 20,
    electricityRate: 7,
  });
  assert.equal(r.capacityUnknown, true);
  assert.equal(r.monthlyCost, 0);
});

test('savings eligibility requires a real pack capacity and a positive range', () => {
  assert.equal(hasSimulatorInputs({ batteryCapacity: '48V / 24Ah', range: 58 }), true);
  assert.equal(hasSimulatorInputs({ batteryCapacity: '', range: 58 }), false);
  assert.equal(hasSimulatorInputs({ batteryCapacity: '48V / 24Ah', range: 0 }), false);
  assert.equal(hasSimulatorInputs(null), false);
});

test('48V / 24Ah parses to kWh', () => {
  assert.equal(parseBatteryKwhOrNull('48V / 24Ah'), (48 * 24) / 1000);
});

test('four-year pocket figure is the annual saving times the years', () => {
  const scooter = { batteryCapacity: '48V / 40Ah', range: 120, realRangeFactor: 0.83 };
  const result = simulate({
    scooter,
    dailyDistance: 30,
    electricityRate: 7,
    petrolPricePerLitre: 110,
    petrolMileageKmPerLitre: 40,
  });
  const projected = projectSavings(result, 4);
  assert.equal(projected.kept, result.annualSavings * 4);
  assert.ok(projected.monthlyEv > 0);
  assert.ok(projected.monthlyPetrol > projected.monthlyEv);
  assert.ok(projected.cheaper >= 80);
  assert.equal(wallEnergyWhPerKm(scooter) > 0, true);
});
