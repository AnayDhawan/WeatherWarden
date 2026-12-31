// City air-quality aggregation: QC, source tiers, station median per hour, model fallback, headline US AQI from the NowCast.
// Hour bucket b = floor(age / 1 h), so bucket 0 is the current hour. Series are newest first.
import type { CitySnapshot, Observation, Variable } from "../types";
import { qcAirQuality } from "../qc/aq";
import { aqTierOf } from "./aq-tiers";
import { detectAqEvents, type KnownEventWindow } from "./aq-events";
import { nowcast, type NowCastResult } from "../../aqi/nowcast";
import { usAqi, type UsAqiInput } from "../../aqi/us";
import { cpcbAqi } from "../../aqi/cpcb";
import { eaqi } from "../../aqi/eaqi";
import { daqi } from "../../aqi/daqi";
import { mean, median } from "../../aqi/math";

export type AqKey = "pm25" | "pm10" | "o3" | "no2" | "so2" | "co";
const KEY_OF: Partial<Record<Variable, AqKey>> = {
  pm25_ugm3: "pm25",
  pm10_ugm3: "pm10",
  o3_ugm3: "o3",
  no2_ugm3: "no2",
  so2_ugm3: "so2",
  co_mgm3: "co",
};
const KEYS: AqKey[] = ["pm25", "pm10", "o3", "no2", "so2", "co"];

export type AqCity = { lat: number; lon: number; radiusKm: number };
export type LocalIndex = "cpcb" | "eaqi" | "daqi";

export type BuildAqOptions = {
  now: Date;
  city: AqCity;
  /** Settings: use one source id instead of the blend. A disabled or unknown source is refused. */
  source?: string;
  /** Settings: also compute a local index. Never the headline. */
  local?: LocalIndex;
  /** Caller-supplied event windows (no dates are built in). */
  knownEventWindows?: readonly KnownEventWindow[];
};

export type AqBuild = {
  aq: CitySnapshot["aq"];
  /** Notes for provenance: single-station, modelled-fallback, source-disabled:<id>, event:*, ... */
  flags: string[];
  detail: {
    stations: Array<{ source: string; id: string; km: number }>;
    /** City hourly series per pollutant, newest first, 24 entries, null = no data. ug/m3 (CO mg/m3). */
    hourly: Partial<Record<AqKey, Array<number | null>>>;
    nowcast: { pm25?: NowCastResult; pm10?: NowCastResult };
    qc: Record<string, number>;
  };
};

const HOUR = 3600_000;
const FRESH_MS = 3 * HOUR;
const HOURS = 24;

/** Two stations of different sources closer than this are one physical site. */
const COLOCATED_KM = 0.3;

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** First non-null among the newest 3 hourly values (a reading no older than 3 h). */
function latest(series: ReadonlyArray<number | null> | undefined): number | undefined {
  if (!series) return undefined;
  for (let i = 0; i < 3; i++) if (series[i] !== null && series[i] !== undefined) return series[i]!;
  return undefined;
}

/** Mean of the newest `n` hours if at least `min` are present. */
function windowMean(series: ReadonlyArray<number | null> | undefined, n: number, min: number): number | undefined {
  if (!series) return undefined;
  const v = series.slice(0, n).filter((x): x is number => x !== null && x !== undefined);
  return v.length >= min ? mean(v) : undefined;
}

function hourlyCity(obs: readonly Observation[], key: AqKey, nowMs: number): Array<number | null> {
  const perStation = new Map<string, Map<number, number[]>>();
  for (const o of obs) {
    if (KEY_OF[o.variable] !== key) continue;
    const age = Math.max(0, nowMs - Date.parse(o.validAt));
    const b = Math.floor(age / HOUR);
    if (b >= HOURS) continue;
    const sk = `${o.source}|${o.stationId}`;
    const m = perStation.get(sk) ?? new Map<number, number[]>();
    const arr = m.get(b) ?? [];
    arr.push(o.value);
    m.set(b, arr);
    perStation.set(sk, m);
  }
  const out: Array<number | null> = [];
  for (let b = 0; b < HOURS; b++) {
    const vals: number[] = [];
    for (const m of perStation.values()) {
      const a = m.get(b);
      if (a) vals.push(mean(a));
    }
    out.push(vals.length ? median(vals) : null);
  }
  return out;
}

