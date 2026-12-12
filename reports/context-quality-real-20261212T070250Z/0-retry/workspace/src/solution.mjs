export function scheduleRetry({ attempt, baseMs, maxMs, retryAfterMs = 0, nowMs = 0 }) {
  if (!Number.isSafeInteger(attempt) || attempt < 0) {
    throw new RangeError("attempt must be a nonnegative safe integer");
  }
  for (const [name, value] of [
    ["baseMs", baseMs],
    ["maxMs", maxMs],
    ["retryAfterMs", retryAfterMs],
    ["nowMs", nowMs],
  ]) {
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
      throw new RangeError(`${name} must be a finite nonnegative number`);
    }
  }
  if (maxMs < baseMs) {
    throw new RangeError("maxMs must be >= baseMs");
  }

  // Capped exponential: min(maxMs, baseMs * 2**attempt).
  // Zero base stays zero even for huge attempts (0 * Infinity would be NaN).
  // Overflow of baseMs * 2**attempt to Infinity is harmless because min() caps it.
  let delayMs;
  if (baseMs === 0) {
    delayMs = 0;
  } else {
    delayMs = Math.min(maxMs, baseMs * 2 ** attempt);
  }

  // Server retryAfterMs is a floor and may exceed maxMs.
  delayMs = Math.max(delayMs, retryAfterMs);

  return { delayMs, retryAtMs: nowMs + delayMs };
}
