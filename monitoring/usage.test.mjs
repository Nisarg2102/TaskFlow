import test from 'node:test';
import assert from 'node:assert/strict';
import { estimate } from './usage.mjs';
test('forecast shares quota and includes idle tails and other services', () => {
  assert.equal(estimate(0, 31, 'normal').projectedHours, 775);
  assert.equal(estimate(0, 31, 'peak').projectedHours, 775);
  assert.equal(estimate(0, 30, 'normal').warning, 'AT RISK');
  assert.equal(estimate(600, 1, 'normal').warning, '80% USED');
  assert.equal(estimate(0, 28, 'normal', 50).warning, 'AT RISK');
  assert.equal(estimate(750, 0, 'peak').warning, 'EXHAUSTED');
  assert.throws(() => estimate(0, 32, 'normal'));
});
import { budget } from './office.mjs';
test('forecast includes only working days, month rollover and optional billing baseline', () => {
  const env = {
    MONITORING_SEASON: 'normal',
    USAGE_THROUGH_IST: '2027-01-03',
    USED_HOURS: '120',
  };
  assert.equal(estimate(0, 27, 'normal').projectedHours, 675);
  assert.match(budget(Date.parse('2027-01-04T02:45Z'), env), /forecast 720/);
  assert.match(budget(Date.parse('2027-02-01T02:45Z'), env), /forecast 600/);
  assert.match(budget(Date.parse('2027-01-01T02:45Z'), env), /forecast 650/);
});
