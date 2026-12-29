// SMHI open data, station observations: one small file per station and parameter, the latest hour. A 404 means the station lacks it.
import type { AdapterResult, CityQuery, FetchContext, Observation, SourceAdapter, Variable } from "../types";
import { getSource } from "../registry/sources";
import { SMHI_STATIONS } from "./stations";
import { failure, httpGet, MS_TO_KMH, num, obs, parseJson, round, success } from "./util";

const SOURCE = "smhi-metobs";
export const SMHI_BASE = "https://opendata-download-metobs.smhi.se/api/version/1.0";

const PARAMETERS: { id: number; variable: Variable; windowMin: number; scale: number }[] = [
  { id: 1, variable: "temp_c", windowMin: 0, scale: 1 },
  { id: 6, variable: "rh_pct", windowMin: 0, scale: 1 },
  { id: 4, variable: "wind_kmh", windowMin: 10, scale: MS_TO_KMH },
  { id: 3, variable: "wind_dir_deg", windowMin: 10, scale: 1 },
  { id: 21, variable: "gust_kmh", windowMin: 0, scale: MS_TO_KMH },
  { id: 7, variable: "precip_mm_h", windowMin: 60, scale: 1 },
];

export const SMHI_REQUESTS_PER_STATION = PARAMETERS.length;

export function smhiUrl(station: string, parameter: number): string {
  return `${SMHI_BASE}/parameter/${parameter}/station/${station}/period/latest-hour/data.json`;
}

type Answer = {
  station?: { name?: string };
  value?: { date?: number; value?: unknown; quality?: string }[] | null;
  position?: { latitude?: number; longitude?: number; height?: number }[];
};

export function parseSmhi(station: string, parameter: (typeof PARAMETERS)[number], body: unknown): Observation[] {
  const a = (body ?? {}) as Answer;
  const at = a.position?.at(-1);
  if (typeof at?.latitude !== "number" || typeof at.longitude !== "number" || !Array.isArray(a.value)) return [];
  const out: Observation[] = [];
  for (const v of a.value) {
    const value = num(v.value);
    if (value === null || typeof v.date !== "number") continue;
    out.push(
      obs({
        source: SOURCE, stationId: station, stationName: a.station?.name, lat: at.latitude, lon: at.longitude, elevM: at.height,
        validAt: new Date(v.date).toISOString(), variable: parameter.variable, value: round(value * parameter.scale, 1), windowMin: parameter.windowMin,
      })
    );
  }
  return out;
}

export const smhiMetobs: SourceAdapter = {
  meta: getSource(SOURCE),
  async fetch(city: CityQuery, ctx: FetchContext): Promise<AdapterResult> {
    const stations = SMHI_STATIONS[city.slug] ?? [];
    if (stations.length === 0) return failure(SOURCE, ctx, "no SMHI stations configured for this city");
    const calls = stations.flatMap((station) =>
      PARAMETERS.map(async (parameter) => {
        const r = await httpGet(ctx, smhiUrl(station, parameter.id));
        const j = r.ok ? parseJson(r.text) : null;
        return { url: r.url, missing: !r.ok && r.status === 404, error: r.ok ? null : r.error, observations: j?.ok ? parseSmhi(station, parameter, j.value) : [] };
      })
    );
    const answers = await Promise.all(calls);
    const requestUrls = answers.map((a) => a.url);
    const observations = answers.flatMap((a) => a.observations);
    const errors = answers.filter((a) => a.error && !a.missing);
    if (observations.length === 0) return failure(SOURCE, ctx, errors[0]?.error ?? "no SMHI values", { requestUrls });
    const notes = errors.length > 0 ? [`partial: ${errors.length} of ${answers.length} SMHI calls failed`] : [];
    return success(SOURCE, ctx, observations, { requestUrls, notes });
  },
};
