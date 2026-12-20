// CPCB real-time AQI via data.gov.in. Keyed: DATA_GOV_IN_API_KEY. One record per station and pollutant, last_update is IST.
// Field names come from the public resource description, not a live call ([VERIFY] with a key). Treated as 1 h averages (flag cpcb-window-unverified).
// Values above 999 ug/m3 are kept and flagged analyser-range-exceeded, never capped. CO is mg/m3, the rest ug/m3. NH3 is ignored.
import { zonedToUtc } from "../time";
import type { AdapterResult, CityQuery, FetchContext, Observation, SourceAdapter, Variable } from "../types";
import { getSource } from "../registry/sources";
import { failure, httpGet, num, obs, parseJson, skipped, success } from "./util";
import { CPCB_CITY } from "./stations";

const SOURCE = "cpcb-data-gov-in";
export const CPCB_RESOURCE = "3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69";
export const CPCB_BASE = `https://api.data.gov.in/resource/${CPCB_RESOURCE}`;

const POLLUTANTS: Record<string, Variable> = {
  "PM2.5": "pm25_ugm3",
  PM10: "pm10_ugm3",
  NO2: "no2_ugm3",
  SO2: "so2_ugm3",
  OZONE: "o3_ugm3",
  CO: "co_mgm3",
};

export function cpcbUrl(cityName: string, key: string): string {
  const q = new URLSearchParams({ "api-key": key, format: "json", limit: "1000", "filters[city]": cityName });
  return `${CPCB_BASE}?${q.toString()}`;
}

/** "26-11-2026 14:00:00" in IST to UTC ISO. */
export function parseCpcbStamp(s: string): string | null {
  const m = /^(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2}):(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const [d, mo, y, h, mi, sec] = m.slice(1).map(Number);
  return zonedToUtc(y, mo, d, h, mi, "Asia/Kolkata", sec);
}

type Rec = Record<string, unknown>;

export function parseCpcb(body: unknown): Observation[] {
  const out: Observation[] = [];
  for (const r of ((body as { records?: Rec[] })?.records ?? [])) {
    const variable = POLLUTANTS[String(r.pollutant_id ?? "").toUpperCase()];
    const v = num(r.avg_value);
    const lat = num(r.latitude);
    const lon = num(r.longitude);
    const at = typeof r.last_update === "string" ? parseCpcbStamp(r.last_update) : null;
    if (!variable || v === null || lat === null || lon === null || !at) continue;
    const flags = ["cpcb-window-unverified"];
    if (variable !== "co_mgm3" && v > 999) flags.push("analyser-range-exceeded");
    out.push(
      obs({
        variable,
        value: v,
        validAt: at,
        windowMin: 60,
        source: SOURCE,
        stationId: `cpcb:${String(r.station ?? `${lat},${lon}`)}`,
        stationName: typeof r.station === "string" ? r.station : undefined,
        lat,
        lon,
        flags,
      })
    );
  }
  return out;
}

export const cpcb: SourceAdapter = {
  meta: getSource(SOURCE),
  async fetch(city: CityQuery, ctx: FetchContext): Promise<AdapterResult> {
    const name = CPCB_CITY[city.slug];
    if (!name) return failure(SOURCE, ctx, "no CPCB city name configured");
    const key = ctx.env.DATA_GOV_IN_API_KEY;
    if (!key) return skipped(SOURCE, ctx, "DATA_GOV_IN_API_KEY");
    const r = await httpGet(ctx, cpcbUrl(name, key));
    if (!r.ok) return failure(SOURCE, ctx, r.error, { requestUrls: [r.url] });
    const j = parseJson(r.text);
    if (!j.ok) return failure(SOURCE, ctx, "invalid JSON", { requestUrls: [r.url] });
    const observations = parseCpcb(j.value);
    if (observations.length === 0) return failure(SOURCE, ctx, "no usable records", { requestUrls: [r.url] });
    return success(SOURCE, ctx, observations, { requestUrls: [r.url] });
  },
};
