import test from "node:test";
import assert from "node:assert/strict";
import { scheduleRetry } from "./solution.mjs";

test("basic exponential growth capped by maxMs", () => {
  assert.deepEqual(scheduleRetry({ attempt: 0, baseMs: 100, maxMs: 1000 }), {
    delayMs: 100,
    retryAtMs: 100,
  });
  assert.deepEqual(scheduleRetry({ attempt: 1, baseMs: 100, maxMs: 1000 }), {
    delayMs: 200,
    retryAtMs: 200,
  });
  assert.deepEqual(scheduleRetry({ attempt: 3, baseMs: 100, maxMs: 1000 }), {
    delayMs: 800,
    retryAtMs: 800,
  });
  assert.deepEqual(scheduleRetry({ attempt: 4, baseMs: 100, maxMs: 1000 }), {
    delayMs: 1000,
    retryAtMs: 1000,
  });
});

test("defaults: retryAfterMs and nowMs default to zero", () => {
  assert.deepEqual(scheduleRetry({ attempt: 2, baseMs: 10, maxMs: 100 }), {
    delayMs: 40,
    retryAtMs: 40,
  });
});

test("zero base remains zero even for huge attempts", () => {
  assert.deepEqual(scheduleRetry({ attempt: 0, baseMs: 0, maxMs: 0 }), {
    delayMs: 0,
    retryAtMs: 0,
  });
  assert.deepEqual(scheduleRetry({ attempt: 1000, baseMs: 0, maxMs: 5000 }), {
    delayMs: 0,
    retryAtMs: 0,
  });
  assert.deepEqual(
    scheduleRetry({ attempt: Number.MAX_SAFE_INTEGER, baseMs: 0, maxMs: 1e6 }),
    { delayMs: 0, retryAtMs: 0 },
  );
});

test("huge attempt does not overflow; caps at maxMs", () => {
  assert.deepEqual(
    scheduleRetry({ attempt: 1000, baseMs: 100, maxMs: 5000 }),
    { delayMs: 5000, retryAtMs: 5000 },
  );
  assert.deepEqual(
    scheduleRetry({ attempt: Number.MAX_SAFE_INTEGER, baseMs: 1, maxMs: 250 }),
    { delayMs: 250, retryAtMs: 250 },
  );
});

test("retryAfterMs is a floor and may exceed maxMs", () => {
  assert.deepEqual(
    scheduleRetry({ attempt: 0, baseMs: 100, maxMs: 1000, retryAfterMs: 50 }),
    { delayMs: 100, retryAtMs: 100 },
  );
  assert.deepEqual(
    scheduleRetry({ attempt: 0, baseMs: 100, maxMs: 1000, retryAfterMs: 1000 }),
    { delayMs: 1000, retryAtMs: 1000 },
  );
  assert.deepEqual(
    scheduleRetry({ attempt: 0, baseMs: 100, maxMs: 1000, retryAfterMs: 9999 }),
    { delayMs: 9999, retryAtMs: 9999 },
  );
});

test("retryAtMs equals nowMs + delayMs", () => {
  assert.deepEqual(
    scheduleRetry({ attempt: 2, baseMs: 10, maxMs: 100, nowMs: 1_700_000_000_000 }),
    { delayMs: 40, retryAtMs: 1_700_000_000_040 },
  );
});

test("input object is preserved (not mutated)", () => {
  const input = { attempt: 3, baseMs: 10, maxMs: 100, retryAfterMs: 5, nowMs: 7 };
  const snapshot = { ...input };
  scheduleRetry(input);
  assert.deepEqual(input, snapshot);
});

test("invalid attempt throws RangeError", () => {
  for (const attempt of [-1, 0.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 2, "3", null, undefined]) {
    assert.throws(
      () => scheduleRetry({ attempt, baseMs: 1, maxMs: 10 }),
      RangeError,
      `attempt=${String(attempt)}`,
    );
  }
});

test("invalid numeric fields throw RangeError", () => {
  const bad = [NaN, Infinity, -Infinity, -1, "10", null];
  for (const value of bad) {
    for (const key of ["baseMs", "maxMs", "retryAfterMs", "nowMs"]) {
      assert.throws(
        () => scheduleRetry({ attempt: 0, baseMs: 1, maxMs: 10, [key]: value }),
        RangeError,
        `${key}=${String(value)}`,
      );
    }
  }
});

test("undefined retryAfterMs/nowMs fall back to zero defaults", () => {
  assert.deepEqual(
    scheduleRetry({ attempt: 1, baseMs: 10, maxMs: 100, retryAfterMs: undefined, nowMs: undefined }),
    { delayMs: 20, retryAtMs: 20 },
  );
});

test("maxMs < baseMs throws RangeError", () => {
  assert.throws(
    () => scheduleRetry({ attempt: 0, baseMs: 100, maxMs: 99 }),
    RangeError,
  );
});

test("maxMs === baseMs is allowed", () => {
  assert.deepEqual(scheduleRetry({ attempt: 5, baseMs: 100, maxMs: 100 }), {
    delayMs: 100,
    retryAtMs: 100,
  });
});
