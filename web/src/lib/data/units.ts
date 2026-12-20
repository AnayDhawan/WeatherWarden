// Temperature storage and display: stored at 0.1 C, shown as whole degrees from the stored C value in one rounding step
// (Fahrenheit is converted from stored C and rounded once, never from an already rounded Celsius value).
export type TempUnit = "C" | "F";

export const kToC = (k: number): number => k - 273.15;
export const cToF = (c: number): number => (c * 9) / 5 + 32;
export const fToC = (f: number): number => ((f - 32) * 5) / 9;

/** Round half away from zero. Never returns -0. The 1e-9 nudge absorbs binary float noise (10.049999999999999). */
export function roundHalfAway(x: number): number {
  if (!Number.isFinite(x)) return x;
  const r = Math.sign(x) * Math.round(Math.abs(x) + 1e-9);
  return r === 0 ? 0 : r;
}

/** Value to store: 0.1 C. */
export function storeTempC(c: number): number {
  if (!Number.isFinite(c)) return c;
  const r = roundHalfAway(c * 10) / 10;
  return r === 0 ? 0 : r;
}

/** Whole-degree number to show, from the stored Celsius value. */
export function tempForDisplay(storedC: number, unit: TempUnit): number {
  return roundHalfAway(unit === "C" ? storedC : cToF(storedC));
}

export function formatTemp(storedC: number, unit: TempUnit): string {
  return `${tempForDisplay(storedC, unit)}°${unit}`;
}
