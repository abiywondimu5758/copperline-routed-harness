export function scheduleRetry({attempt,baseMs,maxMs,retryAfterMs=0,nowMs=0}) {
  // Validate inputs
  if (!Number.isSafeInteger(attempt) || attempt < 0) {
    throw new RangeError('attempt must be a nonnegative safe integer');
  }
  const finiteNonNeg = (name, value) => {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      throw new RangeError(`${name} must be a finite nonnegative number`);
    }
  };
  finiteNonNeg('baseMs', baseMs);
  finiteNonNeg('maxMs', maxMs);
  finiteNonNeg('retryAfterMs', retryAfterMs);
  finiteNonNeg('nowMs', nowMs);
  if (maxMs < baseMs) {
    throw new RangeError('maxMs must be >= baseMs');
  }
  // Compute exponential delay capped at maxMs, avoiding overflow
  let expDelay;
  if (baseMs === 0) {
    expDelay = 0;
  } else {
    expDelay = baseMs;
    for (let i = 0; i < attempt; i++) {
      if (expDelay > maxMs / 2) {
        expDelay = maxMs;
        break;
      }
      expDelay *= 2;
    }
    if (expDelay > maxMs) expDelay = maxMs;
  }
  const delayMs = Math.max(expDelay, retryAfterMs);
  const retryAtMs = nowMs + delayMs;
  return {delayMs, retryAtMs};
}
