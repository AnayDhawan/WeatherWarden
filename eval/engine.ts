import { fuseForecast, type FusionMethod, type SourceStats } from "../web/src/lib/data/fusion/temp-forecast.ts";
import { LEAD_BUCKETS_H, MIN_PAIRED_HOURS, seasonOf } from "../web/src/lib/data/fusion/temp-uncertainty.ts";
import { localDate, localParts } from "../web/src/lib/data/time.ts";

export const METHODS: FusionMethod[] = ["M0", "M1", "M2", "M3", "M4"];
export const BASELINE = "model:best_match";
const HOUR = 3600000;
const DAY = 24 * HOUR;
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

export type Forecast = { source: string; valueC: number; availableAt: string };
export type Row = {
  stationId: string;
  issuedAt: string;
  validAt: string;
  observedAvailableAt: string;
  observedC: number;
  forecasts: Forecast[];
};
export type Dataset = {
  schema: 1;
  city: string;
  tz: string;
  kind: "fixture" | "observations";
  provenance: string[];
  rows: Row[];
};
export type Pair = {
  stationId: string; issuedAt: string; validAt: string; observedAvailableAt: string; leadH: number; season: string;
  hour: number; observedC: number; extremeThresholdC: number | null;
  estimates: Partial<Record<FusionMethod, number>>;
  persistenceC: number | null; hourlyClimatologyC: number | null;
  fallback: FusionMethod[];
};

function stamp(value: string) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString() !== value) {
    throw new Error("expected canonical UTC timestamp");
  }
  return Date.parse(value);
}
function temp(v: number) {
  return typeof v === "number" && Number.isFinite(v) && v >= -90 && v <= 60;
}
function identifier(v: string) {
  return typeof v === "string" && /^[A-Za-z0-9][A-Za-z0-9:_-]{0,99}$/.test(v);
}
export function percentile(values: number[], p: number): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(p * sorted.length) - 1)];
}
export function validate(data: Dataset) {
  if (!data || data.schema !== 1 || !identifier(data.city) || typeof data.tz !== "string" || !data.tz || !["fixture", "observations"].includes(data.kind) || !Array.isArray(data.rows) ||
      !Array.isArray(data.provenance) || !data.provenance.length || data.provenance.some(x => typeof x !== "string" || !x.trim())) throw new Error("invalid dataset");
  new Intl.DateTimeFormat("en", { timeZone: data.tz }).format(0);
  const seen = new Set<string>();
  const observations = new Map<string, string>();
  for (const r of data.rows) {
    if (!r || !identifier(r.stationId) || !temp(r.observedC) || !Array.isArray(r.forecasts)) throw new Error("invalid row");
    const issued = stamp(r.issuedAt), valid = stamp(r.validAt), available = stamp(r.observedAvailableAt);
    const lead = (valid - issued) / HOUR;
    if (valid % HOUR !== 0 || !(LEAD_BUCKETS_H as readonly number[]).includes(lead) || available < valid) throw new Error("invalid lead or observation availability");
    const key = r.stationId + "|" + r.validAt + "|" + lead;
    if (seen.has(key)) throw new Error("duplicate station/valid-time/lead");
    seen.add(key);
    const obsKey = r.stationId + "|" + r.validAt;
    const obs = r.observedC + "|" + r.observedAvailableAt;
    if (observations.has(obsKey) && observations.get(obsKey) !== obs) throw new Error("conflicting observation");
    observations.set(obsKey, obs);
    const models = new Set<string>();
    for (const f of r.forecasts) {
      if (!f || !identifier(f.source) || !f.source.startsWith("model:") || !temp(f.valueC) || stamp(f.availableAt) > issued || models.has(f.source)) {
        throw new Error("invalid, duplicate or late forecast");
      }
      models.add(f.source);
    }
  }
}

function dayNumber(t: string, tz: string) {
  return Date.parse(localDate(t, tz) + "T00:00:00.000Z") / DAY;
}
function uniqueObservations(rows: Row[]) {
  return [...new Map(rows.map(r => [r.stationId + "|" + r.validAt, r])).values()];
}

