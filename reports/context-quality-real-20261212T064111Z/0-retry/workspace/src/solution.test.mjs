import test from 'node:test';
import assert from 'node:assert/strict';
import { scheduleRetry } from './solution.mjs';

test('basic exponential growth', () => {
  assert.deepEqual(scheduleRetry({attempt: 0, baseMs: 100, maxMs: 1000}), {delayMs: 100, retryAtMs: 100});
  assert.deepEqual(scheduleRetry({attempt: 1, baseMs: 100, maxMs: 1000}), {delayMs: 200, retryAtMs: 200});
  assert.deepEqual(scheduleRetry({attempt: 2, baseMs: 100, maxMs: 1000}), {delayMs: 400, retryAtMs: 400});
  assert.deepEqual(scheduleRetry({attempt: 3, baseMs: 100, maxMs: 1000}), {delayMs: 800, retryAtMs: 800});
  assert.deepEqual(scheduleRetry({attempt: 4, baseMs: 100, maxMs: 1000}), {delayMs: 1000, retryAtMs: 1000});
});

test('caps at maxMs', () => {
  assert.equal(scheduleRetry({attempt: 10, baseMs: 100, maxMs: 1000}).delayMs, 1000);
});

test('zero base stays zero even for huge attempts', () => {
  assert.deepEqual(scheduleRetry({attempt: 1000, baseMs: 0, maxMs: 5000}), {delayMs: 0, retryAtMs: 0});
  assert.deepEqual(scheduleRetry({attempt: Number.MAX_SAFE_INTEGER, baseMs: 0, maxMs: 5000}), {delayMs: 0, retryAtMs: 0});
});

test('huge attempt with nonzero base does not overflow', () => {
  const r = scheduleRetry({attempt: 1000, baseMs: 100, maxMs: 5000});
  assert.equal(r.delayMs, 5000);
  assert.equal(r.retryAtMs, 5000);
});

test('retryAfterMs acts as a floor and may exceed maxMs', () => {
  assert.equal(scheduleRetry({attempt: 0, baseMs: 100, maxMs: 1000, retryAfterMs: 250}).delayMs, 250);
  assert.equal(scheduleRetry({attempt: 3, baseMs: 100, maxMs: 1000, retryAfterMs: 50}).delayMs, 800);
  assert.equal(scheduleRetry({attempt: 0, baseMs: 100, maxMs: 1000, retryAfterMs: 99999}).delayMs, 99999);
});

test('retryAtMs equals nowMs + delayMs', () => {
  assert.deepEqual(scheduleRetry({attempt: 2, baseMs: 100, maxMs: 1000, nowMs: 5000}), {delayMs: 400, retryAtMs: 5400});
  assert.deepEqual(scheduleRetry({attempt: 0, baseMs: 100, maxMs: 1000, retryAfterMs: 300, nowMs: 1000}), {delayMs: 300, retryAtMs: 1300});
});

test('defaults: retryAfterMs and nowMs default to zero', () => {
  assert.deepEqual(scheduleRetry({attempt: 1, baseMs: 10, maxMs: 100}), {delayMs: 20, retryAtMs: 20});
});

test('baseMs === maxMs is valid', () => {
  assert.deepEqual(scheduleRetry({attempt: 5, baseMs: 500, maxMs: 500}), {delayMs: 500, retryAtMs: 500});
});

test('input object is preserved', () => {
  const input = {attempt: 3, baseMs: 100, maxMs: 1000, retryAfterMs: 10, nowMs: 5};
  const snapshot = JSON.parse(JSON.stringify(input));
  scheduleRetry(input);
  assert.deepEqual(input, snapshot);
});

test('invalid inputs throw RangeError', () => {
  const cases = [
    {attempt: -1, baseMs: 100, maxMs: 1000},
    {attempt: 1.5, baseMs: 100, maxMs: 1000},
    {attempt: NaN, baseMs: 100, maxMs: 1000},
    {attempt: Number.MAX_SAFE_INTEGER + 2, baseMs: 100, maxMs: 1000},
    {attempt: undefined, baseMs: 100, maxMs: 1000},
    {attempt: 0, baseMs: -1, maxMs: 1000},
    {attempt: 0, baseMs: Infinity, maxMs: 1000},
    {attempt: 0, baseMs: NaN, maxMs: 1000},
    {attempt: 0, baseMs: 100, maxMs: 50},
    {attempt: 0, baseMs: 100, maxMs: -5},
    {attempt: 0, baseMs: 100, maxMs: Infinity},
    {attempt: 0, baseMs: 100, maxMs: 1000, retryAfterMs: -1},
    {attempt: 0, baseMs: 100, maxMs: 1000, retryAfterMs: Infinity},
    {attempt: 0, baseMs: 100, maxMs: 1000, nowMs: -1},
    {attempt: 0, baseMs: 100, maxMs: 1000, nowMs: NaN},
    {attempt: 0, baseMs: '100', maxMs: 1000},
    {attempt: 0, baseMs: 100, maxMs: '1000'},
  ];
  for (const args of cases) {
    assert.throws(() => scheduleRetry(args), RangeError, JSON.stringify(args));
  }
});

test('non-numeric attempt types throw RangeError', () => {
  assert.throws(() => scheduleRetry({attempt: '3', baseMs: 1, maxMs: 2}), RangeError);
  assert.throws(() => scheduleRetry({attempt: true, baseMs: 1, maxMs: 2}), RangeError);
});
