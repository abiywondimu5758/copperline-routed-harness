import test from "node:test";
import assert from "node:assert/strict";
import { mergeWindows } from "./solution.mjs";

test("empty input returns empty array", () => {
  assert.deepEqual(mergeWindows([]), []);
});

test("single window returns fresh copy", () => {
  const input = [[1, 2]];
  const out = mergeWindows(input);
  assert.deepEqual(out, [[1, 2]]);
  assert.notEqual(out[0], input[0], "must not alias nested input arrays");
});

test("merges overlapping windows", () => {
  assert.deepEqual(mergeWindows([[1, 4], [2, 5]]), [[1, 5]]);
});

test("merges touching closed windows", () => {
  assert.deepEqual(mergeWindows([[1, 3], [3, 5]]), [[1, 5]]);
});

test("does not merge disjoint windows", () => {
  assert.deepEqual(mergeWindows([[1, 2], [3, 4]]), [[1, 2], [3, 4]]);
});

test("sorts unsorted input", () => {
  assert.deepEqual(mergeWindows([[5, 6], [1, 2], [3, 4]]), [[1, 2], [3, 4], [5, 6]]);
});

test("handles negative windows", () => {
  assert.deepEqual(mergeWindows([[-5, -2], [-3, 0]]), [[-5, 0]]);
  assert.deepEqual(mergeWindows([[-10, -9], [-8, -7]]), [[-10, -9], [-8, -7]]);
});

test("handles zero-width windows", () => {
  assert.deepEqual(mergeWindows([[3, 3], [1, 2]]), [[1, 2], [3, 3]]);
  assert.deepEqual(mergeWindows([[1, 3], [3, 3]]), [[1, 3]]);
  assert.deepEqual(mergeWindows([[3, 3], [3, 5]]), [[3, 5]]);
});

test("nested containment", () => {
  assert.deepEqual(mergeWindows([[1, 10], [2, 3], [4, 5]]), [[1, 10]]);
});

test("preserves original input (no mutation)", () => {
  const input = [[5, 6], [1, 4], [2, 3]];
  const snapshot = JSON.parse(JSON.stringify(input));
  mergeWindows(input);
  assert.deepEqual(input, snapshot, "input must be unmodified");
});

test("throws TypeError for non-array input", () => {
  assert.throws(() => mergeWindows(null), TypeError);
  assert.throws(() => mergeWindows("nope"), TypeError);
  assert.throws(() => mergeWindows({ 0: [1, 2] }), TypeError);
  assert.throws(() => mergeWindows(), TypeError);
});

test("throws TypeError for malformed windows", () => {
  assert.throws(() => mergeWindows([[1]]), TypeError);
  assert.throws(() => mergeWindows([[1, 2, 3]]), TypeError);
  assert.throws(() => mergeWindows([1, 2]), TypeError);
  assert.throws(() => mergeWindows([null]), TypeError);
  assert.throws(() => mergeWindows([[1, "2"]]), TypeError);
  assert.throws(() => mergeWindows([["1", 2]]), TypeError);
  assert.throws(() => mergeWindows([[NaN, 2]]), TypeError);
  assert.throws(() => mergeWindows([[1, Infinity]]), TypeError);
  assert.throws(() => mergeWindows([[-Infinity, 1]]), TypeError);
  assert.throws(() => mergeWindows([[2, 1]]), TypeError);
});

test("mixed valid and invalid throws without side effects", () => {
  const input = [[1, 2], [3, 1]];
  assert.throws(() => mergeWindows(input), TypeError);
  assert.deepEqual(input, [[1, 2], [3, 1]]);
});
