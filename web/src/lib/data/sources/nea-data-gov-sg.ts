// NEA Singapore via the data.gov.sg v2 real-time APIs. Seven calls per refresh, spaced to stay inside 6 calls per 10 s (no key).
// Ordered by importance so a rate-limit hit late loses wind, not temperature; a 429 stops the run and returns what we have.
// Stamps carry +08:00 and become UTC. Wind is a 10 min mean in knots, rainfall a 5 min total scaled to mm/h, PM2.5 hourly by region.
import { localDate, parseOffsetIso } from "../time";
import type { AdapterResult, CityQuery, FetchContext, Observation, SourceAdapter, Variable } from "../types";
import { getSource } from "../registry/sources";
import { failure, haversineKm, httpGet, KT_TO_KMH, num, obs, parseJson, round, sleep, success } from "./util";

const SOURCE = "nea-data-gov-sg";
export const NEA_BASE = "https://api-open.data.gov.sg/v2/real-time/api";

type StationRef = { id: string; name: string; lat: number; lon: number };
type Reading = { timestamp: string; data: Array<{ stationId: string; value: unknown }> };

type Spec = {
  path: string;
  variable: Variable;
  windowMin: number;
  convert: (v: number) => number;
  /** Expected readingUnit; a different unit means the API changed and the call is rejected. */
  unit: string;
  flags?: string[];
};

const SERIES: Spec[] = [
  { path: "air-temperature", variable: "temp_c", windowMin: 0, convert: (v) => v, unit: "deg C" },
  { path: "relative-humidity", variable: "rh_pct", windowMin: 0, convert: (v) => v, unit: "percentage" },
  { path: "rainfall", variable: "precip_mm_h", windowMin: 5, convert: (v) => round(v * 12, 2), unit: "mm", flags: ["scaled-from-5min-total"] },
  { path: "wind-speed", variable: "wind_kmh", windowMin: 10, convert: (v) => round(v * KT_TO_KMH, 1), unit: "knots" },
  { path: "wind-direction", variable: "wind_dir_deg", windowMin: 10, convert: (v) => v, unit: "degrees" },
];

export function neaUrl(path: string): string {
  return `${NEA_BASE}/${path}`;
}
export const NEA_PM25_URL = neaUrl("pm25");
export const NEA_WBGT_URL = neaUrl("weather?api=wbgt");

export type NeaOptions = { minGapMs?: number };

/** The spacing between calls: the env value when it is a number, else the default. An empty or blank value counts as unset (Number("") is 0, which would turn the spacing off). */
export function neaGapMs(envValue: string | undefined, fallbackMs: number): number {
  const raw = envValue?.trim();
  if (!raw) return fallbackMs;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : fallbackMs;
}

