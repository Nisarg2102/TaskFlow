import test from 'node:test';
import assert from 'node:assert/strict';
import { estimate } from './usage.mjs';
test('forecast shares quota and includes idle tails and other services', () => {
  assert.equal(estimate(0, 31, 'normal').projectedHours, 785.33);
  assert.equal(estimate(0, 31, 'peak').projectedHours, 847.33);
  assert.equal(estimate(0, 30, 'normal').warning, 'AT RISK');
  assert.equal(estimate(600, 1, 'normal').warning, '80% USED');
  assert.equal(estimate(0, 28, 'normal', 50).warning, 'AT RISK');
  assert.equal(estimate(750, 0, 'peak').warning, 'EXHAUSTED');
  assert.throws(() => estimate(0, 32, 'normal'));
});