export function fitStats(rows: Row[], tz: string, hourOf = (t: string) => localParts(t, tz).hour): Record<string, SourceStats> {
  const sums = new Map<string, { leads: Map<string, number[]>; hours: Map<number, Map<string, number[]>> }>();
  for (const r of rows) {
    const lead = String((Date.parse(r.validAt) - Date.parse(r.issuedAt)) / HOUR);
    const hour = hourOf(r.validAt);
    for (const f of r.forecasts) {
      const entry = sums.get(f.source) ?? { leads: new Map(), hours: new Map() };
      const e = f.valueC - r.observedC;
      if (!entry.leads.has(lead)) entry.leads.set(lead, []);
      entry.leads.get(lead)!.push(Math.abs(e));
      if (!entry.hours.has(hour)) entry.hours.set(hour, new Map());
      const times = entry.hours.get(hour)!;
      const key = r.stationId + "|" + r.validAt;
      if (!times.has(key)) times.set(key, []);
      times.get(key)!.push(e);
      sums.set(f.source, entry);
    }
  }
  return Object.fromEntries([...sums].map(([source, v]) => [source, {
    mae: Object.fromEntries([...v.leads].map(([k, es]) => [k, mean(es)])),
    biasByHour: Array.from({ length: 24 }, (_, h) => {
      const times = v.hours.get(h);
      // Multiple lead forecasts of one station-hour are correlated, not new reference hours.
      const es = times ? [...times.values()].map(mean) : [];
      return es.length ? { bias: mean(es), n: es.length } : undefined;
    }),
  }]));
}

export function holdoutStation(rows: Row[], seed: number): string | null {
  if (!Number.isSafeInteger(seed)) throw new Error("seed must be an integer");
  const stations = [...new Set(rows.map(r => r.stationId))].sort();
  if (stations.length < 4) return null;
  let hash = 2166136261;
  for (const c of String(seed)) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return stations[(hash >>> 0) % stations.length];
}

export function evaluate(data: Dataset, from: string, to: string, lookbackDays = 30, heldOut?: string): Pair[] {
  validate(data);
  const begin = stamp(from), end = stamp(to);
  if (begin >= end || !Number.isInteger(lookbackDays) || lookbackDays < 1) throw new Error("invalid evaluation window");
  const rows = [...data.rows].sort((a, b) => a.issuedAt.localeCompare(b.issuedAt) || a.validAt.localeCompare(b.validAt) || a.stationId.localeCompare(b.stationId));
  if (heldOut && (!rows.some(r => r.stationId === heldOut) || new Set(rows.map(r => r.stationId)).size < 4)) throw new Error("invalid spatial holdout");
  const byStation = new Map<string, Row[]>();
  for (const o of uniqueObservations(rows)) {
    if (!byStation.has(o.stationId)) byStation.set(o.stationId, []);
    byStation.get(o.stationId)!.push(o);
  }
  for (const obs of byStation.values()) obs.sort((a,b)=>a.validAt.localeCompare(b.validAt));
  const dayCache = new Map<string, number>();
  const dayOf = (t: string) => {
    if (!dayCache.has(t)) dayCache.set(t, dayNumber(t, data.tz));
    return dayCache.get(t)!;
  };
  const hours = new Map<string, number>();
  const hourOf = (t: string) => {
    if (!hours.has(t)) hours.set(t, localParts(t, data.tz).hour);
    return hours.get(t)!;
  };
  // Index once; a rolling fit visits only its 30-day window, not the entire archive.
  const training = new Map<string, Row[]>();
  for (const r of rows) {
    if (heldOut && r.stationId === heldOut) continue;
    const k = (heldOut ? "spatial" : r.stationId) + "|" + dayOf(r.validAt);
    if (!training.has(k)) training.set(k, []);
    training.get(k)!.push(r);
  }
  const cache = new Map<string, { stats: Record<string, SourceStats>; hourly: (number | null)[]; p95: number | null }>();
  const out: Pair[] = [];
  for (const r of rows) {
    const t = Date.parse(r.validAt);
    if (t < begin || t >= end || (heldOut && r.stationId !== heldOut)) continue;
    const day = dayOf(r.issuedAt);
    const key = r.stationId + "|" + day;
    let fitted = cache.get(key);
    if (!fitted) {
      const train: Row[] = [];
      for (let d=day-lookbackDays; d<day; d++) for (const x of training.get((heldOut ? "spatial" : r.stationId)+"|"+d) ?? []) {
        if (dayOf(x.observedAvailableAt) < day) train.push(x);
      }
      const obs = uniqueObservations(train);
      const hourly = Array.from({length:24}, () => [] as number[]);
      for (const o of obs) hourly[hourOf(o.validAt)].push(o.observedC);
      fitted = { stats: fitStats(train, data.tz, hourOf), hourly: hourly.map(v => v.length ? mean(v) : null),
        p95: percentile(obs.map(o => o.observedC), .95) };
      cache.set(key, fitted);
    }
    const leadH = (t - Date.parse(r.issuedAt)) / HOUR;
    const hour = hourOf(r.validAt);
    const estimates: Pair["estimates"] = {};
    const fallback: FusionMethod[] = [];
    const sources = [...r.forecasts].sort((a,b) => a.source.localeCompare(b.source)).map(f => ({
      source: f.source, points: [{ t: r.validAt, tempC: f.valueC }], qcPassRate: 1, fresh: f.source !== BASELINE,
    }));
    for (const method of METHODS) {
      // M1 is the exact current production default, which receives no learned stats.
      const point = fuseForecast(method, {
        issuedAt: new Date(r.issuedAt), tz: data.tz, baselineSource: BASELINE, sources,
        ...(method === "M2" || method === "M3" || method === "M4" ? { stats: fitted.stats } : {}),
      }).points[0];
      if (point && Number.isFinite(point.tempC)) {
        estimates[method] = point.tempC;
        if (point.flags.includes("no-reliable-sources")) fallback.push(method);
      }
    }
    const history = byStation.get(r.stationId) ?? [];
    let left = 0, right = history.length;
    while (left < right) {
      const mid = Math.floor((left + right) / 2);
      if (history[mid].validAt < r.issuedAt) left = mid + 1;
      else right = mid;
    }
    let persistent: Row | undefined;
    if (!heldOut) for (let i=left-1;i>=0;i--) {
      if (Date.parse(r.issuedAt)-Date.parse(history[i].validAt)>24*HOUR) break;
      if (history[i].observedAvailableAt<=r.issuedAt) { persistent=history[i]; break; }
    }
    out.push({ stationId:r.stationId, issuedAt:r.issuedAt, validAt:r.validAt, observedAvailableAt:r.observedAvailableAt, leadH, hour,
      season:seasonOf(new Date(r.validAt), data.tz), observedC:r.observedC, estimates, fallback,
      extremeThresholdC:heldOut ? null : fitted.p95,
      persistenceC:persistent && Date.parse(r.issuedAt)-Date.parse(persistent.validAt)<=HOUR*24 ? persistent.observedC : null,
      hourlyClimatologyC:!heldOut ? fitted.hourly[hour] : null });
  }
  return out;
}

