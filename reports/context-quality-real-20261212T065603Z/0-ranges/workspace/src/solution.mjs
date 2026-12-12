export function mergeWindows(windows) {
  if (!Array.isArray(windows)) {
    throw new TypeError("windows must be an array");
  }

  const validated = windows.map((w, i) => {
    if (!Array.isArray(w) || w.length !== 2) {
      throw new TypeError(`windows[${i}] must be an array of exactly two elements`);
    }
    const [start, end] = w;
    if (typeof start !== "number" || !Number.isFinite(start)) {
      throw new TypeError(`windows[${i}][0] must be a finite number`);
    }
    if (typeof end !== "number" || !Number.isFinite(end)) {
      throw new TypeError(`windows[${i}][1] must be a finite number`);
    }
    if (start > end) {
      throw new TypeError(`windows[${i}] must satisfy start <= end`);
    }
    return [start, end];
  });

  const sorted = validated
    .slice()
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);

  const merged = [];
  for (const [start, end] of sorted) {
    const last = merged[merged.length - 1];
    // Closed intervals: touching (start === last.end) or overlapping merges.
    if (last && start <= last[1]) {
      if (end > last[1]) last[1] = end;
    } else {
      merged.push([start, end]);
    }
  }

  return merged;
}
