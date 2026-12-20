// NWS api.weather.gov station observations, one request per station. A User-Agent with a contact from env WW_CONTACT is required.
// Null values are missing. qualityControl "X" is rejected, "Q" is kept with the flag `nws-qc-questionable`.
import { parseOffsetIso } from "../time";
import type { AdapterResult, CityQuery, FetchContext, Observation, SourceAdapter, Variable } from "../types";
import { getSource } from "../registry/sources";
import { failure, httpGet, num, obs, parseJson, round, success } from "./util";
import { NWS_STATIONS } from "./stations";

const SOURCE = "nws-obs";
export const NWS_BASE = "https://api.weather.gov";

export function nwsUrl(stationId: string): string {
  return `${NWS_BASE}/stations/${stationId}/observations/latest`;
}

type Prop = { value?: unknown; unitCode?: string; qualityControl?: string };

const FIELDS: Array<{ key: string; variable: Variable; unit: string; windowMin: number; convert: (v: number) => number; flags?: string[] }> = [
  { key: "temperature", variable: "temp_c", unit: "wmoUnit:degC", windowMin: 0, convert: (v) => v },
  { key: "dewpoint", variable: "dewpoint_c", unit: "wmoUnit:degC", windowMin: 0, convert: (v) => v },
  { key: "relativeHumidity", variable: "rh_pct", unit: "wmoUnit:percent", windowMin: 0, convert: (v) => round(v, 1) },
  { key: "windSpeed", variable: "wind_kmh", unit: "wmoUnit:km_h-1", windowMin: 2, convert: (v) => round(v, 1) },
  { key: "windGust", variable: "gust_kmh", unit: "wmoUnit:km_h-1", windowMin: 0, convert: (v) => round(v, 1) },
  { key: "windDirection", variable: "wind_dir_deg", unit: "wmoUnit:degree_(angle)", windowMin: 2, convert: (v) => v },
  { key: "precipitationLastHour", variable: "precip_mm_h", unit: "wmoUnit:mm", windowMin: 60, convert: (v) => v },
  { key: "seaLevelPressure", variable: "pressure_hpa", unit: "wmoUnit:Pa", windowMin: 0, convert: (v) => round(v / 100, 1), flags: ["mean-sea-level"] },
];

/** Parse one /observations/latest body. Exported for tests. */
export function parseNwsObservation(body: unknown): Observation[] {
  const f = body as { geometry?: { coordinates?: [number, number] }; properties?: Record<string, unknown> };
  const p = f?.properties;
  const coords = f?.geometry?.coordinates;
  if (!p || !coords) return [];
  const stamp = typeof p.timestamp === "string" ? p.timestamp : null;
  if (!stamp) return [];
  const validAt = parseOffsetIso(stamp);
  const elevRaw = (p.elevation as Prop | undefined)?.value;
  const elev = num(elevRaw);
  const out: Observation[] = [];
  for (const fld of FIELDS) {
    const prop = p[fld.key] as Prop | undefined;
    if (!prop || prop.unitCode !== fld.unit) continue;
    const v = num(prop.value);
    if (v === null) continue;
    if (prop.qualityControl === "X") continue;
    const flags = [...(fld.flags ?? [])];
    if (prop.qualityControl === "Q") flags.push("nws-qc-questionable");
    out.push(
      obs({
        variable: fld.variable,
        value: fld.convert(v),
        validAt,
        windowMin: fld.windowMin,
        source: SOURCE,
        stationId: String(p.stationId ?? ""),
        stationName: typeof p.stationName === "string" ? p.stationName : undefined,
        lat: coords[1],
        lon: coords[0],
        elevM: elev ?? undefined,
        flags,
      })
    );
  }
  return out;
}

export const nwsObs: SourceAdapter = {
  meta: getSource(SOURCE),
  async fetch(city: CityQuery, ctx: FetchContext): Promise<AdapterResult> {
    const ids = NWS_STATIONS[city.slug] ?? [];
    if (ids.length === 0) return failure(SOURCE, ctx, "no NWS stations configured for this city");
    const contact = ctx.env.WW_CONTACT?.trim();
    const headers = {
      "User-Agent": `weatherwarden/0.1 (${contact || "contact not configured"})`,
      Accept: "application/geo+json",
    };
    const observations: Observation[] = [];
    const urls: string[] = [];
    const notes: string[] = [];
    if (!contact) notes.push("WW_CONTACT not set: User-Agent has no contact");
    let ok = 0;
    const results = await Promise.all(ids.map(async (id) => ({ id, r: await httpGet(ctx, nwsUrl(id), headers) })));
    for (const { id, r } of results) {
      urls.push(r.url);
      if (!r.ok) {
        notes.push(`${id}: ${r.error}`);
        continue;
      }
      const j = parseJson(r.text);
      if (!j.ok) {
        notes.push(`${id}: invalid JSON`);
        continue;
      }
      try {
        const got = parseNwsObservation(j.value);
        if (got.length === 0) notes.push(`${id}: no usable values`);
        else {
          ok++;
          observations.push(...got);
        }
      } catch (e) {
        notes.push(`${id}: ${e instanceof Error ? e.message : "parse error"}`);
      }
    }
    if (ok === 0) return failure(SOURCE, ctx, notes.join("; ") || "no data", { requestUrls: urls, notes });
    return success(SOURCE, ctx, observations, { requestUrls: urls, notes });
  },
};
