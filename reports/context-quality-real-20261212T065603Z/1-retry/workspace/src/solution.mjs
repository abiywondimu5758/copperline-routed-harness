export function scheduleRetry({attempt,baseMs,maxMs,retryAfterMs=0,nowMs=0}) {
 return {delayMs:baseMs*attempt,retryAtMs:nowMs+baseMs*attempt};
}
