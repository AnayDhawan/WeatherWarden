// Open-Meteo forecast adapter. Two requests per refresh, kept apart for rate-limit cost: multi-model temperature only (cost = models),
// and best_match with the full variable set + sun times (about 1.4). Output is Observation[] with station id `model:<id>`, flag `forecast` after now.
// best_match duplicates one underlying model, so it is flagged `baseline` and fusion must not count it. Stamps are exact instants; precip, gusts, radiation, UV have windowMin 60.
import { localDate } from "../time";
import type { AdapterResult, CityQuery, FetchContext, Observation, SourceAdapter, Variable } from "../types";
import { getSource } from "../registry/sources";
import { failure, httpGet, num, obs, parseJson, round, success } from "./util";

const SOURCE = "open-meteo-forecast";
export const OM_FORECAST_BASE = "https://api.open-meteo.com/v1/forecast";

/** Model ids accepted by the API on 2026-11-26 (each returned data for Berlin). Order = fusion default. */
export const OM_MODELS = [
  "ecmwf_ifs025",
  "gfs_seamless",
  "icon_seamless",
  "meteofrance_seamless",
  "ukmo_seamless",
  "jma_seamless",
  "gem_seamless",
  "metno_seamless",
] as const;

export const OM_BASELINE_MODEL = "best_match";

const PAST_HOURS = 24; // covers today so the local-day high/low is complete
const FORECAST_HOURS = 72;

type Hourly = { key: string; variable: Variable; windowMin: number; convert?: (v: number) => number };

/** Full variable set requested for the baseline model. Wind speed is km/h, pressure hPa (surface). */
const FULL: Hourly[] = [
  { key: "temperature_2m", variable: "temp_c", windowMin: 0 },
  { key: "relative_humidity_2m", variable: "rh_pct", windowMin: 0 },
  { key: "dew_point_2m", variable: "dewpoint_c", windowMin: 0 },
  { key: "apparent_temperature", variable: "feels_like_c", windowMin: 0 },
  { key: "precipitation", variable: "precip_mm_h", windowMin: 60 },
  { key: "weather_code", variable: "weather_code", windowMin: 0 },
  { key: "wind_speed_10m", variable: "wind_kmh", windowMin: 0 },
  { key: "wind_gusts_10m", variable: "gust_kmh", windowMin: 60 },
  { key: "wind_direction_10m", variable: "wind_dir_deg", windowMin: 0 },
  { key: "surface_pressure", variable: "pressure_hpa", windowMin: 0 },
  { key: "shortwave_radiation", variable: "shortwave_wm2", windowMin: 60 },
  { key: "cloud_cover", variable: "cloud_cover_pct", windowMin: 0 },
  { key: "is_day", variable: "is_day", windowMin: 0 },
  { key: "uv_index", variable: "uv_index", windowMin: 60 },
];

export function multiModelUrl(city: CityQuery, models: readonly string[]): string {
  const q = new URLSearchParams({
    latitude: String(city.lat),
    longitude: String(city.lon),
    elevation: String(city.elevM),
    hourly: "temperature_2m",
    models: models.join(","),
    past_hours: String(PAST_HOURS),
    forecast_hours: String(FORECAST_HOURS),
    timeformat: "unixtime",
    // City zone, so hourly rows sit on local-hour boundaries for every model (half-hour zones such as India
    // land on :30 UTC) and match the baseline call. Stamps stay exact instants.
    timezone: city.tz,
  });
  return `${OM_FORECAST_BASE}?${q.toString()}`;
}

export function baselineUrl(city: CityQuery): string {
  const q = new URLSearchParams({
    latitude: String(city.lat),
    longitude: String(city.lon),
    elevation: String(city.elevM),
    hourly: FULL.map((h) => h.key).join(","),
    daily: "sunrise,sunset",
    models: OM_BASELINE_MODEL,
    past_hours: String(PAST_HOURS),
    forecast_hours: String(FORECAST_HOURS),
    forecast_days: "4",
    wind_speed_unit: "kmh",
    timeformat: "unixtime",
    timezone: city.tz,
  });
  return `${OM_FORECAST_BASE}?${q.toString()}`;
}

/** Documented cost of a request: max(1, variables/10, days/14) x models. Used when the header is missing. */
export function estimateCost(variables: number, models: number, days = 0): number {
  return round(Math.max(1, variables / 10, days / 14) * models, 2);
}

type OmBody = {
  latitude?: number;
  longitude?: number;
  elevation?: number;
  hourly?: Record<string, unknown>;
  daily?: Record<string, unknown>;
  error?: boolean;
  reason?: string;
};

function asBody(v: unknown): OmBody | null {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as OmBody) : null;
}

function series(h: Record<string, unknown> | undefined, key: string): unknown[] | null {
  const a = h?.[key];
  return Array.isArray(a) ? a : null;
}

