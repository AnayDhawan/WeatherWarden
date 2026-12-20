// DWD Open Data, two keyless feeds. 1) POI hourly CSV per station: ';' separated, 3 header lines, rows newest first, UTC, decimal comma, '---' = missing.
// Gives wind, gusts, precipitation, pressure. 2) 10-minute air_temperature zip per station, -999 = missing: temperature, humidity, dew point.
// Its newest row lags about an hour (55-67 min on 2026-11-26). A site with both feeds takes temperature, humidity and dew point from the 10-minute feed only.
import { parseDdMmYy } from "../time";
import type { AdapterResult, CityQuery, FetchContext, Observation, SourceAdapter, Variable } from "../types";
import { getSource } from "../registry/sources";
import { failure, haversineKm, httpGet, httpGetBytes, num, obs, success } from "./util";
import { DWD_STATIONS, type DwdStation } from "./stations";
import { readFirstZipEntry } from "./zip";

const SOURCE = "dwd-poi";
export const DWD_POI_BASE = "https://opendata.dwd.de/weather/weather_reports/poi";
export const DWD_10MIN_BASE = "https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/10_minutes/air_temperature/now";
const MAX_ROWS = 12;
const MAX_10MIN_ROWS = 12;

export function dwdUrl(poiId: string): string {
  return `${DWD_POI_BASE}/${poiId}-BEOB.csv`;
}
export function dwd10minUrl(tenMinId: string): string {
  return `${DWD_10MIN_BASE}/10minutenwerte_TU_${tenMinId}_now.zip`;
}

type Col = { name: string; variable: Variable; windowMin: number; flags?: string[]; tempLike?: boolean };
// Column names are the English header row, spaces normalised to underscores.
const COLUMNS: Col[] = [
  { name: "dry_bulb_temperature_at_2_meter_above_ground", variable: "temp_c", windowMin: 0, tempLike: true },
  { name: "dew_point_temperature_at_2_meter_above_ground", variable: "dewpoint_c", windowMin: 0, tempLike: true },
  { name: "relative_humidity", variable: "rh_pct", windowMin: 0, tempLike: true },
  { name: "mean_wind_speed_during_last_10_min_at_10_meters_above_ground", variable: "wind_kmh", windowMin: 10 },
  { name: "mean_wind_direction_during_last_10_min_at_10_meters_above_ground", variable: "wind_dir_deg", windowMin: 10 },
  { name: "maximum_wind_speed_last_hour", variable: "gust_kmh", windowMin: 60 },
  { name: "precipitation_amount_last_hour", variable: "precip_mm_h", windowMin: 60 },
  { name: "pressure_reduced_to_mean_sea_level", variable: "pressure_hpa", windowMin: 0, flags: ["mean-sea-level"] },
];

const where = (st: DwdStation) => ({ stationId: st.id, stationName: st.name, lat: st.lat, lon: st.lon, elevM: st.elevM });

/** Parse one POI station CSV. `skipTempLike` drops temperature, dew point and humidity. Exported for tests. */
export function parseDwdCsv(csv: string, st: DwdStation, skipTempLike = false): { observations: Observation[]; skippedRows: number } {
  const lines = csv.replace(/\r/g, "").split("\n").filter((l) => l.length > 0);
  if (lines.length < 4) return { observations: [], skippedRows: 0 };
  const names = lines[0].split(";").map((s) => s.trim().replace(/\s+/g, "_"));
  const idx = COLUMNS.map((c) => names.indexOf(c.name));
  const tempIdx = idx[0];
  const out: Observation[] = [];
  let skipped = 0;
  let kept = 0;
  for (const line of lines.slice(3)) {
    if (kept >= MAX_ROWS) break;
    const cells = line.split(";");
    const t = tempIdx >= 0 ? num(cells[tempIdx]) : null;
    if (t === null) {
      skipped++;
      continue;
    }
    let validAt: string;
    try {
      validAt = parseDdMmYy(cells[0], cells[1]);
    } catch {
      skipped++;
      continue;
    }
    kept++;
    COLUMNS.forEach((c, i) => {
      if (idx[i] < 0 || (skipTempLike && c.tempLike)) return;
      const v = num(cells[idx[i]]);
      if (v === null) return;
      out.push(obs({ variable: c.variable, value: v, validAt, windowMin: c.windowMin, source: SOURCE, ...where(st), flags: c.flags ? [...c.flags] : [] }));
    });
  }
  return { observations: out, skippedRows: skipped };
}

