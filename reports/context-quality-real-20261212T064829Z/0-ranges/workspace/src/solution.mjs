export function mergeWindows(windows) {
  if (!Array.isArray(windows)) {
    throw new TypeError("windows must be an array");
  }
  const sorted = windows.map((w) => {
    if (
      !Array.isArray(w) ||
      w.length !== 2 ||
      typeof w[0] !== "number" ||
      typeof w[1] !== "number" ||
      !Number.isFinite(w[0]) ||
      !Number.isFinite(w[1]) ||
      w[0] > w[1]
    ) {
      throw new TypeError("each window must be [start, end] with finite numbers and start <= end");
    }
    return [w[0], w[1]];
  }).sort((a, b) => a[0] - b[0] || a[1] - b[1]);

  const merged = [];
  for (const [start, end] of sorted) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) {
      if (end > last[1]) last[1] = end;
    } else {
      merged.push([start, end]);
    }
  }
  return merged;
}
