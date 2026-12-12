export function mergeWindows(windows) {
  // Validate input
  if (!Array.isArray(windows)) {
    throw new TypeError('Input must be an array');
  }
  // Empty input returns empty array
  if (windows.length === 0) {
    return [];
  }
  // Validate each window
  for (const w of windows) {
    if (!Array.isArray(w) || w.length !== 2) {
      throw new TypeError('Each window must be a two-element array');
    }
    const [start, end] = w;
    if (!Number.isFinite(start) || !Number.isFinite(end)) {
      throw new TypeError('Window bounds must be finite numbers');
    }
    if (start > end) {
      throw new TypeError('Window start must be <= end');
    }
  }
  // Clone and sort by start
  const sorted = windows.map(w => [w[0], w[1]]).sort((a, b) => a[0] - b[0]);
  const result = [];
  for (const w of sorted) {
    if (result.length === 0) {
      result.push([w[0], w[1]]);
    } else {
      const last = result[result.length - 1];
      if (w[0] <= last[1]) {
        // Merge overlapping or touching
        last[1] = Math.max(last[1], w[1]);
      } else {
        result.push([w[0], w[1]]);
      }
    }
  }
  return result;
}
