// Numeric helpers for the index calculators. Truncate the concentration, round the index to the nearest integer (EPA TAD section IV).
// EPS absorbs binary float noise (0.0779999999 ppm that is really 78 ppb) and is far below any reporting resolution.
const EPS = 1e-7;

/** Truncate a non-negative number to `decimals` places (toward zero). */
export function truncate(x: number, decimals: number): number {
  const s = Math.pow(10, decimals);
  return Math.floor(x * s + EPS) / s;
}

/** Round to the nearest integer, ties up (EPA: "round the index to the nearest integer"). */
export function roundHalfUp(x: number): number {
  return Math.floor(x + 0.5 + EPS);
}

export function isValidConc(x: unknown): x is number {
  return typeof x === "number" && Number.isFinite(x) && x >= 0;
}

export function median(values: readonly number[]): number {
  if (values.length === 0) throw new Error("median of empty list");
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function mean(values: readonly number[]): number {
  if (values.length === 0) throw new Error("mean of empty list");
  return values.reduce((a, b) => a + b, 0) / values.length;
}
