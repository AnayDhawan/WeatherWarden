// US EPA AirNow hourly observations by bounding box. Keyed: AIRNOW_API_KEY. Field names follow the public service description,
// so the first live call must confirm them ([VERIFY]). Concentrations only (dataType=C), last 12 UTC hours for the NowCast.
// AirNow stamps the hour start, so validAt moves to the window end. Gas rows in ppb/ppm are skipped until unit conversion lands.
import { alignToWindowEnd } from "../time";
import type { AdapterResult, CityQuery, FetchContext, Observation, SourceAdapter, Variable } from "../types";
import { getSource } from "../registry/sources";
import { bbox, failure, httpGet, num, obs, parseJson, skipped, success } from "./util";

const SOURCE = "airnow";
export const AIRNOW_BASE = "https://www.airnowapi.org/aq/data/";

const PARAMS: Record<string, Variable> = { "PM2.5": "pm25_ugm3", PM25: "pm25_ugm3", PM10: "pm10_ugm3" };
const GAS: Record<string, Variable> = { OZONE: "o3_ugm3", O3: "o3_ugm3", NO2: "no2_ugm3", SO2: "so2_ugm3", CO: "co_mgm3" };

function hourParam(d: Date): string {
  return d.toISOString().slice(0, 13);
}

export function airnowUrl(city: CityQuery, now: Date, key: string): string {
  const start = new Date(now.getTime() - 12 * 3_600_000);
  const q = new URLSearchParams({
    startDate: hourParam(start),
    endDate: hourParam(now),
    parameters: "PM25,PM10",
    BBOX: bbox(city).join(","),
    dataType: "C",
    format: "application/json",
    verbose: "1",
    monitorType: "0",
    includerawconcentrations: "0",
    API_KEY: key,
  });
  return `${AIRNOW_BASE}?${q.toString()}`;
}

type Row = { Latitude?: unknown; Longitude?: unknown; UTC?: unknown; Parameter?: unknown; Unit?: unknown; Value?: unknown; SiteName?: unknown; FullAQSCode?: unknown };

export function parseAirnow(rows: unknown): { observations: Observation[]; skippedGas: number } {
  const out: Observation[] = [];
  let skippedGas = 0;
  if (!Array.isArray(rows)) return { observations: out, skippedGas };
  for (const r of rows as Row[]) {
    const p = String(r.Parameter ?? "").toUpperCase();
    const variable = PARAMS[p];
    if (!variable) {
      if (GAS[p]) skippedGas++;
      continue;
    }
    const v = num(r.Value);
    const lat = num(r.Latitude);
    const lon = num(r.Longitude);
    const utc = typeof r.UTC === "string" ? r.UTC : null;
    if (v === null || v <= -999 || lat === null || lon === null || !utc) continue;
    const unit = String(r.Unit ?? "").toUpperCase();
    if (unit !== "UG/M3") continue;
    // AirNow prints UTC as "2026-11-26T10:00" (no zone); the registry says it is UTC, so append Z.
    const stamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(utc) ? `${utc}:00Z` : /Z$/.test(utc) ? utc : null;
    if (!stamp || Number.isNaN(Date.parse(stamp))) continue;
    out.push(
      obs({
        variable,
        value: v,
        validAt: alignToWindowEnd(new Date(stamp).toISOString(), "hour-beginning"),
        windowMin: 60,
        source: SOURCE,
        stationId: String(r.FullAQSCode ?? r.SiteName ?? `${lat},${lon}`),
        stationName: typeof r.SiteName === "string" ? r.SiteName : undefined,
        lat,
        lon,
        flags: ["preliminary", "hour-beginning-stamp"],
      })
    );
  }
  return { observations: out, skippedGas };
}

export const airnow: SourceAdapter = {
  meta: getSource(SOURCE),
  async fetch(city: CityQuery, ctx: FetchContext): Promise<AdapterResult> {
    const key = ctx.env.AIRNOW_API_KEY;
    if (!key) return skipped(SOURCE, ctx, "AIRNOW_API_KEY");
    const r = await httpGet(ctx, airnowUrl(city, ctx.now(), key));
    if (!r.ok) return failure(SOURCE, ctx, r.error, { requestUrls: [r.url] });
    const j = parseJson(r.text);
    if (!j.ok) return failure(SOURCE, ctx, "invalid JSON", { requestUrls: [r.url] });
    const p = parseAirnow(j.value);
    if (p.observations.length === 0) return failure(SOURCE, ctx, "no PM rows in response", { requestUrls: [r.url] });
    return success(SOURCE, ctx, p.observations, { requestUrls: [r.url] });
  },
};
