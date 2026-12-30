// Pure helpers that turn a CitySnapshot into what a city page may honestly show. No I/O, safe in client code.
import usTable from "../aqi/tables/us-aqi-2024-05.json";
import { wmoToCondition } from "../data/wmo";
import type { CitySnapshot, Provenance, SceneCondition } from "../data/types";

/** Same limits as the snapshot service: fresh for 10 min, served stale up to 60 min, then "no live data". */
export const FRESH_MIN = 10;
export const STALE_LIMIT_MIN = 60;

export type Freshness = { state: "fresh" | "stale" | "no-live-data"; ageMin: number };

/** How old the snapshot is at `clock`, and what that means for showing its numbers. */
export function freshness(s: CitySnapshot, clock: string): Freshness {
  const ageMin = Math.max(0, (Date.parse(clock) - Date.parse(s.generatedAt)) / 60_000);
  if (ageMin > STALE_LIMIT_MIN) return { state: "no-live-data", ageMin };
  return { state: ageMin > FRESH_MIN ? "stale" : "fresh", ageMin };
}

/** Sources that were tried and failed. A keyed source skipped for want of a key is not a failure. */
export function failedSources(p: readonly Provenance[]): Provenance[] {
  return p.filter((x) => !x.ok && !/skipped/i.test(x.note ?? ""));
}

/** What is missing from an otherwise good snapshot. Empty means nothing is missing. */
export function missingParts(s: CitySnapshot): string[] {
  const out: string[] = [];
  if (s.aq.kind === "none") out.push("no air quality");
  if (!s.wbgt) out.push("no heat estimate");
  const down = failedSources(s.provenance).length;
  if (down > 0) out.push(`${down} source${down === 1 ? "" : "s"} down`);
  return out;
}

/** Observed when the "now" temperature is a station median, modelled when the model filled the gap. */
export function tempKind(s: CitySnapshot): "observed" | "modelled" {
  return s.now.temp.method.startsWith("obs-") ? "observed" : "modelled";
}

/** US AQI band name to the badge level 1 to 6, in the order of the EPA table. Unknown band: null. */
export function usAqiLevel(band: string): 1 | 2 | 3 | 4 | 5 | 6 | null {
  const i = usTable.categories.findIndex((c) => c.name.toLowerCase() === band.toLowerCase());
  return i < 0 ? null : ((i + 1) as 1 | 2 | 3 | 4 | 5 | 6);
}

export type ConditionIcon =
  | "thunderstorm"
  | "snow"
  | "sleet"
  | "heavy-rain"
  | "drizzle"
  | "rain"
  | "fog"
  | "clear-day"
  | "clear-night"
  | "partly-cloudy-day"
  | "partly-cloudy-night"
  | "cloudy"
  | "overcast";

/** The brand weather icon for a condition. */
export function conditionIcon(c: SceneCondition, isDay: boolean): ConditionIcon {
  if (c.storm) return "thunderstorm";
  if (c.precip === "snow") return "snow";
  if (c.precip === "sleet") return "sleet";
  if (c.precip === "rain") return c.intensity === 3 ? "heavy-rain" : c.intensity === 1 ? "drizzle" : "rain";
  if (c.fog) return "fog";
  if (c.sky === "clear") return isDay ? "clear-day" : "clear-night";
  if (c.sky === "partly") return isDay ? "partly-cloudy-day" : "partly-cloudy-night";
  return c.sky;
}

export function codeIcon(code: number, isDay: boolean): ConditionIcon {
  return conditionIcon(wmoToCondition(code), isDay);
}

/** "14:00" in the city's time zone. */
export function cityHour(iso: string, tz: string): string {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz }).format(new Date(iso));
}

/** "Thu 27" for a city-local YYYY-MM-DD date. */
export function cityDay(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", timeZone: "UTC" }).format(d);
}

export type TempStep = 1 | 2 | 3 | 4 | 5 | 6;
export const TEMP_WORDS: Record<TempStep, string> = { 1: "cold", 2: "cool", 3: "mild", 4: "warm", 5: "hot", 6: "extreme" };

/** Step 1 (cold) to 6 (extreme) of the temperature colour ramp (--ww-temp-N) for degrees C. Colour only: the number is always shown as well. */
export function tempStep(c: number): TempStep {
  if (c < 5) return 1;
  if (c < 15) return 2;
  if (c < 23) return 3;
  if (c < 30) return 4;
  if (c < 37) return 5;
  return 6;
}

/** "90 min", "5 h" or "34 days" for an age in milliseconds. */
export function ageWords(ms: number): string {
  const min = Math.max(0, ms) / 60_000;
  if (min < 120) return `${Math.round(min)} min`;
  const h = min / 60;
  if (h < 48) return `${Math.round(h)} h`;
  const d = Math.round(h / 24);
  return `${d} days`;
}

/** The eight compass points for a wind direction in degrees (the direction the wind comes from). */
export function compass(deg: number): string {
  return ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

/** Milliseconds from an ISO time to the real clock now (a recording's age, whatever the page clock says). */
export function msSince(iso: string): number {
  return Date.now() - Date.parse(iso);
}
