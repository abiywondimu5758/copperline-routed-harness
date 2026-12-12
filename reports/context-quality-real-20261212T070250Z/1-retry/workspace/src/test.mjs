import assert from 'assert';
import { scheduleRetry } from './solution.mjs';

function test(name, fn) {
  try {
    fn();
    console.log(`✓ ${name}`);
  } catch (e) {
    console.error(`✗ ${name}`);
    console.error(e);
    process.exit(1);
  }
}

// Test normal exponential
test('normal exponential', () => {
  const {delayMs, retryAtMs} = scheduleRetry({attempt:3, baseMs:100, maxMs:1000});
  assert.strictEqual(delayMs, 800);
  assert.strictEqual(retryAtMs, 800);
});

// Test maxMs cap
test('maxMs cap', () => {
  const {delayMs} = scheduleRetry({attempt:10, baseMs:100, maxMs:500});
  assert.strictEqual(delayMs, 500);
});

// Test retryAfterMs floor exceeding maxMs
test('retryAfterMs floor > maxMs', () => {
  const {delayMs} = scheduleRetry({attempt:1, baseMs:100, maxMs:1000, retryAfterMs:2000});
  assert.strictEqual(delayMs, 2000);
});

// Test retryAfterMs less than computed
test('retryAfterMs less than computed', () => {
  const {delayMs} = scheduleRetry({attempt:2, baseMs:100, maxMs:1000, retryAfterMs:150});
  assert.strictEqual(delayMs, 400);
});

// Test baseMs zero
test('baseMs zero', () => {
  const {delayMs} = scheduleRetry({attempt:5, baseMs:0, maxMs:1000});
  assert.strictEqual(delayMs, 0);
});

// Test baseMs zero with retryAfterMs
test('baseMs zero with retryAfterMs', () => {
  const {delayMs} = scheduleRetry({attempt:5, baseMs:0, maxMs:1000, retryAfterMs:300});
  assert.strictEqual(delayMs, 300);
});

// Test attempt negative
test('attempt negative throws', () => {
  assert.throws(() => scheduleRetry({attempt:-1, baseMs:100, maxMs:1000}), RangeError);
});

// Test attempt > MAX_SAFE_INTEGER
const bigAttempt = Number.MAX_SAFE_INTEGER + 1;
test('attempt > MAX_SAFE_INTEGER throws', () => {
  assert.throws(() => scheduleRetry({attempt:bigAttempt, baseMs:1, maxMs:1000}), RangeError);
});

// Test baseMs negative
test('baseMs negative throws', () => {
  assert.throws(() => scheduleRetry({attempt:1, baseMs:-10, maxMs:1000}), RangeError);
});

// Test maxMs < baseMs
test('maxMs < baseMs throws', () => {
  assert.throws(() => scheduleRetry({attempt:1, baseMs:200, maxMs:100}), RangeError);
});

// Test non-finite values
test('non-finite values throw', () => {
  assert.throws(() => scheduleRetry({attempt:1, baseMs:Infinity, maxMs:1000}), RangeError);
  assert.throws(() => scheduleRetry({attempt:1, baseMs:100, maxMs:NaN}), RangeError);
});

// Test nowMs default
test('nowMs default', () => {
  const {retryAtMs} = scheduleRetry({attempt:1, baseMs:100, maxMs:1000});
  assert.strictEqual(retryAtMs, 200);
});

// Test nowMs provided
test('nowMs provided', () => {
  const {retryAtMs} = scheduleRetry({attempt:1, baseMs:100, maxMs:1000, nowMs:500});
  assert.strictEqual(retryAtMs, 700);
});

// Test preserve input
test('preserve input', () => {
  const input = {attempt:1, baseMs:100, maxMs:1000};
  const copy = {...input};
  scheduleRetry(input);
  assert.deepStrictEqual(input, copy);
});

console.log('All tests passed');
