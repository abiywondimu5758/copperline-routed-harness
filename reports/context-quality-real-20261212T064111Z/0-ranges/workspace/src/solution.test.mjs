import { strict as assert } from "node:assert";
import { mergeWindows } from "./solution.mjs";

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`ok - ${name}`);
  } catch (err) {
    console.error(`FAIL - ${name}`);
    throw err;
  }
}

test("empty input returns empty array", () => {
  assert.deepEqual(mergeWindows([]), []);
});

test("single window returned as fresh array", () => {
  const input = [[1, 2]];
  const out = mergeWindows(input);
  assert.deepEqual(out, [[1, 2]]);
  assert.notEqual(out[0], input[0]);
});

test("overlapping windows merge", () => {
  assert.deepEqual(mergeWindows([[1, 4], [2, 6], [8, 10]]), [[1, 6], [8, 10]]);
});

test("touching closed windows merge", () => {
  assert.deepEqual(mergeWindows([[1, 3], [3, 5]]), [[1, 5]]);
});

test("non-touching windows stay separate", () => {
  assert.deepEqual(mergeWindows([[1, 2], [3, 4]]), [[1, 2], [3, 4]]);
});

test("unsorted input is sorted in output", () => {
  assert.deepEqual(mergeWindows([[5, 7], [1, 2], [2, 6]]), [[1, 7]]);
});

test("negative windows", () => {
  assert.deepEqual(mergeWindows([[-5, -2], [-3, 0], [1, 2]]), [[-5, 0], [1, 2]]);
});

test("zero-width windows", () => {
  assert.deepEqual(mergeWindows([[2, 2], [1, 3]]), [[1, 3]]);
  assert.deepEqual(mergeWindows([[2, 2], [3, 3]]), [[2, 2], [3, 3]]);
});

test("identical windows collapse", () => {
  assert.deepEqual(mergeWindows([[1, 2], [1, 2]]), [[1, 2]]);
});

test("input array is not mutated", () => {
  const input = [[5, 7], [1, 2]];
  const snapshot = input.map((w) => [...w]);
  mergeWindows(input);
  assert.deepEqual(input, snapshot);
});

test("nested input arrays are not aliased or mutated", () => {
  const inner = [1, 5];
  const input = [inner, [2, 3]];
  const out = mergeWindows(input);
  assert.notEqual(out[0], inner);
  assert.deepEqual(inner, [1, 5]);
});

test("throws TypeError for non-array input", () => {
  assert.throws(() => mergeWindows("nope"), TypeError);
  assert.throws(() => mergeWindows(null), TypeError);
  assert.throws(() => mergeWindows(undefined), TypeError);
});

test("throws TypeError for malformed windows", () => {
  assert.throws(() => mergeWindows([[1]]), TypeError);
  assert.throws(() => mergeWindows([[1, 2, 3]]), TypeError);
  assert.throws(() => mergeWindows([["1", 2]]), TypeError);
  assert.throws(() => mergeWindows([[1, "2"]]), TypeError);
  assert.throws(() => mergeWindows([[NaN, 2]]), TypeError);
  assert.throws(() => mergeWindows([[1, Infinity]]), TypeError);
  assert.throws(() => mergeWindows([[2, 1]]), TypeError);
  assert.throws(() => mergeWindows([null]), TypeError);
});

console.log(`\n${passed} tests passed`);
