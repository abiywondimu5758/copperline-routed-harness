export function scheduleRetry({ attempt, baseMs, maxMs, retryAfterMs = 0, nowMs = 0 } = {}) {
  if (typeof attempt !== 'number' || !Number.isSafeInteger(attempt) || attempt < 0) {
    throw new RangeError('attempt must be a nonnegative safe integer');
  }
  const numericFields = [
    ['baseMs', baseMs],
    ['maxMs', maxMs],
    ['retryAfterMs', retryAfterMs],
    ['nowMs', nowMs],
  ];
  for (const [name, value] of numericFields) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      throw new RangeError(`${name} must be a finite nonnegative number`);
    }
  }
  if (maxMs < baseMs) {
    throw new RangeError('maxMs must be >= baseMs');
  }

  let delayMs;
  if (baseMs === 0) {
    // Zero base stays zero even for huge attempts (avoids 0 * Infinity = NaN).
    delayMs = 0;
  } else {
    // 2 ** attempt may become Infinity for very large attempts;
    // min(maxMs, Infinity) correctly caps at maxMs without overflow.
    delayMs = Math.min(maxMs, baseMs * 2 ** attempt);
  }
  // Server retryAfterMs is a floor and may exceed maxMs.
  if (retryAfterMs > delayMs) delayMs = retryAfterMs;

  return { delayMs, retryAtMs: nowMs + delayMs };
}