export function createNea(opts: NeaOptions = {}): SourceAdapter {
  return {
    meta: getSource(SOURCE),
    async fetch(city: CityQuery, ctx: FetchContext): Promise<AdapterResult> {
      const key = ctx.env.DATA_GOV_SG_API_KEY;
      const headers: Record<string, string> = key ? { "x-api-key": key } : {};
      // Spacing keeps us inside 6 calls / 10 s (no key) or 12 / 10 s (dev key). WW_NEA_MIN_GAP_MS overrides (tests set 0).
      const gap = neaGapMs(ctx.env.WW_NEA_MIN_GAP_MS, opts.minGapMs ?? (key ? 900 : 1800));
      const observations: Observation[] = [];
      const urls: string[] = [];
      const notes: string[] = [];
      let okCalls = 0;
      let rateLimited = false;
      let first = true;

      async function call(url: string) {
        if (!first) await sleep(gap);
        first = false;
        const r = await httpGet(ctx, url, headers);
        urls.push(r.url);
        if (!r.ok && r.status === 429) rateLimited = true;
        return r;
      }

      const near = (s: StationRef) => haversineKm(city.lat, city.lon, s.lat, s.lon) <= city.radiusKm;

      for (const spec of SERIES) {
        if (rateLimited) {
          notes.push(`${spec.path}: skipped after rate limit`);
          continue;
        }
        const r = await call(neaUrl(spec.path));
        if (!r.ok) {
          notes.push(`${spec.path}: ${r.error}`);
          continue;
        }
        const j = parseJson(r.text);
        const data = j.ok && j.value && typeof j.value === "object" ? (j.value as { data?: Record<string, unknown> }).data : undefined;
        const stations = (data?.stations as Array<{ id: string; name: string; location: { latitude: number; longitude: number } }> | undefined) ?? [];
        const readings = (data?.readings as Reading[] | undefined) ?? [];
        if (!data || data.readingUnit !== spec.unit) {
          notes.push(`${spec.path}: unexpected readingUnit ${String(data?.readingUnit)}`);
          continue;
        }
        const refs = new Map<string, StationRef>(
          stations.map((s) => [s.id, { id: s.id, name: s.name, lat: s.location.latitude, lon: s.location.longitude }])
        );
        let added = 0;
        for (const rd of readings) {
          let validAt: string;
          try {
            validAt = parseOffsetIso(rd.timestamp);
          } catch {
            notes.push(`${spec.path}: bad timestamp ${rd.timestamp}`);
            continue;
          }
          for (const d of rd.data) {
            const st = refs.get(d.stationId);
            const v = num(d.value);
            if (!st || v === null || !near(st)) continue;
            observations.push(
              obs({
                variable: spec.variable,
                value: spec.convert(v),
                validAt,
                windowMin: spec.windowMin,
                source: SOURCE,
                stationId: st.id,
                stationName: st.name,
                lat: st.lat,
                lon: st.lon,
                flags: spec.flags ? [...spec.flags] : [],
              })
            );
            added++;
          }
        }
        if (added > 0) okCalls++;
        else notes.push(`${spec.path}: no readings inside ${city.radiusKm} km`);
      }

      // PM2.5, hourly by region. `date` returns every hour of that day (newest first), which NowCast needs:
      // today, plus yesterday when today has fewer than 12 hours. Region label locations stand in for station positions.
      const sgToday = localDate(ctx.now(), "Asia/Singapore");
      const sgYesterday = localDate(ctx.now().getTime() - 86_400_000, "Asia/Singapore");
      let pmHours = 0;
      for (const date of [sgToday, sgYesterday]) {
        if (rateLimited) {
          notes.push("pm25: skipped after rate limit");
          break;
        }
        if (pmHours >= 12) break;
        const r = await call(`${NEA_PM25_URL}?date=${date}`);
        if (!r.ok) {
          notes.push(`pm25 ${date}: ${r.error}`);
          continue;
        }
        const j = parseJson(r.text);
        const data = j.ok && j.value && typeof j.value === "object" ? (j.value as { data?: Record<string, unknown> }).data : undefined;
        const meta = (data?.regionMetadata as Array<{ name: string; labelLocation: { latitude: number; longitude: number } }> | undefined) ?? [];
        const items = (data?.items as Array<{ timestamp: string; readings?: { pm25_one_hourly?: Record<string, unknown> } }> | undefined) ?? [];
        for (const item of items) {
          const hourly = item.readings?.pm25_one_hourly;
          if (!hourly) continue;
          let validAt: string;
          try {
            validAt = parseOffsetIso(item.timestamp);
          } catch {
            continue;
          }
          let any = false;
          for (const m of meta) {
            const v = num(hourly[m.name]);
            if (v === null || m.name === "national") continue;
            any = true;
            observations.push(
              obs({
                variable: "pm25_ugm3",
                value: v,
                validAt,
                windowMin: 60,
                source: SOURCE,
                stationId: `region:${m.name}`,
                stationName: `NEA ${m.name} region`,
                lat: m.labelLocation.latitude,
                lon: m.labelLocation.longitude,
                flags: ["region-level", "window-end-unverified"],
              })
            );
          }
          if (any) pmHours++;
        }
      }
      if (pmHours > 0) okCalls++;
      else notes.push("pm25: no items");

      // WBGT, 15-minute station data. Validation target for the heat module (P2-07).
      if (!rateLimited) {
        const r = await call(NEA_WBGT_URL);
        if (r.ok) {
          const j = parseJson(r.text);
          const records = (j.ok && j.value && typeof j.value === "object" ? ((j.value as { data?: { records?: unknown[] } }).data?.records ?? []) : []) as Array<{
            datetime: string;
            item?: { readings?: Array<{ station: { id: string; name: string }; location: { latitude: string; longitude: string }; wbgt: string }> };
          }>;
          const rec = records[records.length - 1];
          let added = 0;
          if (rec?.item?.readings) {
            const validAt = parseOffsetIso(rec.datetime);
            for (const rd of rec.item.readings) {
              const v = num(rd.wbgt);
              const lat = num(rd.location.latitude);
              const lon = num(rd.location.longitude);
              if (v === null || lat === null || lon === null) continue;
              observations.push(
                obs({ variable: "wbgt_c", value: v, validAt, windowMin: 0, source: SOURCE, stationId: rd.station.id, stationName: rd.station.name, lat, lon, flags: ["observed-wbgt"] })
              );
              added++;
            }
          }
          if (added > 0) okCalls++;
          else notes.push("wbgt: no readings");
        } else notes.push(`wbgt: ${r.error}`);
      } else notes.push("wbgt: skipped after rate limit");

      if (okCalls === 0) return failure(SOURCE, ctx, notes.join("; ") || "no data", { requestUrls: urls, notes });
      return success(SOURCE, ctx, observations, { requestUrls: urls, notes });
    },
  };
}

export const nea = createNea();
