import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeWindows } from "./solution.mjs";

test("empty input returns empty array", () => {
  const out = mergeWindows([]);
  assert.deepEqual(out, []);
  assert.ok(Array.isArray(out));
});

test("merges overlapping windows", () => {
  assert.deepEqual(mergeWindows([[1, 3], [2, 5]]), [[1, 5]]);
});

test("merges touching closed windows", () => {
  assert.deepEqual(mergeWindows([[1, 2], [2, 3]]), [[1, 3]]);
});

test("keeps disjoint windows separate", () => {
  assert.deepEqual(mergeWindows([[1, 2], [3, 4]]), [[1, 2], [3, 4]]);
});

test("handles unsorted input", () => {
  assert.deepEqual(mergeWindows([[5, 6], [1, 2], [2, 4]]), [[1, 4], [5, 6]]);
});

test("handles negative windows", () => {
  assert.deepEqual(mergeWindows([[-5, -3], [-4, -1]]), [[-5, -1]]);
  assert.deepEqual(mergeWindows([[-10, -5], [-4, 0]]), [[-10, -5], [-4, 0]]);
});

test("handles zero-width windows", () => {
  assert.deepEqual(mergeWindows([[2, 2], [2, 3]]), [[2, 3]]);
  assert.deepEqual(mergeWindows([[2, 2], [3, 3]]), [[2, 2], [3, 3]]);
  assert.deepEqual(mergeWindows([[0, 0]]), [[0, 0]]);
});

test("handles containment", () => {
  assert.deepEqual(mergeWindows([[1, 10], [2, 3]]), [[1, 10]]);
});

test("handles duplicates", () => {
  assert.deepEqual(mergeWindows([[1, 2], [1, 2]]), [[1, 2]]);
});

test("returns fresh arrays, does not alias input nested arrays", () => {
  const input = [[1, 2], [2, 3]];
  const out = mergeWindows(input);
  assert.notEqual(out, input);
  for (const o of out) {
    assert.ok(!input.includes(o), "output nested array must not be an input nested array");
  }
});

test("preserves original input order and contents (no mutation)", () => {
  const input = [[5, 6], [1, 2], [2, 4]];
  const snapshot = input.map((w) => [...w]);
  mergeWindows(input);
  assert.deepEqual(input, snapshot);
});

test("mutating output does not affect input", () => {
  const input = [[1, 2], [2, 3]];
  const out = mergeWindows(input);
  out[0][0] = 999;
  out[0][1] = 999;
  assert.deepEqual(input, [[1, 2], [2, 3]]);
});

test("mutating input after call does not affect output", () => {
  const input = [[1, 2], [2, 3]];
  const out = mergeWindows(input);
  input[0][0] = 999;
  assert.deepEqual(out, [[1, 3]]);
});

test("throws TypeError for non-array input", () => {
  for (const bad of [null, undefined, "nope", 42, { 0: [1, 2] }, () => {}]) {
    assert.throws(() => mergeWindows(bad), TypeError);
  }
});

test("throws TypeError for malformed nested entries", () => {
  const bads = [
    [1, 2],              // entry is a number
    [[1]],               // wrong length
    [[1, 2, 3]],         // wrong length
    [["1", 2]],          // non-number
    [[1, "2"]],          // non-number
    [[NaN, 2]],          // not finite
    [[1, Infinity]],     // not finite
    [[-Infinity, 1]],    // not finite
    [[1, 0]],            // start > end
    [null],              // null entry
    [undefined],         // undefined entry
    [Symbol("x")],       // symbol entry
  ];
  for (const bad of bads) {
    assert.throws(() => mergeWindows(bad), TypeError, `expected TypeError for ${JSON.stringify(bad)}`);
  }
});

test("throws TypeError even when only one entry is invalid", () => {
  assert.throws(() => mergeWindows([[1, 2], [3]]), TypeError);
  assert.throws(() => mergeWindows([[1, 2], [NaN, 5]]), TypeError);
});
