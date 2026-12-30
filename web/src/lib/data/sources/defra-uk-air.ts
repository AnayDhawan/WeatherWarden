// Defra UK-AIR (52North SOS REST API, keyless, OGL v3). GET /timeseries?phenomenon=<EEA id>&expanded=true lists every timeseries with position
// and last value; the `near` filter is ignored by the server, so stations are filtered by distance here (coordinates are [lat, lon]).
// One POST /timeseries/getData fetches 24 h for the nearest one. Stamps are epoch ms, hour-ending is inferred (flag `hour-ending-inferred`).
import type { AdapterResult, CityQuery, FetchContext, Observation, SourceAdapter, Variable } from "../types";
import { getSource } from "../registry/sources";
import { failure, haversineKm, httpGet, num, obs, parseJson, success } from "./util";

const SOURCE = "defra-uk-air";
export const DEFRA_BASE = "https://uk-air.defra.gov.uk/sos-ukair/api/v1";
export const DEFRA_CITIES: readonly string[] = ["london"];
const PER_POLLUTANT = 6;
/** UK-AIR is slow and sometimes answers 504 after 30 s. The hourly job has 60 s for 16 cities, so each call gets 12 s and a miss is just a dropped source. */
const DEFRA_TIMEOUT_MS = 12_000;

/** EEA pollutant vocabulary ids used as `phenomenon` by UK-AIR (ids seen on the live API 2026-11-26). */
const PHENOMENA: Array<{ id: string; variable: Variable }> = [
  { id: "6001", variable: "pm25_ugm3" },
  { id: "5", variable: "pm10_ugm3" },
  { id: "8", variable: "no2_ugm3" },
  { id: "7", variable: "o3_ugm3" },
];

export const timeseriesUrl = (phenomenon: string) => `${DEFRA_BASE}/timeseries?phenomenon=${phenomenon}&expanded=true`;
export const getDataUrl = `${DEFRA_BASE}/timeseries/getData`;

type Ts = { id: string; uom?: string; station?: { properties?: { label?: string }; geometry?: { coordinates?: [number, number, ...unknown[]] } } };

export function pickNearest(list: unknown, city: CityQuery): Array<{ id: string; label: string; lat: number; lon: number; km: number }> {
  if (!Array.isArray(list)) return [];
  const out: Array<{ id: string; label: string; lat: number; lon: number; km: number }> = [];
  for (const t of list as Ts[]) {
    const c = t.station?.geometry?.coordinates;
    if (!c || t.uom !== "ug.m-3") continue;
    const [lat, lon] = c;
    if (typeof lat !== "number" || typeof lon !== "number") continue;
    const km = haversineKm(city.lat, city.lon, lat, lon);
    if (km <= city.radiusKm) out.push({ id: String(t.id), label: (t.station?.properties?.label ?? t.id).replace(/-[^-]*\(.*\)$/, ""), lat, lon, km });
  }
  return out.sort((a, b) => a.km - b.km).slice(0, PER_POLLUTANT);
}

export const defraUkAir: SourceAdapter = {
  meta: getSource(SOURCE),
  async fetch(city: CityQuery, ctx: FetchContext): Promise<AdapterResult> {
    if (!DEFRA_CITIES.includes(city.slug)) return failure(SOURCE, ctx, "city not covered by UK-AIR");
    const headers = { "User-Agent": "weatherwarden/0.1 (non-commercial; weather-warden.vercel.app)" };
    const urls: string[] = [];
    const notes: string[] = [];
    const chosen = new Map<string, { variable: Variable; label: string; lat: number; lon: number }>();
    const lists = await Promise.all(PHENOMENA.map(async (p) => ({ p, r: await httpGet(ctx, timeseriesUrl(p.id), headers, DEFRA_TIMEOUT_MS) })));
    for (const { p, r } of lists) {
      urls.push(r.url);
      if (!r.ok) {
        notes.push(`${p.variable}: ${r.error}`);
        continue;
      }
      const j = parseJson(r.text);
      if (!j.ok) {
        notes.push(`${p.variable}: invalid JSON`);
        continue;
      }
      for (const s of pickNearest(j.value, city)) chosen.set(s.id, { variable: p.variable, label: s.label, lat: s.lat, lon: s.lon });
    }
    if (chosen.size === 0) return failure(SOURCE, ctx, notes.join("; ") || "no UK-AIR stations inside the radius", { requestUrls: urls, notes });

    const end = new Date(Math.ceil(ctx.now().getTime() / 3_600_000) * 3_600_000).toISOString().replace(/\.\d{3}Z$/, "Z");
    let res;
    try {
      res = await ctx.fetch(getDataUrl, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ timeseries: [...chosen.keys()], timespan: `PT24H/${end}` }),
        signal: AbortSignal.timeout(DEFRA_TIMEOUT_MS),
        cache: "no-store",
      });
    } catch (e) {
      return failure(SOURCE, ctx, `getData: ${e instanceof Error ? e.message : "fetch failed"}`, { requestUrls: urls, notes });
    }
    urls.push(getDataUrl);
    if (!res.ok) return failure(SOURCE, ctx, `getData: HTTP ${res.status}`, { requestUrls: urls, notes });
    const j = parseJson(await res.text());
    if (!j.ok || typeof j.value !== "object" || j.value === null) return failure(SOURCE, ctx, "getData: invalid JSON", { requestUrls: urls, notes });
    const data = j.value as Record<string, { values?: Array<{ timestamp?: unknown; value?: unknown }> }>;
    const observations: Observation[] = [];
    let noValue = 0;
    for (const [id, meta] of chosen) {
      for (const v of data[id]?.values ?? []) {
        const t = num(v.timestamp);
        const x = num(v.value);
        if (t === null || x === null) continue;
        // UK-AIR writes -99 for "no value" (seen at Marylebone Road PM10, 2026-12-23). A concentration is never negative.
        if (x < 0) {
          noValue += 1;
          continue;
        }
        observations.push(
          obs({
            variable: meta.variable,
            value: x,
            validAt: new Date(t).toISOString(),
            windowMin: 60,
            source: SOURCE,
            stationId: `ukair:${id}`,
            stationName: meta.label,
            lat: meta.lat,
            lon: meta.lon,
            flags: ["hour-ending-inferred"],
          })
        );
      }
    }
    if (noValue > 0) notes.push(`${noValue} hourly values marked no value (-99) skipped`);
    if (observations.length === 0) return failure(SOURCE, ctx, "getData returned no values", { requestUrls: urls, notes });
    return success(SOURCE, ctx, observations, { requestUrls: urls, notes });
  },
};
