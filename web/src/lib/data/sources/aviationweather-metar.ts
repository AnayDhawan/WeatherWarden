// AviationWeather.gov METAR: one request for all of a city's ICAO ids, last 3 hours. Temperatures are whole degrees unless the report
// has a T-group (flag precision-1c). Wind is knots (km/h = kt x 1.852), "VRB" direction is dropped. Pressure is QNH, so it is not used.
import type { AdapterResult, CityQuery, FetchContext, Observation, SourceAdapter } from "../types";
import { getSource } from "../registry/sources";
import { failure, httpGet, KT_TO_KMH, num, obs, parseJson, round, success } from "./util";
import { METAR_STATIONS } from "./stations";

const SOURCE = "aviationweather-metar";
export const METAR_BASE = "https://aviationweather.gov/api/data/metar";

export function metarUrl(ids: string[]): string {
  return `${METAR_BASE}?ids=${ids.join(",")}&format=json&hours=3`;
}

type Metar = {
  icaoId?: string;
  obsTime?: number;
  temp?: unknown;
  dewp?: unknown;
  wdir?: unknown;
  wspd?: unknown;
  wgst?: unknown;
  lat?: number;
  lon?: number;
  elev?: number;
  name?: string;
  rawOb?: string;
};

export function parseMetar(rows: unknown): Observation[] {
  if (!Array.isArray(rows)) return [];
  const out: Observation[] = [];
  for (const r of rows as Metar[]) {
    const t = num(r.obsTime);
    if (!r.icaoId || t === null || typeof r.lat !== "number" || typeof r.lon !== "number") continue;
    const validAt = new Date(t * 1000).toISOString();
    const base = { source: SOURCE, stationId: r.icaoId, stationName: r.name, lat: r.lat, lon: r.lon, elevM: r.elev, validAt };
    const hasT = /\bT[01]\d{3}[01]\d{3}\b/.test(r.rawOb ?? "");
    const temp = num(r.temp);
    if (temp !== null) out.push(obs({ ...base, variable: "temp_c", value: temp, windowMin: 0, flags: hasT ? [] : ["precision-1c"] }));
    const dew = num(r.dewp);
    if (dew !== null) out.push(obs({ ...base, variable: "dewpoint_c", value: dew, windowMin: 0, flags: hasT ? [] : ["precision-1c"] }));
    const dir = num(r.wdir);
    if (dir !== null) out.push(obs({ ...base, variable: "wind_dir_deg", value: dir, windowMin: 10 }));
    const spd = num(r.wspd);
    if (spd !== null) out.push(obs({ ...base, variable: "wind_kmh", value: round(spd * KT_TO_KMH, 1), windowMin: 10 }));
    const gst = num(r.wgst);
    if (gst !== null) out.push(obs({ ...base, variable: "gust_kmh", value: round(gst * KT_TO_KMH, 1), windowMin: 0 }));
  }
  return out;
}

export const aviationWeatherMetar: SourceAdapter = {
  meta: getSource(SOURCE),
  async fetch(city: CityQuery, ctx: FetchContext): Promise<AdapterResult> {
    const ids = METAR_STATIONS[city.slug] ?? [];
    if (ids.length === 0) return failure(SOURCE, ctx, "no METAR stations configured for this city");
    const r = await httpGet(ctx, metarUrl(ids), { "User-Agent": "weatherwarden/0.1 (non-commercial; weather-warden.vercel.app)" });
    if (!r.ok) return failure(SOURCE, ctx, r.error, { requestUrls: [r.url] });
    const j = parseJson(r.text);
    if (!j.ok) return failure(SOURCE, ctx, "invalid JSON", { requestUrls: [r.url] });
    const observations = parseMetar(j.value);
    if (observations.length === 0) return failure(SOURCE, ctx, "no METAR values", { requestUrls: [r.url] });
    const got = new Set(observations.map((o) => o.stationId));
    const notes = ids.filter((id) => !got.has(id)).map((id) => `${id}: no report in the last 3 h`);
    return success(SOURCE, ctx, observations, { requestUrls: [r.url], notes });
  },
};
