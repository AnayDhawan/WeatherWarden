// Seasons are continuous blend weights: neighbouring profiles crossfade over 14 days (smoothstep) centred on the boundary. A season only changes the look.
// Dates are city-local. Ordinals use a leap-year basis (Jan 1 = 0 ... Dec 31 = 365), so a non-leap year skips 59 and every MM-DD maps to one number.
import type { SeasonLook } from "./types.ts";
import { smoothstep } from "./prng.ts";

export const BLEND_DAYS = 14;
const Y = 366;
const CUM = [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335]; // leap-basis month starts

export function ordinalOfMD(mmdd: string): number {
  const m = /^(\d\d)-(\d\d)$/.exec(mmdd);
  if (!m) throw new Error(`bad MM-DD "${mmdd}"`);
  const mo = Number(m[1]);
  const d = Number(m[2]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) throw new Error(`bad MM-DD "${mmdd}"`);
  return CUM[mo - 1] + d - 1;
}

/** Leap-basis ordinal of a real calendar date. */
export function ordinalOf(_year: number, month: number, day: number): number {
  // CUM is leap-basis, so in a non-leap year Mar 1 is 60 and ordinal 59 (Feb 29) never occurs.
  return CUM[month - 1] + day - 1;
}

const fmtCache = new Map<string, Intl.DateTimeFormat>();
/** City-local calendar date from an instant. */
export function localDate(tz: string, ms: number): { y: number; m: number; d: number } {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" });
    fmtCache.set(tz, f);
  }
  const parts = f.formatToParts(ms);
  let y = 0;
  let m = 0;
  let d = 0;
  for (const p of parts) {
    if (p.type === "year") y = Number(p.value);
    else if (p.type === "month") m = Number(p.value);
    else if (p.type === "day") d = Number(p.value);
  }
  return { y, m, d };
}

type Range = { start: number; end: number };

function ranges(seasons: readonly SeasonLook[]): Range[] {
  return seasons.map((s) => ({ start: ordinalOfMD(s.from), end: ordinalOfMD(s.to) }));
}

const inRange = (o: number, r: Range) => (r.start <= r.end ? o >= r.start && o <= r.end : o >= r.start || o <= r.end);

/** Calendar must cover all 366 leap-basis days exactly once. Returns a list of problems (empty = valid). */
export function validateCalendar(seasons: readonly SeasonLook[]): string[] {
  const problems: string[] = [];
  if (seasons.length === 0) return ["no seasons"];
  let rs: Range[];
  try {
    rs = ranges(seasons);
  } catch (e) {
    return [(e as Error).message];
  }
  for (let o = 0; o < Y; o++) {
    const hit = rs.reduce((n, r) => n + (inRange(o, r) ? 1 : 0), 0);
    if (hit === 0) problems.push(`day ordinal ${o} is not covered`);
    else if (hit > 1) problems.push(`day ordinal ${o} is covered ${hit} times`);
    if (problems.length > 5) break;
  }
  if (seasons.length > 1) {
    for (let i = 0; i < rs.length; i++) {
      const len = rs[i].start <= rs[i].end ? rs[i].end - rs[i].start + 1 : Y - rs[i].start + rs[i].end + 1;
      if (len < BLEND_DAYS) problems.push(`season "${seasons[i].id}" is ${len} days, shorter than the ${BLEND_DAYS}-day blend`);
    }
  }
  return problems;
}

/** Index of the profile whose range holds the ordinal, or -1. */
export function hardIndex(rs: readonly Range[], o: number): number {
  for (let i = 0; i < rs.length; i++) if (inRange(o, rs[i])) return i;
  return -1;
}

/** Blend weights for a local date, summing to 1. Boundary k blends profile k-1 into k over BLEND_DAYS centred on it. */
export function seasonWeights(seasons: readonly SeasonLook[], year: number, month: number, day: number, out: Float32Array | number[]): void {
  const n = seasons.length;
  for (let i = 0; i < n; i++) out[i] = 0;
  if (n === 1) {
    out[0] = 1;
    return;
  }
  const rs = ranges(seasons);
  const o = ordinalOf(year, month, day);
  let hi = hardIndex(rs, o);
  if (hi < 0) hi = 0;
  out[hi] = 1;
  const half = BLEND_DAYS / 2;
  for (let k = 0; k < n; k++) {
    // signed circular distance from the boundary at the start of k
    let t = o - rs[k].start;
    if (t > Y / 2) t -= Y;
    else if (t < -Y / 2) t += Y;
    if (t < -half || t > half) continue;
    const u = smoothstep((t + half) / BLEND_DAYS);
    const prev = (k + n - 1) % n;
    out[prev] = 0;
    out[k] = 0;
    // Any other profile stays 0 because profiles are at least BLEND_DAYS long.
    out[k] = u;
    out[prev] = 1 - u;
    return;
  }
}

/** Seeded per-instance threshold picks a variant from the cumulative season weights (gradual change, never all on one day). */
export function pickIndex(weights: ArrayLike<number>, threshold: number): number {
  let acc = 0;
  const n = weights.length;
  for (let i = 0; i < n; i++) {
    acc += weights[i];
    if (threshold < acc) return i;
  }
  return n - 1;
}
