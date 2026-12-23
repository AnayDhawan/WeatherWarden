// Assembles a CitySnapshot from adapter results. Pure: no network, no clock except the injected `now`. Never invents a number:
// no temperature or no baseline run gives `snapshot: null` with a reason. Wind, humidity and precipitation for `now` come from fresh stations
// near the city (median) else the baseline model; precipitation is only ever a station value.
import { qcTemperature } from "../qc/temp";
import { buildCityAq, type BuildAqOptions } from "../fusion/aq";
import { deriveCondition } from "../fusion/condition";
import { dailyFromHourly } from "../fusion/temp-daily";
import { fuseForecast, type SourceForecast } from "../fusion/temp-forecast";
import { fuseNowTemperature } from "../fusion/temp-now";
import { applyBand, getBand, leadBucket, seasonOf } from "../fusion/temp-uncertainty";
import { feelsLike } from "../../heat/feelslike";
import { wbgtSchemeFor } from "../../heat/bands";
import { estimateWbgt } from "../../heat/wbgt";
import { getSource } from "../registry/sources";
import { localDate } from "../time";
import type { AdapterResult, CitySnapshot, Observation, Provenance, Variable } from "../types";
import { storeTempC } from "../units";
import { NO_LIVE_SNOW } from "./cityFlags";

export type SnapshotCity = { slug: string; tz: string; lat: number; lon: number; elevM: number; radiusKm: number };

export type BuildOptions = {
  now: Date;
  city: SnapshotCity;
  results: readonly AdapterResult[];
  /** Settings: one AQ source instead of the blend, and an opt-in local index. */
  aq?: Pick<BuildAqOptions, "source" | "local" | "knownEventWindows">;
};

export type BuildResult = {
  snapshot: CitySnapshot | null;
  /** Why there is no snapshot. */
  reason?: string;
  /** Flags and notes outside the snapshot schema (logged by the service). */
  diagnostics: { flags: string[]; notes: string[]; conditionLog: string[] };
};

const BASELINE_ID = "model:best_match";
const HOUR = 3_600_000;
const STATION_MAX_AGE_MIN = 90;

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

function distKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
}

function roleOf(sourceId: string): string {
  const m = getSource(sourceId);
  const roles: string[] = [];
  const has = (...v: Variable[]) => v.some((x) => m.provides.includes(x));
  const obsKind = m.kind === "observation";
  if (has("temp_c")) roles.push(obsKind ? "temp-obs" : "temp-model");
  if (has("pm25_ugm3", "pm10_ugm3", "o3_ugm3", "no2_ugm3", "so2_ugm3", "co_mgm3")) roles.push(obsKind ? "aq-obs" : "aq-model");
  if (has("wbgt_c")) roles.push("wbgt-obs");
  return roles.join("+") || "other";
}

export function buildProvenance(results: readonly AdapterResult[], extraNotes: Record<string, string[]> = {}): Provenance[] {
  return results.map((r) => {
    const m = getSource(r.source);
    const notes = [...(r.ok ? [] : [r.error ?? "failed"]), ...(r.extras?.notes ?? []), ...(extraNotes[r.source] ?? [])].filter(Boolean);
    const note = notes.join("; ").slice(0, 400);
    return {
      id: m.id,
      role: roleOf(m.id),
      license: m.license,
      attribution: m.attribution,
      fetchedAt: r.fetchedAt,
      ok: r.ok,
      ...(note ? { note } : {}),
    };
  });
}

