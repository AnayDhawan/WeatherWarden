// Open-Meteo air quality adapter (CAMS model): regional background only, station id `model:cams` and flag `model`, never mixed with stations.
// Hours after now carry `forecast`. CO is converted to mg/m3. 24 past hours are requested so the model has NowCast-style history.
import type { AdapterResult, CityQuery, FetchContext, Observation, SourceAdapter, Variable } from "../types";
import { getSource } from "../registry/sources";
import { failure, httpGet, num, obs, parseJson, round, success } from "./util";

const SOURCE = "open-meteo-aq";
export const OM_AQ_BASE = "https://air-quality-api.open-meteo.com/v1/air-quality";

const SPECS: Array<{ key: string; variable: Variable; convert?: (v: number) => number }> = [
  { key: "pm2_5", variable: "pm25_ugm3" },
  { key: "pm10", variable: "pm10_ugm3" },
  { key: "ozone", variable: "o3_ugm3" },
  { key: "nitrogen_dioxide", variable: "no2_ugm3" },
  { key: "sulphur_dioxide", variable: "so2_ugm3" },
  { key: "carbon_monoxide", variable: "co_mgm3", convert: (v) => round(v / 1000, 4) },
  { key: "uv_index", variable: "uv_index" },
];

export function aqUrl(city: CityQuery): string {
  const q = new URLSearchParams({
    latitude: String(city.lat),
    longitude: String(city.lon),
    hourly: SPECS.map((s) => s.key).join(","),
    past_hours: "24",
    forecast_hours: "48",
    timeformat: "unixtime",
    timezone: "GMT",
  });
  return `${OM_AQ_BASE}?${q.toString()}`;
}

export const openMeteoAq: SourceAdapter = {
  meta: getSource(SOURCE),
  async fetch(city: CityQuery, ctx: FetchContext): Promise<AdapterResult> {
    const url = aqUrl(city);
    const r = await httpGet(ctx, url, { "User-Agent": "weatherwarden/0.1 (non-commercial; weather-warden.vercel.app)" });
    if (!r.ok) return failure(SOURCE, ctx, r.error, { requestUrls: [r.url] });
    const j = parseJson(r.text);
    if (!j.ok || typeof j.value !== "object" || j.value === null) return failure(SOURCE, ctx, "unexpected body", { requestUrls: [r.url] });
    const body = j.value as { latitude?: number; longitude?: number; elevation?: number; hourly?: Record<string, unknown>; error?: boolean; reason?: string };
    if (body.error || !body.hourly || !Array.isArray(body.hourly.time)) return failure(SOURCE, ctx, body.reason ?? "unexpected body", { requestUrls: [r.url] });
    const nowMs = ctx.now().getTime();
    const time = body.hourly.time as unknown[];
    const out: Observation[] = [];
    for (const spec of SPECS) {
      const vals = body.hourly[spec.key];
      if (!Array.isArray(vals)) continue;
      for (let i = 0; i < time.length; i++) {
        const t = num(time[i]);
        const v = num(vals[i]);
        if (t === null || v === null) continue;
        const ms = t * 1000;
        out.push(
          obs({
            variable: spec.variable,
            value: spec.convert ? spec.convert(v) : v,
            validAt: new Date(ms).toISOString(),
            windowMin: 0,
            source: SOURCE,
            stationId: "model:cams",
            lat: body.latitude ?? Number.NaN,
            lon: body.longitude ?? Number.NaN,
            elevM: body.elevation,
            flags: ["model", ...(ms > nowMs ? ["forecast"] : [])],
          })
        );
      }
    }
    if (out.length === 0) return failure(SOURCE, ctx, "no values in response", { requestUrls: [r.url] });
    return success(SOURCE, ctx, out, {
      requestUrls: [r.url],
      cost: num(r.headers.get("x-ratelimit-cost")) ?? 1,
      modelElevationM: body.elevation,
    });
  },
};
