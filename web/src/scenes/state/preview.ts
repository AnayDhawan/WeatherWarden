// Preview mode: /scenes?city=mumbai&state=rain-heavy&time=night&wind=gale&season=monsoon (or &date=2026-07-15).
// Always labelled preview, never live. Snow in Dubai is allowed here.
import { WIND_BAND_NAMES } from "./mapping.ts";
import { mockSnapshot, PREVIEW_STATES, type PreviewState } from "./mock.ts";
import { ordinalOfMD } from "../engine/season.ts";
import type { SceneConfig } from "../engine/types.ts";
import type { CitySnapshot } from "../../lib/data/types.ts";
import { LOOKS, type LookName } from "../../lib/sky/looks.ts";

export type PreviewParams = { state: PreviewState; time: "day" | "night"; wind?: "calm" | "breeze" | "windy" | "gale"; season?: string; date?: string };

const WIND_KMH = { calm: 4, breeze: 18, windy: 32, gale: 55 } as const;

export function parsePreview(q: Record<string, string | string[] | undefined>): PreviewParams {
  const one = (k: string) => {
    const v = q[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const st = one("state") as PreviewState | undefined;
  const wind = one("wind");
  const time = one("time");
  const date = one("date");
  return {
    state: st && (PREVIEW_STATES as readonly string[]).includes(st) ? st : "clear",
    time: time === "night" ? "night" : "day",
    wind: wind && (WIND_BAND_NAMES as readonly string[]).includes(wind) ? (wind as PreviewParams["wind"]) : undefined,
    season: one("season"),
    date: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined,
  };
}

/** Mid-date (MM-DD) of a named season profile, or undefined. */
export function seasonMidDate(cfg: SceneConfig, id: string, year = 2026): { y: number; m: number; d: number } | undefined {
  const s = cfg.seasons.find((x) => x.id === id);
  if (!s) return undefined;
  const a = ordinalOfMD(s.from);
  let b = ordinalOfMD(s.to);
  if (b < a) b += 366;
  const mid = Math.floor((a + b) / 2) % 366;
  const CUM = [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];
  let m = 11;
  while (CUM[m] > mid) m--;
  return { y: year, m: m + 1, d: mid - CUM[m] + 1 };
}

export function previewDate(cfg: SceneConfig, p: PreviewParams): { y: number; m: number; d: number } | undefined {
  if (p.date) {
    const [y, m, d] = p.date.split("-").map(Number);
    return { y, m, d };
  }
  if (p.season) return seasonMidDate(cfg, p.season);
  return undefined;
}

export function previewSnapshot(cfg: SceneConfig, p: PreviewParams, nowMs: number): CitySnapshot {
  return mockSnapshot({
    state: p.state,
    isDay: p.time === "day",
    windKmh: p.wind ? WIND_KMH[p.wind] : undefined,
    nowMs,
    city: cfg.id,
    tz: cfg.tz,
  });
}

/** Preview parameters of a drawn scene: `time=night|dawn|day|dusk` forces a look, `at=<ISO UTC instant>` lights the scene as the sun is at that moment. */
export type DrawnPreviewParams = { look?: LookName; at?: string };

export function parseDrawnPreview(q: Record<string, string | string[] | undefined>): DrawnPreviewParams {
  const one = (k: string) => {
    const v = q[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const time = one("time");
  const at = one("at");
  return {
    look: time && (LOOKS as readonly string[]).includes(time) ? (time as LookName) : undefined,
    at: at && /^\d{4}-\d{2}-\d{2}T/.test(at) && !Number.isNaN(Date.parse(at)) ? new Date(at).toISOString() : undefined,
  };
}