export function buildSnapshot(opts: BuildOptions): BuildResult {
  const { now, city } = opts;
  const diag: BuildResult["diagnostics"] = { flags: [], notes: [], conditionLog: [] };
  const fail = (reason: string): BuildResult => ({ snapshot: null, reason, diagnostics: diag });

  const okResults = opts.results.filter((r) => r.ok);
  if (okResults.length === 0) return fail("no-live-data");
  const all = okResults.flatMap((r) => r.observations);
  const isModel = (o: Observation) => o.flags.includes("model");
  const stationObs = all.filter((o) => !isModel(o));
  const baseline = all.filter((o) => o.stationId === BASELINE_ID);
  if (baseline.length === 0) return fail("baseline-model-unavailable");

  // ---- sun times and "now" model values
  const sunList = okResults.flatMap((r) => r.extras?.sun ?? []);
  const today = localDate(now, city.tz);
  const sun = sunList.find((s) => s.date === today) ?? sunList.find((s) => s.date > today) ?? sunList[0];
  if (!sun) return fail("sun-times-unavailable");
  const model = (v: Variable): Observation | undefined => {
    let best: Observation | undefined;
    let bestD = Infinity;
    for (const o of baseline) {
      if (o.variable !== v) continue;
      const d = Math.abs(Date.parse(o.validAt) - now.getTime());
      if (d < bestD) {
        best = o;
        bestD = d;
      }
    }
    return best && bestD <= 90 * 60_000 ? best : undefined;
  };

  // ---- "now" temperature: QC, then median of independent stations; model only fills a gap
  const tempStations = stationObs.filter((o) => o.variable === "temp_c" && !o.flags.includes("forecast"));
  const qc = qcTemperature(tempStations, { now, cityElevM: city.elevM });
  const modelTemp = model("temp_c");
  const nowTemp = fuseNowTemperature(qc.observations, {
    now,
    city: { lat: city.lat, lon: city.lon, elevM: city.elevM, radiusKm: city.radiusKm },
    ...(modelTemp ? { model: { source: "open-meteo-forecast/best_match", value: modelTemp.value, validAt: modelTemp.validAt } } : {}),
  });
  diag.notes.push(...nowTemp.notes);
  if (nowTemp.tempC === undefined) return fail("no-temperature");
  const tempC = nowTemp.tempC;

  // ---- other "now" fields: fresh stations near the city, else the baseline model
  const near = stationObs.filter(
    (o) =>
      !o.flags.includes("forecast") &&
      (now.getTime() - Date.parse(o.validAt)) / 60_000 <= STATION_MAX_AGE_MIN &&
      Date.parse(o.validAt) <= now.getTime() + 5 * 60_000 &&
      distKm(city.lat, city.lon, o.lat, o.lon) <= city.radiusKm * 1.5
  );
  const newestPerStation = (v: Variable): number[] => {
    const m = new Map<string, Observation>();
    for (const o of near) {
      if (o.variable !== v) continue;
      const k = `${o.source}|${o.stationId}`;
      const p = m.get(k);
      if (!p || o.validAt > p.validAt) m.set(k, o);
    }
    return [...m.values()].map((o) => o.value);
  };
  const stationMedian = (v: Variable): number | undefined => {
    const xs = newestPerStation(v);
    return xs.length ? median(xs) : undefined;
  };
  const rhStation = stationMedian("rh_pct");
  const windStation = stationMedian("wind_kmh");
  const rhPct = rhStation ?? model("rh_pct")?.value;
  const windKmh = windStation ?? model("wind_kmh")?.value;
  const gustKmh = stationMedian("gust_kmh") ?? model("gust_kmh")?.value;
  const dirs = newestPerStation("wind_dir_deg");
  let windDir: number | undefined;
  if (dirs.length) {
    const x = dirs.reduce((a, d) => a + Math.cos((d * Math.PI) / 180), 0);
    const y = dirs.reduce((a, d) => a + Math.sin((d * Math.PI) / 180), 0);
    windDir = (Math.round((Math.atan2(y, x) * 180) / Math.PI) + 360) % 360;
  } else windDir = model("wind_dir_deg")?.value;
  if (windKmh === undefined || windDir === undefined) return fail("no-wind");
  const precipMmH = stationMedian("precip_mm_h");
  const code = model("weather_code")?.value;
  const isDayV = model("is_day")?.value;
  if (code === undefined || isDayV === undefined) return fail("no-weather-code");

  const condition = deriveCondition(
    { tempC, code, precipMmH, cloudCoverPct: model("cloud_cover_pct")?.value, snowLive: !NO_LIVE_SNOW.has(city.slug) },
    { log: (m) => diag.conditionLog.push(m) }
  );
  const feels = feelsLike(tempC, rhPct, windKmh);

  // ---- hourly: equal-weight mean of independent models (M1). best_match is a baseline duplicate: fallback only.
  const modelIds = [...new Set(all.filter((o) => o.variable === "temp_c" && o.stationId.startsWith("model:") && o.stationId !== BASELINE_ID && o.source === "open-meteo-forecast").map((o) => o.stationId))];
  const pointsOf = (id: string) =>
    all
      .filter((o) => o.stationId === id && o.variable === "temp_c" && o.source === "open-meteo-forecast")
      .map((o) => ({ t: o.validAt, tempC: o.value }))
      .sort((a, b) => a.t.localeCompare(b.t));
  const sources: SourceForecast[] = modelIds.map((id) => ({ source: id, points: pointsOf(id), qcPassRate: 1, fresh: true }));
  sources.push({ source: BASELINE_ID, points: pointsOf(BASELINE_ID), qcPassRate: 1, fresh: false }); // fallback only, never averaged
  const fused = fuseForecast("M1", { issuedAt: now, tz: city.tz, baselineSource: BASELINE_ID, sources });
  const codeAt = new Map(baseline.filter((o) => o.variable === "weather_code").map((o) => [o.validAt, o.value]));
  const windAt = new Map(baseline.filter((o) => o.variable === "wind_kmh").map((o) => [o.validAt, o.value]));
  const season = seasonOf(now, city.tz);
  const hourlyAll = fused.points
    .map((p) => {
      const c = codeAt.get(p.t);
      const w = windAt.get(p.t);
      if (c === undefined || w === undefined) return null;
      const leadH = (Date.parse(p.t) - now.getTime()) / HOUR;
      const band = leadH >= 0 ? getBand(city.slug, leadBucket(leadH), season) : undefined;
      return { t: p.t, tempC: p.tempC, code: c, windKmh: w, ...applyBand(p.tempC, band) };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
  const hourly = hourlyAll.filter((h) => Date.parse(h.t) >= now.getTime() - HOUR);
  const daily = dailyFromHourly(hourlyAll.map((h) => ({ t: h.t, tempC: h.tempC, code: h.code })), city.tz)
    .filter((d) => !d.flags.includes("partial-day"))
    .map((d) => ({ date: d.date, hiC: d.hiC, loC: d.loC, code: d.code }));

  // ---- air quality
  const aqInput = all.filter((o) => ["pm25_ugm3", "pm10_ugm3", "o3_ugm3", "no2_ugm3", "so2_ugm3", "co_mgm3"].includes(o.variable));
  const aqb = buildCityAq(aqInput, { now, city: { lat: city.lat, lon: city.lon, radiusKm: city.radiusKm }, ...(opts.aq ?? {}) });
  diag.flags.push(...aqb.flags);

  // ---- heat (estimated from the baseline model; observed WBGT is a validation target, not a headline)
  const ghi = model("shortwave_wm2")?.value;
  const pressure = model("pressure_hpa")?.value;
  const wbgt =
    rhPct !== undefined && ghi !== undefined && pressure !== undefined
      ? estimateWbgt({ at: now, latDeg: city.lat, lonDeg: city.lon, tempC, rhPct, pressureHPa: pressure, wind10Ms: windKmh / 3.6, ghiWm2: ghi }, wbgtSchemeFor(city.slug))
      : undefined;

  const asOfMs = Math.max(
    ...all.filter((o) => !o.flags.includes("forecast") && Date.parse(o.validAt) <= now.getTime() + 5 * 60_000).map((o) => Date.parse(o.validAt)),
    0
  );

  const snapshot: CitySnapshot = {
    schema: 1,
    city: city.slug,
    asOf: new Date(asOfMs || now.getTime()).toISOString(),
    generatedAt: now.toISOString(),
    tz: city.tz,
    now: {
      tempC,
      feelsC: storeTempC(feels.feelsC),
      ...(rhPct !== undefined ? { rhPct: Math.round(rhPct) } : {}),
      windKmh: Math.round(windKmh * 10) / 10,
      ...(gustKmh !== undefined ? { gustKmh: Math.round(gustKmh * 10) / 10 } : {}),
      windDirDeg: windDir,
      ...(precipMmH !== undefined ? { precipMmH: Math.round(precipMmH * 100) / 100 } : {}),
      code,
      isDay: isDayV === 1,
      sunrise: sun.sunrise,
      sunset: sun.sunset,
      condition,
      temp: {
        n: nowTemp.n,
        spreadC: nowTemp.spreadC,
        ageMin: nowTemp.ageMin,
        method: nowTemp.method,
        flags: nowTemp.flags,
        ...(nowTemp.used.length > 0 ? { nearestStationKm: Math.min(...nowTemp.used.map((u) => u.distanceKm)) } : {}),
      },
      basis: {
        temp: nowTemp.kind === "observed" ? "observed" : "modelled",
        wind: windStation !== undefined ? "observed" : "modelled",
        ...(rhPct !== undefined ? { rh: rhStation !== undefined ? ("observed" as const) : ("modelled" as const) } : {}),
      },
    },
    hourly,
    daily,
    aq: aqb.aq,
    ...(wbgt ? { wbgt } : {}),
    ...(model("uv_index") ? { uv: Math.max(0, Math.round(model("uv_index")!.value * 10) / 10) } : {}),
    provenance: buildProvenance(opts.results, {
      "open-meteo-forecast": [`best_match used as a baseline only, ${modelIds.length} independent models averaged`],
    }),
  };
  return { snapshot, diagnostics: diag };
}

