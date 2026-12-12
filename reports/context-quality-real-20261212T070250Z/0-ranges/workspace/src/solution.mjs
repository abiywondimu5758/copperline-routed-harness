export function mergeWindows(windows) {
  if (!Array.isArray(windows)) {
    throw new TypeError("windows must be an array");
  }
  for (const w of windows) {
    if (!Array.isArray(w) || w.length !== 2) {
      throw new TypeError("each window must be an array of exactly two elements");
    }
    const [start, end] = w;
    if (typeof start !== "number" || !Number.isFinite(start) ||
        typeof end !== "number" || !Number.isFinite(end)) {
      throw new TypeError("window bounds must be finite numbers");
    }
    if (start > end) {
      throw new TypeError("window start must be <= end");
    }
  }

  const sorted = windows
    .map(([start, end]) => [start, end])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);

  const merged = [];
  for (const [start, end] of sorted) {
    const last = merged[merged.length - 1];
    // Closed intervals: merge when overlapping or touching (start <= last.end).
    if (last && start <= last[1]) {
      if (end > last[1]) last[1] = end;
    } else {
      merged.push([start, end]);
    }
  }
  return merged;
}