export function summarize(pairs: Pair[], method: FusionMethod, publishable: boolean) {
  // Common support across M0-M4, not a different set of easier hours for each model.
  const comparable = pairs.filter(p => METHODS.every(m => p.estimates[m] !== undefined));
  const nHours = new Set(comparable.map(p => p.validAt)).size;
  const counts = {nRows:pairs.length, nAvailable:pairs.filter(p => p.estimates[method] !== undefined).length,
    nFallback:comparable.filter(p => p.fallback?.includes(method)).length, nPairs:comparable.length, nHours};
  if (!publishable || nHours < MIN_PAIRED_HOURS) return {
    status: !publishable ? "unvalidated" : "insufficient-data",
    ...counts, metrics: null,
  };
  const error = comparable.map(p => p.estimates[method]! - p.observedC);
  const extremes = comparable.filter(p => p.extremeThresholdC !== null && p.observedC >= p.extremeThresholdC);
  const skill = (key: "persistenceC" | "hourlyClimatologyC") => {
    const same = comparable.filter(p => p[key] !== null);
    const hours = new Set(same.map(p => p.validAt)).size;
    if (hours < MIN_PAIRED_HOURS) return null;
    const base = mean(same.map(p => Math.abs(p[key]! - p.observedC)));
    return base > 0 ? 1 - mean(same.map(p => Math.abs(p.estimates[method]! - p.observedC))) / base : null;
  };
  return {status:"research-only", ...counts,
    metrics:{maeC:mean(error.map(Math.abs)), rmseC:Math.sqrt(mean(error.map(e=>e*e))), biasC:mean(error),
      p90AbsC:percentile(error.map(Math.abs),.9),
      hotExtremeBiasC:new Set(extremes.map(p=>p.validAt)).size>=MIN_PAIRED_HOURS ? mean(extremes.map(p=>p.estimates[method]!-p.observedC)) : null,
      nHotPairs:extremes.length, skillVsPersistence:skill("persistenceC"), skillVsHourlyClimatology:skill("hourlyClimatologyC") }};
}
