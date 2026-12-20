// Air-quality QC, pure: every observation comes back with flags added, `passed` has no blocking flag. Thresholds are [PROPOSED].
// Blocking: qc:range, qc:negative, qc:future, qc:duplicate, qc:flatline. Non-blocking: qc:stale (over 3 h), qc:spike (may be a real event), qc:pm25-gt-pm10.
// Observations arrive in ug/m3 (CO mg/m3); unit conversion from ppb is the adapter's job (aqi/units.ts).
import type { Observation, Variable } from "../types";
import { mean, median } from "../../aqi/math";

export const AQ_VARIABLES: readonly Variable[] = ["pm25_ugm3", "pm10_ugm3", "o3_ugm3", "no2_ugm3", "so2_ugm3", "co_mgm3"];

export const AQ_BLOCKING_FLAGS: readonly string[] = ["qc:range", "qc:negative", "qc:future", "qc:duplicate", "qc:flatline"];

/** [PROPOSED] upper plausibility bounds, same units as the variable (CO in mg/m3). */
export const AQ_MAX_PLAUSIBLE: Readonly<Record<string, number>> = {
  pm25_ugm3: 2000,
  pm10_ugm3: 3000,
  o3_ugm3: 1000,
  no2_ugm3: 4000,
  so2_ugm3: 5000,
  co_mgm3: 150,
};

export type AqQcOptions = {
  now: Date;
  /** Minutes after which an observation is stale. Default 180 (3 h). */
  staleMin?: number;
  /** Consecutive identical hourly readings that count as a flatline. Default 6. */
  flatlineRun?: number;
  /** Spike: value above this multiple of the rolling median ... Default 5. */
  spikeMedianRatio?: number;
  /** ... and above mean + this many standard deviations. Default 3. */
  spikeSigma?: number;
  /** PM2.5 above this multiple of PM10 is physically suspect. Default 1.1. */
  pmRatio?: number;
};

export type AqQcResult = {
  /** One per input, same order, new objects with flags added. */
  observations: Observation[];
  /** Air-quality observations with no blocking flag. */
  passed: Observation[];
  /** Flag name to count over all outputs. */
  summary: Record<string, number>;
};

export function isAqBlocked(o: Pick<Observation, "flags">): boolean {
  return o.flags.some((f) => AQ_BLOCKING_FLAGS.includes(f));
}

const HOUR = 3600_000;
const seriesKey = (o: Observation) => `${o.source}|${o.stationId}|${o.variable}`;

