/** Time of day from the snapshot only: isDay, sunrise, sunset. No solar-position maths, no extra call. */
import { smoothstep } from "./prng.ts";

const TWILIGHT_MS = 30 * 60_000;
const DAY_MS = 86_400_000;

/** 1 = day, 0 = night, crossfading over +-30 min around sunrise and sunset. Falls back to isDay when the times are missing. */
export function dayWeight(nowMs: number, sunriseIso: string | undefined, sunsetIso: string | undefined, isDay: boolean): number {
  return dayWeightMs(nowMs, sunriseIso ? Date.parse(sunriseIso) : NaN, sunsetIso ? Date.parse(sunsetIso) : NaN, isDay);
}

/** Same as dayWeight with the times already parsed (no parsing per frame). */
export function dayWeightMs(nowMs: number, sr: number, ss: number, isDay: boolean): number {
  if (!Number.isFinite(sr) || !Number.isFinite(ss)) return isDay ? 1 : 0;
  // Snapshots refresh often, but never trust a stale date: slide both times by whole days to sit around now.
  const shift = Math.round((nowMs - (sr + ss) / 2) / DAY_MS) * DAY_MS;
  const rise = sr + shift;
  let set = ss + shift;
  if (set < rise) set += DAY_MS;
  const up = smoothstep((nowMs - (rise - TWILIGHT_MS)) / (2 * TWILIGHT_MS));
  const down = 1 - smoothstep((nowMs - (set - TWILIGHT_MS)) / (2 * TWILIGHT_MS));
  // Before sunrise `down` is 1 and `up` is 0; after sunset `up` is 1 and `down` is 0; midday both 1.
  return up * down;
}