/** Parse one 10-minute air_temperature file (the text inside the zip). Exported for tests. */
export function parseDwd10min(text: string, st: DwdStation): Observation[] {
  const lines = text.replace(/\r/g, "").split("\n").filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const head = lines[0].split(";").map((s) => s.trim());
  const col = (n: string) => head.indexOf(n);
  const iDate = col("MESS_DATUM");
  const spec: Array<[string, Variable, string[]]> = [
    ["TT_10", "temp_c", []],
    ["RF_10", "rh_pct", []],
    ["TD_10", "dewpoint_c", []],
    ["PP_10", "pressure_hpa", ["station-level"]],
  ];
  const out: Observation[] = [];
  const rows = lines.slice(1).slice(-MAX_10MIN_ROWS);
  for (const line of rows) {
    const cells = line.split(";");
    const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec((cells[iDate] ?? "").trim());
    if (!m) continue;
    const validAt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])).toISOString();
    const temp = num(cells[col("TT_10")]);
    if (temp === null || temp <= -999) continue;
    for (const [name, variable, flags] of spec) {
      const i = col(name);
      const v = i >= 0 ? num(cells[i]) : null;
      if (v === null || v <= -999) continue;
      out.push(obs({ variable, value: v, validAt, windowMin: 0, source: SOURCE, ...where(st), flags: [...flags] }));
    }
  }
  return out;
}

export const dwdPoi: SourceAdapter = {
  meta: getSource(SOURCE),
  async fetch(city: CityQuery, ctx: FetchContext): Promise<AdapterResult> {
    const stations = (DWD_STATIONS[city.slug] ?? []).filter((s) => haversineKm(city.lat, city.lon, s.lat, s.lon) <= city.radiusKm);
    if (stations.length === 0) return failure(SOURCE, ctx, "no DWD stations configured for this city");
    const observations: Observation[] = [];
    const urls: string[] = [];
    const notes: string[] = [];
    const used = new Set<string>();

    await Promise.all(
      stations.map(async (st) => {
        const poi = st.poiId ? httpGet(ctx, dwdUrl(st.poiId)) : null;
        const ten = st.tenMinId ? httpGetBytes(ctx, dwd10minUrl(st.tenMinId)) : null;
        const [pr, tr] = await Promise.all([poi, ten]);
        if (pr) {
          urls.push(pr.url);
          if (!pr.ok) notes.push(`${st.id} POI: ${pr.error}`);
          else {
            const p = parseDwdCsv(pr.text, st, !!st.tenMinId);
            if (p.observations.length === 0) notes.push(`${st.id} ${st.name}: no usable POI rows`);
            else {
              observations.push(...p.observations);
              used.add(st.id);
            }
          }
        }
        if (tr) {
          urls.push(tr.url);
          if (!tr.ok) notes.push(`${st.id} 10-min: ${tr.error}`);
          else {
            try {
              const entry = readFirstZipEntry(tr.bytes);
              const got = parseDwd10min(entry.data.toString("latin1"), st);
              if (got.length === 0) notes.push(`${st.id} ${st.name}: no usable 10-minute rows`);
              else {
                observations.push(...got);
                used.add(st.id);
              }
            } catch (e) {
              notes.push(`${st.id} 10-min: ${e instanceof Error ? e.message : "zip error"}`);
            }
          }
        }
      })
    );
    if (used.size === 0) return failure(SOURCE, ctx, notes.join("; ") || "no data", { requestUrls: urls, notes });
    return success(SOURCE, ctx, observations, { requestUrls: urls, notes });
  },
};
