export function scheduleRetry({attempt,baseMs,maxMs,retryAfterMs=0,nowMs=0} = {}) {
  if (attempt === undefined || !Number.isSafeInteger(attempt) || attempt < 0) {
    throw new RangeError('attempt must be a nonnegative safe integer');
  }
  for (const [name, value] of [
    ['baseMs', baseMs],
    ['maxMs', maxMs],
    ['retryAfterMs', retryAfterMs],
    ['nowMs', nowMs],
  ]) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      throw new RangeError(`${name} must be a finite nonnegative number`);
    }
  }
  if (maxMs < baseMs) {
    throw new RangeError('maxMs must be >= baseMs');
  }

  // Capped exponential: min(maxMs, baseMs * 2**attempt), computed without
  // overflowing to Infinity. baseMs === 0 stays 0 for any attempt.
  let delayMs;
  if (baseMs === 0) {
    delayMs = 0;
  } else if (baseMs * 2 ** attempt >= maxMs) {
    delayMs = maxMs;
  } else {
    delayMs = baseMs * 2 ** attempt;
  }

  // Server retryAfterMs is a floor and may exceed maxMs.
  if (retryAfterMs > delayMs) delayMs = retryAfterMs;

  return { delayMs, retryAtMs: nowMs + delayMs };
}
