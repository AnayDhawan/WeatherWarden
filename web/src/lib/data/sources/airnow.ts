// US EPA AirNow hourly observations by bounding box. Keyed: AIRNOW_API_KEY. Field names confirmed on a live call 2026-12-23 (live-keyed fixtures).
// Concentrations only (dataType=C), last 12 UTC hours for the NowCast. AirNow stamps the hour start, so validAt moves to the window end.
// The hour in progress comes back as a copy of the previous hour (live, 2026-12-23: 15 of 16 stations repeated their last value, against 0 to 2
// of 17 in any real hour), so the newest stamp is dropped when its hour is not over or when most stations repeat. Gas rows are skipped until unit conversion lands.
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

/** Least stations that must have both the newest hour and the one before it for a repeat to count as a copy. */
const COPY_MIN_STATIONS = 4;
/** AirNow's FAQ: the previous hour is generally there 10 to 30 minutes past the hour. */
const SETTLE_MS = 30 * 60_000;

/** Share of those stations repeating their last value at which the newest hour is called a carried-forward copy. */
const COPY_SHARE = 0.5;

/** Drops the hour in progress and a newest hour that is a copy of the one before. `now` absent: nothing is dropped. */
export function dropProvisionalHours(observations: Observation[], now?: Date): { kept: Observation[]; dropped: number } {
  let rows = observations;
  if (now) rows = rows.filter((o) => Date.parse(o.validAt) <= now.getTime());
  const newest = rows.reduce((m, o) => (o.validAt > m ? o.validAt : m), "");
  const prev = new Date(Date.parse(newest) - 3_600_000).toISOString();
  const key = (o: Observation) => `${o.stationId}|${o.variable}`;
  const before = new Map(rows.filter((o) => o.validAt === prev).map((o) => [key(o), o.value]));
  const pairs = rows.filter((o) => o.validAt === newest && before.has(key(o)));
  const copies = pairs.filter((o) => before.get(key(o)) === o.value).length;
  if (newest && pairs.length >= COPY_MIN_STATIONS && copies / pairs.length > COPY_SHARE) rows = rows.filter((o) => o.validAt !== newest);
  // Too few stations to tell a copy by the share (one consulate monitor in Mumbai or Delhi): in the first half hour after the hour ends, when the real
  // value has not necessarily arrived, a newest value identical to the one before is not trusted. It costs one hour of lag at worst.
  else if (newest && now && pairs.length > 0 && copies === pairs.length && now.getTime() - Date.parse(newest) < SETTLE_MS) rows = rows.filter((o) => o.validAt !== newest);
  return { kept: rows, dropped: observations.length - rows.length };
}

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
    const { kept, dropped } = dropProvisionalHours(p.observations, ctx.now());
    if (kept.length === 0) return failure(SOURCE, ctx, "only the hour in progress so far", { requestUrls: [r.url] });
    return success(SOURCE, ctx, kept, { requestUrls: [r.url], ...(dropped > 0 ? { notes: [`${dropped} ${dropped === 1 ? "row" : "rows"} of the hour in progress or carried forward from the previous hour ${dropped === 1 ? "was" : "were"} dropped`] } : {}) });
  },
};
