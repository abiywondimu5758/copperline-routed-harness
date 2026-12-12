export function scheduleRetry({attempt,baseMs,maxMs,retryAfterMs=0,nowMs=0}) {
 // Validate inputs
 if (!Number.isSafeInteger(attempt) || attempt < 0) throw new RangeError('attempt must be nonnegative safe integer');
 if (!Number.isFinite(baseMs) || baseMs < 0) throw new RangeError('baseMs must be finite nonnegative');
 if (!Number.isFinite(maxMs) || maxMs < 0) throw new RangeError('maxMs must be finite nonnegative');
 if (maxMs < baseMs) throw new RangeError('maxMs must be >= baseMs');
 if (!Number.isFinite(retryAfterMs) || retryAfterMs < 0) throw new RangeError('retryAfterMs must be finite nonnegative');
 if (!Number.isFinite(nowMs) || nowMs < 0) throw new RangeError('nowMs must be finite nonnegative');
 // Compute exponential delay capped at maxMs
 let expDelay;
 if (baseMs === 0) {
   expDelay = 0;
 } else {
   const exp = Math.pow(2, attempt);
   const raw = baseMs * exp;
   expDelay = raw > maxMs ? maxMs : raw;
 }
 // Apply server retryAfterMs floor, but still cap to maxMs
 const delayMs = Math.min(maxMs, Math.max(expDelay, retryAfterMs));
 const retryAtMs = nowMs + delayMs;
 return {delayMs, retryAtMs};
}
