import test from 'node:test';
import assert from 'node:assert/strict';
import { scheduleRetry } from './solution.mjs';

test('basic exponential backoff: min(maxMs, baseMs * 2**attempt)', () => {
  assert.deepEqual(scheduleRetry({ attempt: 0, baseMs: 100, maxMs: 1000 }), { delayMs: 100, retryAtMs: 100 });
  assert.deepEqual(scheduleRetry({ attempt: 1, baseMs: 100, maxMs: 1000 }), { delayMs: 200, retryAtMs: 200 });
  assert.deepEqual(scheduleRetry({ attempt: 2, baseMs: 100, maxMs: 1000 }), { delayMs: 400, retryAtMs: 400 });
  assert.deepEqual(scheduleRetry({ attempt: 3, baseMs: 100, maxMs: 1000 }), { delayMs: 800, retryAtMs: 800 });
  assert.deepEqual(scheduleRetry({ attempt: 4, baseMs: 100, maxMs: 1000 }), { delayMs: 1000, retryAtMs: 1000 });
  assert.deepEqual(scheduleRetry({ attempt: 10, baseMs: 100, maxMs: 1000 }), { delayMs: 1000, retryAtMs: 1000 });
});

test('retryAtMs equals nowMs + delayMs', () => {
  assert.deepEqual(scheduleRetry({ attempt: 2, baseMs: 100, maxMs: 1000, nowMs: 5000 }), { delayMs: 400, retryAtMs: 5400 });
});

test('retryAfterMs acts as a floor, even above maxMs', () => {
  assert.deepEqual(scheduleRetry({ attempt: 0, baseMs: 100, maxMs: 1000, retryAfterMs: 50 }), { delayMs: 100, retryAtMs: 100 });
  assert.deepEqual(scheduleRetry({ attempt: 0, baseMs: 100, maxMs: 1000, retryAfterMs: 100 }), { delayMs: 100, retryAtMs: 100 });
  assert.deepEqual(scheduleRetry({ attempt: 0, baseMs: 100, maxMs: 1000, retryAfterMs: 5000 }), { delayMs: 5000, retryAtMs: 5000 });
  assert.deepEqual(scheduleRetry({ attempt: 0, baseMs: 100, maxMs: 1000, retryAfterMs: 5000, nowMs: 1000 }), { delayMs: 5000, retryAtMs: 6000 });
});

test('zero base stays zero even for huge attempts', () => {
  assert.deepEqual(scheduleRetry({ attempt: 0, baseMs: 0, maxMs: 1000 }), { delayMs: 0, retryAtMs: 0 });
  assert.deepEqual(scheduleRetry({ attempt: 100000, baseMs: 0, maxMs: 1000 }), { delayMs: 0, retryAtMs: 0 });
  assert.deepEqual(scheduleRetry({ attempt: Number.MAX_SAFE_INTEGER, baseMs: 0, maxMs: 1000 }), { delayMs: 0, retryAtMs: 0 });
});

test('huge attempt with nonzero base caps at maxMs without overflow/NaN', () => {
  assert.deepEqual(scheduleRetry({ attempt: 100000, baseMs: 100, maxMs: 1000 }), { delayMs: 1000, retryAtMs: 1000 });
  assert.deepEqual(scheduleRetry({ attempt: Number.MAX_SAFE_INTEGER, baseMs: 1, maxMs: 50 }), { delayMs: 50, retryAtMs: 50 });
});

test('defaults: retryAfterMs and nowMs default to zero', () => {
  assert.deepEqual(scheduleRetry({ attempt: 1, baseMs: 10, maxMs: 100 }), { delayMs: 20, retryAtMs: 20 });
});

test('baseMs === maxMs is valid', () => {
  assert.deepEqual(scheduleRetry({ attempt: 5, baseMs: 500, maxMs: 500 }), { delayMs: 500, retryAtMs: 500 });
});

test('fractional values are allowed (finite nonnegative numbers)', () => {
  assert.deepEqual(scheduleRetry({ attempt: 1, baseMs: 0.5, maxMs: 10 }), { delayMs: 1, retryAtMs: 1 });
});

test('invalid attempt throws RangeError', () => {
  for (const attempt of [-1, 0.5, 1.5, Number.MAX_SAFE_INTEGER + 2, NaN, Infinity, '3', null, undefined]) {
    assert.throws(() => scheduleRetry({ attempt, baseMs: 1, maxMs: 10 }), RangeError, `attempt=${String(attempt)}`);
  }
});

test('invalid numeric fields throw RangeError', () => {
  const bad = [-1, -0.5, NaN, Infinity, -Infinity, '10', null];
  for (const value of bad) {
    assert.throws(() => scheduleRetry({ attempt: 0, baseMs: value, maxMs: 10 }), RangeError, `baseMs=${String(value)}`);
    assert.throws(() => scheduleRetry({ attempt: 0, baseMs: 1, maxMs: value }), RangeError, `maxMs=${String(value)}`);
    assert.throws(() => scheduleRetry({ attempt: 0, baseMs: 1, maxMs: 10, retryAfterMs: value }), RangeError, `retryAfterMs=${String(value)}`);
    assert.throws(() => scheduleRetry({ attempt: 0, baseMs: 1, maxMs: 10, nowMs: value }), RangeError, `nowMs=${String(value)}`);
  }
});

test('explicit undefined retryAfterMs/nowMs default to zero', () => {
  assert.deepEqual(scheduleRetry({ attempt: 1, baseMs: 10, maxMs: 100, retryAfterMs: undefined, nowMs: undefined }), { delayMs: 20, retryAtMs: 20 });
});

test('maxMs < baseMs throws RangeError', () => {
  assert.throws(() => scheduleRetry({ attempt: 0, baseMs: 100, maxMs: 99 }), RangeError);
});

test('input object is preserved (not mutated)', () => {
  const input = { attempt: 3, baseMs: 100, maxMs: 1000, retryAfterMs: 5, nowMs: 42 };
  const snapshot = { ...input };
  scheduleRetry(input);
  assert.deepEqual(input, snapshot);
});
