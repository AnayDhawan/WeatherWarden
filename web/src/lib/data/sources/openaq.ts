// OpenAQ v3, official monitors only. Keyed: OPENAQ_API_KEY (header X-API-Key). GET /v3/locations, then /latest for the nearest few;
// sensor ids map to parameters through the locations response. Locations with redistributionAllowed=false are dropped and counted in notes.
// Only ug/m3 values are used. Budget: 1 + MAX_LOCATIONS calls per refresh.
import type { AdapterResult, CityQuery, FetchContext, Observation, SourceAdapter, Variable } from "../types";
import { getSource } from "../registry/sources";
import { failure, haversineKm, httpGet, num, obs, parseJson, skipped, success } from "./util";

const SOURCE = "openaq";
export const OPENAQ_BASE = "https://api.openaq.org/v3";
export const MAX_LOCATIONS = 6;
const MAX_RADIUS_M = 25_000;

const PARAM_VARIABLE: Record<string, Variable> = {
  pm25: "pm25_ugm3",
  pm10: "pm10_ugm3",
  o3: "o3_ugm3",
  no2: "no2_ugm3",
  so2: "so2_ugm3",
};

export function locationsUrl(city: CityQuery): string {
  const q = new URLSearchParams({
    coordinates: `${city.lat},${city.lon}`,
    radius: String(Math.min(MAX_RADIUS_M, Math.round(city.radiusKm * 1000))),
    monitor: "true",
    limit: "50",
  });
  return `${OPENAQ_BASE}/locations?${q.toString()}`;
}
export function latestUrl(locationId: number): string {
  return `${OPENAQ_BASE}/locations/${locationId}/latest?limit=100`;
}

type Sensor = { id: number; parameter?: { name?: string; units?: string } };
type Location = {
  id: number;
  name?: string | null;
  coordinates?: { latitude: number; longitude: number };
  sensors?: Sensor[];
  licenses?: Array<{ id?: number; name?: string; redistributionAllowed?: boolean; commercialUseAllowed?: boolean }> | null;
  isMonitor?: boolean;
  /** When the location last reported (live responses carry it; an old monitor shows a date years back). */
  datetimeLast?: { utc?: string } | null;
};
type Latest = { datetime?: { utc?: string }; value?: unknown; sensorsId?: number; locationsId?: number };

/** `now` given: a location whose last reading is older than the source's stale limit is skipped (live 2026-12-23: 1 of 39 Mumbai monitors had reported within 3 h, and the nearest six included ones silent for months). */
export function pickLocations(rows: unknown, city: CityQuery, now?: Date): { picked: Location[]; dropped: number; silent: number } {
  const all = ((rows as { results?: Location[] })?.results ?? []).filter((l) => l.coordinates && typeof l.id === "number");
  const limitMs = getSource(SOURCE).staleAfterMin * 60_000;
  const list = all.filter((l) => {
    const last = l.datetimeLast?.utc;
    return !now || !last || Number.isNaN(Date.parse(last)) || now.getTime() - Date.parse(last) <= limitMs;
  });
  const silent = all.length - list.length;
  let dropped = 0;
  const allowed = list.filter((l) => {
    const bad = (l.licenses ?? []).some((x) => x.redistributionAllowed === false);
    if (bad) dropped++;
    return !bad;
  });
  allowed.sort(
    (a, b) =>
      haversineKm(city.lat, city.lon, a.coordinates!.latitude, a.coordinates!.longitude) -
      haversineKm(city.lat, city.lon, b.coordinates!.latitude, b.coordinates!.longitude)
  );
  return { picked: allowed.slice(0, MAX_LOCATIONS), dropped, silent };
}

export function parseLatest(loc: Location, body: unknown): Observation[] {
  const sensors = new Map((loc.sensors ?? []).map((s) => [s.id, s]));
  const out: Observation[] = [];
  for (const r of ((body as { results?: Latest[] })?.results ?? [])) {
    const s = r.sensorsId !== undefined ? sensors.get(r.sensorsId) : undefined;
    const name = s?.parameter?.name?.toLowerCase();
    const variable = name ? PARAM_VARIABLE[name] : undefined;
    const units = s?.parameter?.units ?? "";
    if (!variable || !/^(µg|μg|ug)\/m(³|3)$/.test(units)) continue;
    const v = num(r.value);
    const utc = r.datetime?.utc;
    if (v === null || !utc || Number.isNaN(Date.parse(utc)) || !loc.coordinates) continue;
    out.push(
      obs({
        variable,
        value: v,
        validAt: new Date(utc).toISOString(),
        windowMin: 60,
        source: SOURCE,
        stationId: `openaq:${loc.id}`,
        stationName: loc.name ?? undefined,
        lat: loc.coordinates.latitude,
        lon: loc.coordinates.longitude,
        flags: [],
      })
    );
  }
  return out;
}

export const openaq: SourceAdapter = {
  meta: getSource(SOURCE),
  async fetch(city: CityQuery, ctx: FetchContext): Promise<AdapterResult> {
    const key = ctx.env.OPENAQ_API_KEY;
    if (!key) return skipped(SOURCE, ctx, "OPENAQ_API_KEY");
    const headers = { "X-API-Key": key, Accept: "application/json" };
    const urls: string[] = [];
    const l = await httpGet(ctx, locationsUrl(city), headers);
    urls.push(l.url);
    if (!l.ok) return failure(SOURCE, ctx, `locations: ${l.error}`, { requestUrls: urls });
    const lj = parseJson(l.text);
    if (!lj.ok) return failure(SOURCE, ctx, "locations: invalid JSON", { requestUrls: urls });
    const { picked, dropped, silent } = pickLocations(lj.value, city, ctx.now());
    const notes: string[] = [];
    if (dropped > 0) notes.push(`${dropped} location(s) dropped: licence forbids redistribution`);
    if (silent > 0) notes.push(`${silent} location(s) skipped: no reading in the last ${getSource(SOURCE).staleAfterMin / 60} h`);
    if (picked.length === 0) return failure(SOURCE, ctx, "no usable monitors inside the radius", { requestUrls: urls, notes });
    const observations: Observation[] = [];
    for (const loc of picked) {
      const r = await httpGet(ctx, latestUrl(loc.id), headers);
      urls.push(r.url);
      if (!r.ok) {
        notes.push(`${loc.id}: ${r.error}`);
        continue;
      }
      const j = parseJson(r.text);
      if (j.ok) observations.push(...parseLatest(loc, j.value));
    }
    if (observations.length === 0) return failure(SOURCE, ctx, "no ug/m3 values from the nearest monitors", { requestUrls: urls, notes });
    return success(SOURCE, ctx, observations, { requestUrls: urls, notes });
  },
};
