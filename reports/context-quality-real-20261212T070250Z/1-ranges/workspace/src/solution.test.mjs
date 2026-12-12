import assert from 'assert';
import { mergeWindows } from './solution.mjs';

function deepEqual(a, b) {
  try {
    assert.deepStrictEqual(a, b);
    return true;
  } catch (e) {
    return false;
  }
}

function runTest(name, fn) {
  try {
    fn();
    console.log(`✓ ${name}`);
  } catch (e) {
    console.error(`✗ ${name}`);
    console.error(e);
    process.exit(1);
  }
}

// Test 1: Empty input
runTest('Empty input returns empty array', () => {
  const input = [];
  const output = mergeWindows(input);
  assert.deepStrictEqual(output, []);
});

// Test 2: Non-overlapping windows sorted
runTest('Non-overlapping windows sorted', () => {
  const input = [[5, 10], [1, 2], [3, 4]];
  const output = mergeWindows(input);
  assert.deepStrictEqual(output, [[1, 2], [3, 4], [5, 10]]);
});

// Test 3: Overlapping windows merged
runTest('Overlapping windows merged', () => {
  const input = [[1, 5], [4, 10], [12, 15]];
  const output = mergeWindows(input);
  assert.deepStrictEqual(output, [[1, 10], [12, 15]]);
});

// Test 4: Touching windows merged
runTest('Touching windows merged', () => {
  const input = [[1, 5], [5, 10], [10, 12]];
  const output = mergeWindows(input);
  assert.deepStrictEqual(output, [[1, 12]]);
});

// Test 5: Zero-width windows
runTest('Zero-width windows handled', () => {
  const input = [[3, 3], [2, 4], [5, 5]];
  const output = mergeWindows(input);
  assert.deepStrictEqual(output, [[2, 4], [5, 5]]);
});

// Test 6: Negative windows
runTest('Negative windows merged', () => {
  const input = [[-10, -5], [-7, -3], [0, 2]];
  const output = mergeWindows(input);
  assert.deepStrictEqual(output, [[-10, -3], [0, 2]]);
});

// Test 7: Input validation - non-array
runTest('Invalid input throws TypeError (non-array)', () => {
  assert.throws(() => mergeWindows(null), TypeError);
});

// Test 8: Input validation - element not array
runTest('Invalid input throws TypeError (element not array)', () => {
  assert.throws(() => mergeWindows([1, 2]), TypeError);
});

// Test 9: Input validation - wrong length
runTest('Invalid input throws TypeError (wrong length)', () => {
  assert.throws(() => mergeWindows([[1, 2, 3]]), TypeError);
});

// Test 10: Input validation - non-finite
runTest('Invalid input throws TypeError (non-finite)', () => {
  assert.throws(() => mergeWindows([[Infinity, 5]]), TypeError);
});

// Test 11: Input validation - start > end
runTest('Invalid input throws TypeError (start > end)', () => {
  assert.throws(() => mergeWindows([[5, 1]]), TypeError);
});

// Test 12: Original input not mutated
runTest('Original input not mutated', () => {
  const input = [[1, 3], [2, 4]];
  const copy = JSON.parse(JSON.stringify(input));
  mergeWindows(input);
  assert.deepStrictEqual(input, copy);
});

// Test 13: Returned arrays are new objects
runTest('Returned arrays are new objects', () => {
  const input = [[1, 3], [2, 4]];
  const output = mergeWindows(input);
  assert.notStrictEqual(output[0], input[0]);
  assert.notStrictEqual(output[1], input[1]);
});

console.log('All tests passed');