function hourlyToObs(
  body: OmBody,
  specs: Hourly[],
  suffix: string,
  modelId: string,
  nowMs: number,
  extraFlags: string[]
): Observation[] {
  const h = body.hourly;
  const time = series(h, "time");
  if (!h || !time) return [];
  const out: Observation[] = [];
  for (const spec of specs) {
    const vals = series(h, suffix ? `${spec.key}_${suffix}` : spec.key);
    if (!vals) continue;
    for (let i = 0; i < time.length; i++) {
      const t = num(time[i]);
      const v = num(vals[i]);
      if (t === null || v === null) continue;
      const validMs = t * 1000;
      out.push(
        obs({
          variable: spec.variable,
          value: spec.convert ? spec.convert(v) : v,
          validAt: new Date(validMs).toISOString(),
          windowMin: spec.windowMin,
          source: SOURCE,
          stationId: `model:${modelId}`,
          lat: body.latitude ?? Number.NaN,
          lon: body.longitude ?? Number.NaN,
          elevM: body.elevation,
          flags: [...(validMs > nowMs ? ["forecast"] : []), ...extraFlags],
        })
      );
    }
  }
  return out;
}

export type OpenMeteoForecastOptions = { models?: readonly string[] };

export function createOpenMeteoForecast(opts: OpenMeteoForecastOptions = {}): SourceAdapter {
  const models = opts.models ?? OM_MODELS;
  return {
    meta: getSource(SOURCE),
    async fetch(city: CityQuery, ctx: FetchContext): Promise<AdapterResult> {
      const nowMs = ctx.now().getTime();
      const headers = { "User-Agent": "weatherwarden/0.1 (non-commercial; weather-warden.vercel.app)" };
      const urls: string[] = [];
      const notes: string[] = [];
      const observations: Observation[] = [];
      let cost = 0;
      let modelElev: number | undefined;
      const sun: Array<{ date: string; sunrise: string; sunset: string }> = [];
      let okCalls = 0;
      let lastError = "";

      // 1. baseline (full variables, sun times)
      const bUrl = baselineUrl(city);
      const b = await httpGet(ctx, bUrl, headers);
      urls.push(b.url);
      if (b.ok) {
        const j = parseJson(b.text);
        const body = j.ok ? asBody(j.value) : null;
        if (body && !body.error && body.hourly) {
          okCalls++;
          cost += num(b.headers.get("x-ratelimit-cost")) ?? estimateCost(FULL.length, 1, 4);
          modelElev = body.elevation;
          observations.push(...hourlyToObs(body, FULL, "", OM_BASELINE_MODEL, nowMs, ["baseline", "model"]));
          const d = body.daily;
          const dt = series(d, "time");
          const sr = series(d, "sunrise");
          const ss = series(d, "sunset");
          if (dt && sr && ss) {
            for (let i = 0; i < dt.length; i++) {
              const t = num(dt[i]);
              const a = num(sr[i]);
              const z = num(ss[i]);
              if (t === null || a === null || z === null) continue;
              sun.push({ date: localDate(t * 1000 + 12 * 3_600_000, city.tz), sunrise: new Date(a * 1000).toISOString(), sunset: new Date(z * 1000).toISOString() });
            }
          }
        } else {
          lastError = `baseline: ${body?.reason ?? "unexpected body"}`;
        }
      } else {
        lastError = `baseline: ${b.error}`;
      }

      // 2. multi-model temperature
      const mUrl = multiModelUrl(city, models);
      const m = await httpGet(ctx, mUrl, headers);
      urls.push(m.url);
      if (m.ok) {
        const j = parseJson(m.text);
        const body = j.ok ? asBody(j.value) : null;
        if (body && !body.error && body.hourly) {
          okCalls++;
          cost += num(m.headers.get("x-ratelimit-cost")) ?? estimateCost(1, models.length);
          const spec = FULL[0];
          for (const id of models) {
            const got = hourlyToObs(body, [spec], id, id, nowMs, ["model"]);
            if (got.length === 0) notes.push(`model ${id}: no data for this location`);
            observations.push(...got);
          }
        } else {
          lastError = `multi-model: ${body?.reason ?? "unexpected body"}`;
        }
      } else {
        lastError = `multi-model: ${m.error}`;
      }

      if (okCalls === 0) return failure(SOURCE, ctx, lastError || "no data", { requestUrls: urls });
      if (lastError) notes.push(`partial: ${lastError}`);
      return success(SOURCE, ctx, observations, {
        requestUrls: urls,
        cost: round(cost, 2),
        modelElevationM: modelElev,
        notes,
        ...(sun.length ? { sun } : {}),
      });
    },
  };
}

export const openMeteoForecast = createOpenMeteoForecast();