export function qcAirQuality(input: readonly Observation[], opts: AqQcOptions): AqQcResult {
  const staleMs = (opts.staleMin ?? 180) * 60_000;
  const flatRun = opts.flatlineRun ?? 6;
  const spikeRatio = opts.spikeMedianRatio ?? 5;
  const spikeSigma = opts.spikeSigma ?? 3;
  const pmRatio = opts.pmRatio ?? 1.1;
  const nowMs = opts.now.getTime();

  const out: Observation[] = input.map((o) => ({ ...o, flags: [...o.flags] }));
  const add = (o: Observation, flag: string) => {
    if (!o.flags.includes(flag)) o.flags.push(flag);
  };
  const aq = (o: Observation) => AQ_VARIABLES.includes(o.variable);

  // Per-observation rules and duplicates.
  const seen = new Set<string>();
  for (const o of out) {
    if (!aq(o)) continue;
    const t = Date.parse(o.validAt);
    if (!Number.isFinite(o.value)) add(o, "qc:range");
    else {
      if (o.value < 0) add(o, "qc:negative");
      else if (o.value > (AQ_MAX_PLAUSIBLE[o.variable] ?? Infinity)) add(o, "qc:range");
    }
    if (!Number.isFinite(t)) add(o, "qc:range");
    else {
      if (nowMs - t > staleMs) add(o, "qc:stale");
      if (t - nowMs > 10 * 60_000) add(o, "qc:future");
    }
    const key = `${seriesKey(o)}|${o.validAt}`;
    if (seen.has(key)) add(o, "qc:duplicate");
    else seen.add(key);
  }

  // Series rules: group by source + station + variable, ordered in time.
  const groups = new Map<string, Observation[]>();
  for (const o of out) {
    if (!aq(o) || o.flags.includes("qc:duplicate") || !Number.isFinite(o.value) || !Number.isFinite(Date.parse(o.validAt))) continue;
    const k = seriesKey(o);
    const g = groups.get(k);
    if (g) g.push(o);
    else groups.set(k, [o]);
  }
  for (const g of groups.values()) {
    g.sort((a, b) => Date.parse(a.validAt) - Date.parse(b.validAt));

    // Flatline: runs of identical values on a (roughly) hourly cadence.
    let start = 0;
    for (let i = 1; i <= g.length; i++) {
      const continues =
        i < g.length && g[i].value === g[i - 1].value && Date.parse(g[i].validAt) - Date.parse(g[i - 1].validAt) <= 1.5 * HOUR;
      if (!continues) {
        if (i - start >= flatRun) for (let j = start; j < i; j++) add(g[j], "qc:flatline");
        start = i;
      }
    }

    // Spike: against the previous 24 h of the same series (needs 6 points). Flag only.
    for (let i = 0; i < g.length; i++) {
      const t = Date.parse(g[i].validAt);
      const prior = g.slice(0, i).filter((p) => t - Date.parse(p.validAt) <= 24 * HOUR && p.value >= 0).map((p) => p.value);
      if (prior.length < 6) continue;
      const m = median(prior);
      const mu = mean(prior);
      const sd = Math.sqrt(mean(prior.map((v) => (v - mu) ** 2)));
      if (m > 0 && g[i].value > spikeRatio * m && g[i].value > mu + spikeSigma * sd) add(g[i], "qc:spike");
    }
  }

  // PM2.5 against PM10 at the same station and time.
  const pm10At = new Map<string, Observation>();
  for (const o of out) if (o.variable === "pm10_ugm3" && Number.isFinite(o.value)) pm10At.set(`${o.source}|${o.stationId}|${o.validAt}`, o);
  for (const o of out) {
    if (o.variable !== "pm25_ugm3" || !Number.isFinite(o.value)) continue;
    const p10 = pm10At.get(`${o.source}|${o.stationId}|${o.validAt}`);
    if (p10 && o.value > pmRatio * p10.value) {
      add(o, "qc:pm25-gt-pm10");
      add(p10, "qc:pm25-gt-pm10");
    }
  }

  const summary: Record<string, number> = {};
  for (const o of out) for (const f of o.flags) if (f.startsWith("qc:")) summary[f] = (summary[f] ?? 0) + 1;
  const passed = out.filter((o) => aq(o) && !isAqBlocked(o));
  return { observations: out, passed, summary };
}

export type CompletenessOptions = {
  stationId: string;
  variable: Variable;
  asOf: Date;
  /** Window length in hours. Default 24. */
  hours?: number;
  /** Required fraction of hours with data. Default 0.75 (CPCB's own minimum is 16 of 24). */
  minFraction?: number;
};

export type Completeness = { hoursWithData: number; windowHours: number; fraction: number; ok: boolean };

/** Distinct hour buckets (hours before asOf) holding at least one observation for the station and variable. */
export function windowCompleteness(obs: readonly Observation[], o: CompletenessOptions): Completeness {
  const windowHours = o.hours ?? 24;
  const minFraction = o.minFraction ?? 0.75;
  const buckets = new Set<number>();
  for (const x of obs) {
    if (x.stationId !== o.stationId || x.variable !== o.variable || !Number.isFinite(x.value)) continue;
    const age = o.asOf.getTime() - Date.parse(x.validAt);
    if (!Number.isFinite(age) || age < 0 || age >= windowHours * HOUR) continue;
    buckets.add(Math.floor(age / HOUR));
  }
  const fraction = buckets.size / windowHours;
  return { hoursWithData: buckets.size, windowHours, fraction, ok: fraction >= minFraction - 1e-12 };
}