export function buildCityAq(input: readonly Observation[], opts: BuildAqOptions): AqBuild {
  const nowMs = opts.now.getTime();
  const flags: string[] = [];
  const addFlag = (f: string) => {
    if (!flags.includes(f)) flags.push(f);
  };

  // 1. QC
  const qc = qcAirQuality(input, { now: opts.now });

  // 2. Tiers
  const stationObs: Observation[] = [];
  let modelObs: Observation[] = [];
  for (const o of qc.passed) {
    const tier = aqTierOf(o.source);
    if (!tier) {
      addFlag(`source-unclassified:${o.source}`);
      continue;
    }
    if (!tier.enabled) {
      addFlag(`source-disabled:${o.source}`);
      continue;
    }
    // Current aggregates use elapsed hours, never a future forecast or another city's grid.
    if (Date.parse(o.validAt) > nowMs) { addFlag("future-aq-excluded"); continue; }
    if (!Number.isFinite(o.lat) || !Number.isFinite(o.lon) || Math.abs(o.lat) > 90 || Math.abs(o.lon) > 180 ||
        haversineKm(opts.city.lat, opts.city.lon, o.lat, o.lon) > opts.city.radiusKm) {
      addFlag("aq-outside-radius"); continue;
    }
    (tier.kind === "model" ? modelObs : stationObs).push(o);
  }

  // Settings: single source. Refused when disabled or unknown (already flagged above if present).
  let pool = stationObs;
  if (opts.source && opts.source !== "blend") {
    const t = aqTierOf(opts.source);
    if (!t) addFlag(`source-unclassified:${opts.source}`);
    else if (!t.enabled) addFlag(`source-disabled:${opts.source}`);
    else if (t.kind === "model") { pool = []; modelObs = modelObs.filter((o) => o.source === opts.source); }
    else { pool = stationObs.filter((o) => o.source === opts.source); modelObs = []; }
  }

  // 3. Radius and freshness
  const stations = new Map<string, { source: string; id: string; km: number; fresh: boolean; lat: number; lon: number }>();
  const inRadius: Observation[] = [];
  for (const o of pool) {
    const km = haversineKm(opts.city.lat, opts.city.lon, o.lat, o.lon);
    if (km > opts.city.radiusKm) continue;
    inRadius.push(o);
    const k = `${o.source}|${o.stationId}`;
    const s = stations.get(k) ?? { source: o.source, id: o.stationId, km, fresh: false, lat: o.lat, lon: o.lon };
    const age = nowMs - Date.parse(o.validAt);
    if (age < FRESH_MS) s.fresh = true;
    stations.set(k, s);
  }
  // The same monitor can arrive from two sources (a US consulate monitor from AirNow and again through OpenAQ). Within 0.3 km of one already kept, a
  // station of another source is the same site and counts once; the direct source wins over the aggregator.
  const freshKeys = new Set<string>();
  const kept: Array<{ source: string; lat: number; lon: number }> = [];
  const fresh = [...stations.entries()].filter(([, s]) => s.fresh).sort((a, b) => Number(a[1].source === "openaq") - Number(b[1].source === "openaq") || a[1].km - b[1].km);
  for (const [k, s] of fresh) {
    if (kept.some((x) => x.source !== s.source && haversineKm(x.lat, x.lon, s.lat, s.lon) < COLOCATED_KM)) {
      addFlag("colocated-collapsed");
      continue;
    }
    freshKeys.add(k);
    kept.push(s);
  }
  const used = inRadius.filter((o) => freshKeys.has(`${o.source}|${o.stationId}`));

  let kind: "observed" | "modelled" | "none";
  let series: Observation[];
  if (freshKeys.size > 0) {
    kind = "observed";
    series = used;
    if (freshKeys.size === 1) addFlag("single-station");
  } else if (modelObs.some((o) => nowMs - Date.parse(o.validAt) < FRESH_MS)) {
    kind = "modelled";
    series = modelObs;
    addFlag("modelled-fallback");
  } else {
    kind = "none";
    if (modelObs.length) addFlag("model-aq-stale");
    series = [];
  }

  const usedStations = [...stations.entries()].filter(([k]) => freshKeys.has(k)).map(([, s]) => ({ source: s.source, id: s.id, km: s.km }));

  // 4. Hourly city series
  const hourly: Partial<Record<AqKey, Array<number | null>>> = {};
  for (const key of KEYS) {
    const h = hourlyCity(series, key, nowMs);
    if (h.some((v) => v !== null)) hourly[key] = h;
  }

  const aq: CitySnapshot["aq"] = {
    stationsUsed: kind === "observed" ? freshKeys.size : 0,
    ageMin: 0,
    kind,
  };
  if (kind === "observed" && usedStations.length) aq.nearestStationKm = Math.min(...usedStations.map((s) => s.km));
  if (series.length) {
    const newest = Math.max(...series.map((o) => Date.parse(o.validAt)));
    aq.ageMin = Math.max(0, Math.floor((nowMs - newest) / 60_000));
  }
  for (const key of KEYS) {
    const v = latest(hourly[key]);
    if (v !== undefined) aq[key] = v;
  }

  // 5. Headline US AQI
  const nc: AqBuild["detail"]["nowcast"] = {};
  if (kind !== "none") {
    const inp: UsAqiInput = {};
    for (const p of ["pm25", "pm10"] as const) {
      if (!hourly[p]) continue;
      const r = nowcast(hourly[p]!, p);
      nc[p] = r;
      if (r.concentration !== null) inp[p] = r.concentration;
      else if (kind === "modelled") {
        const raw = latest(hourly[p]);
        if (raw !== undefined) {
          inp[p] = raw;
          addFlag("modelled-no-nowcast");
        }
      } else addFlag(`nowcast-invalid:${p}`);
    }
    const o3 = kind === "observed" ? windowMean(hourly.o3, 8, 6) : latest(hourly.o3);
    if (o3 !== undefined) inp.o3 = o3;
    if (kind === "observed") {
      const o31 = latest(hourly.o3);
      if (o31 !== undefined) inp.o3_1h = o31;
    }
    const no2 = latest(hourly.no2);
    if (no2 !== undefined) inp.no2 = no2;
    const so2 = latest(hourly.so2);
    if (so2 !== undefined) inp.so2 = so2;
    const co = kind === "observed" ? windowMean(hourly.co, 8, 6) : latest(hourly.co);
    if (co !== undefined) inp.co = co;

    const us = usAqi(inp);
    if (us) {
      aq.usAqi = { value: us.value, band: us.band, pollutant: us.pollutant, method: us.method };
      us.flags.forEach(addFlag);
    }

    // 6. Local index (settings only)
    if (opts.local) {
      const unavailable = (why: string) => addFlag(`local-index-unavailable:${why}`);
      if (opts.local === "cpcb") {
        const r = cpcbAqi({ pm25: hourly.pm25, pm10: hourly.pm10, no2: hourly.no2, so2: hourly.so2, o3: hourly.o3, co: hourly.co });
        r.flags.forEach(addFlag);
        if (r.value === undefined) {
          unavailable(r.flags.find((f) => f === "fewer-than-3-pollutants" || f === "no-particulate-matter") ?? "insufficient-data");
        } else aq.local = { scale: "CPCB NAQI", value: r.value, band: r.band!, method: r.method };
      } else if (opts.local === "eaqi") {
        const r = eaqi({ pm25: latest(hourly.pm25), pm10: latest(hourly.pm10), o3: latest(hourly.o3), no2: latest(hourly.no2), so2: latest(hourly.so2) });
        if (r) aq.local = { scale: "EAQI", value: r.index, band: r.band, method: r.method };
        else unavailable("no-data");
      } else {
        const r = daqi({
          pm25: windowMean(hourly.pm25, 24, 18),
          pm10: windowMean(hourly.pm10, 24, 18),
          o3: windowMean(hourly.o3, 8, 6),
          no2: latest(hourly.no2),
        });
        if (r) aq.local = { scale: "UK DAQI", value: r.index, band: r.band, method: r.method };
        else unavailable("no-data");
      }
    }
  }

  // 7. Events: flags only
  detectAqEvents({ pm25: hourly.pm25, pm10: hourly.pm10 }, { now: opts.now, knownWindows: opts.knownEventWindows }).forEach(addFlag);

  return { aq, flags, detail: { stations: usedStations, hourly, nowcast: nc, qc: qc.summary } };
}
