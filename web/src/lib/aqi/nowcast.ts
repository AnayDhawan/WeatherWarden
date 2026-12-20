// PM NowCast (EPA TAD "How the NowCast is calculated", AirNow forum "The NowCast for PM2.5 and PM10", read 2026-11-26). Input: up to 12 hourly ug/m3, newest first.
// w = 1 - (max - min) / max floored at 0.5 (w = 1 when max is 0); result = sum(c_i w^i) / sum(w^i) over valid hours; valid when 2 of the last 3 hours are.
// The raw NowCast is not truncated; the AQI input is truncated to 0.1 (PM2.5) or 1 (PM10).
import { isValidConc, truncate } from "./math";

export type NowCastResult = {
  /** Untruncated NowCast concentration, ug/m3. Null when invalid. */
  raw: number | null;
  /** Truncated for AQI use. Null when invalid. */
  concentration: number | null;
  /** Weight factor used, 0.5 to 1. Null when invalid. */
  weight: number | null;
  /** Number of valid hours among the (up to) 12 used. */
  validHours: number;
  reason?: "fewer-than-2-of-last-3-hours" | "no-valid-hours";
};

export function nowcast(hoursNewestFirst: ReadonlyArray<number | null | undefined>, kind: "pm25" | "pm10"): NowCastResult {
  const window = hoursNewestFirst.slice(0, 12);
  const valid: Array<{ i: number; c: number }> = [];
  window.forEach((c, i) => {
    if (isValidConc(c)) valid.push({ i, c });
  });
  const last3Valid = valid.filter((v) => v.i < 3).length;
  if (valid.length === 0) return { raw: null, concentration: null, weight: null, validHours: 0, reason: "no-valid-hours" };
  if (last3Valid < 2) {
    return { raw: null, concentration: null, weight: null, validHours: valid.length, reason: "fewer-than-2-of-last-3-hours" };
  }
  let max = -Infinity;
  let min = Infinity;
  for (const { c } of valid) {
    if (c > max) max = c;
    if (c < min) min = c;
  }
  let w = max > 0 ? 1 - (max - min) / max : 1;
  if (w < 0.5) w = 0.5;
  let num = 0;
  let den = 0;
  for (const { i, c } of valid) {
    const f = Math.pow(w, i);
    num += c * f;
    den += f;
  }
  const raw = num / den;
  return { raw, concentration: truncate(raw, kind === "pm25" ? 1 : 0), weight: w, validHours: valid.length };
}
