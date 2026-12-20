// Timestamp helpers: every adapter converts source stamps through here and nowhere else. Observation.validAt is the END of the averaging
// window (start = validAt - windowMin, instantaneous = 0). Outputs are UTC ISO strings with milliseconds.
import type { TimestampSemantics } from "./types";

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function fmt(tz: string): Intl.DateTimeFormat {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    fmtCache.set(tz, f);
  }
  return f;
}

export type LocalParts = { year: number; month: number; day: number; hour: number; minute: number; second: number };

function toMs(t: string | number | Date): number {
  const ms = typeof t === "number" ? t : t instanceof Date ? t.getTime() : Date.parse(t);
  if (Number.isNaN(ms)) throw new Error(`invalid instant: ${String(t)}`);
  return ms;
}

/** Wall-clock parts of an instant in a zone. Hour is 0-23 (never 24). */
export function localParts(utc: string | number | Date, tz: string): LocalParts {
  const o: Record<string, number> = {};
  for (const p of fmt(tz).formatToParts(new Date(toMs(utc)))) if (p.type !== "literal") o[p.type] = Number(p.value);
  return { year: o.year, month: o.month, day: o.day, hour: o.hour % 24, minute: o.minute, second: o.second };
}

/** Local calendar date YYYY-MM-DD of an instant in a zone. */
export function localDate(utc: string | number | Date, tz: string): string {
  const p = localParts(utc, tz);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

/** Offset of the zone from UTC at an instant, in minutes (east positive). */
export function utcOffsetMinutes(utc: string | number | Date, tz: string): number {
  const ms = toMs(utc);
  const p = localParts(ms, tz);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUtc - Math.floor(ms / 1000) * 1000) / 60_000);
}

/**
 * Local wall time to UTC. Ambiguous time (fall-back hour): the first occurrence (DST offset).
 * Nonexistent time (spring-forward gap): the pre-gap offset, so it lands after the gap.
 */
export function zonedToUtc(y: number, mo: number, d: number, h: number, mi: number, tz: string, s = 0): string {
  const naive = Date.UTC(y, mo - 1, d, h, mi, s);
  // Offsets a day before and after bracket any transition on this date.
  const offBefore = utcOffsetMinutes(naive - 24 * 3_600_000, tz);
  const offAfter = utcOffsetMinutes(naive + 24 * 3_600_000, tz);
  const candidates = [...new Set([offBefore, offAfter])].map((off) => naive - off * 60_000);
  const valid = candidates.filter((c) => {
    const p = localParts(c, tz);
    return p.year === y && p.month === mo && p.day === d && p.hour === h && p.minute === mi;
  });
  if (valid.length > 0) return new Date(Math.min(...valid)).toISOString();
  // Gap: use the pre-gap offset.
  return new Date(naive - offBefore * 60_000).toISOString();
}

/** UTC start (inclusive) and end (exclusive) of a local calendar day. 23, 24 or 25 hours long. */
export function dayBoundsUtc(y: number, mo: number, d: number, tz: string): { start: string; end: string } {
  const start = zonedToUtc(y, mo, d, 0, 0, tz);
  const next = new Date(Date.UTC(y, mo - 1, d) + 24 * 3_600_000);
  const end = zonedToUtc(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate(), 0, 0, tz);
  return { start, end };
}

/** Parse a stamp that carries an explicit offset ("+08:00", "-05:00" or "Z"). Throws if the offset is missing. */
export function parseOffsetIso(stamp: string): string {
  if (!/(Z|[+-]\d{2}:?\d{2})$/.test(stamp)) throw new Error(`timestamp has no offset: ${stamp}`);
  const ms = Date.parse(stamp);
  if (Number.isNaN(ms)) throw new Error(`invalid timestamp: ${stamp}`);
  return new Date(ms).toISOString();
}

/** DWD POI files: date "dd.mm.yy" and time "HH:MM", both in UTC. */
export function parseDdMmYy(date: string, time: string): string {
  const d = /^(\d{2})\.(\d{2})\.(\d{2})$/.exec(date);
  const t = /^(\d{2}):(\d{2})$/.exec(time);
  if (!d || !t) throw new Error(`invalid DWD date/time: ${date} ${time}`);
  const [day, month, yy, hh, mm] = [d[1], d[2], d[3], t[1], t[2]].map(Number);
  if (hh > 23 || mm > 59 || month < 1 || month > 12 || day < 1 || day > 31) throw new Error(`out of range: ${date} ${time}`);
  return new Date(Date.UTC(2000 + yy, month - 1, day, hh, mm)).toISOString();
}

/** Length of the averaging window a semantics implies, in minutes. */
export function windowMinutes(sem: TimestampSemantics): number {
  switch (sem) {
    case "instant":
      return 0;
    case "hour-ending":
    case "hour-beginning":
    case "backward-avg-1h":
      return 60;
    case "backward-avg-24h":
      return 1440;
  }
}

/** Move a source stamp to the END of its averaging window (see file header). */
export function alignToWindowEnd(stampUtcIso: string, sem: TimestampSemantics): string {
  const ms = toMs(stampUtcIso);
  return new Date(sem === "hour-beginning" ? ms + 60 * 60_000 : ms).toISOString();
}

export function windowStart(validAtUtcIso: string, windowMin: number): string {
  return new Date(toMs(validAtUtcIso) - windowMin * 60_000).toISOString();
}

/** Whole minutes since the window end, never negative. */
export function ageMinutes(validAtUtcIso: string, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - toMs(validAtUtcIso)) / 60_000));
}
