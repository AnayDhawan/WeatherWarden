// Temperature QC, pure: records are copied with `flags` extended, nothing is dropped, only `temp_c` is checked. Thresholds are [PROPOSED].
// Reject flags (QC_REJECT_FLAGS) take a record out of the number; the suspect flag (step) is shown but still counts, a real front can be fast.
// With `cityElevM` the spatial check compares lapse-rate adjusted values, so a hill station is not an outlier for being cold.
import { adjustForElevation } from "../elevation";
import type { Observation } from "../types";
import { fToC, kToC } from "../units";

export const QC_REJECT_FLAGS = [
  "qc:range",
  "qc:climate-range",
  "qc:stale",
  "qc:future",
  "qc:duplicate",
  "qc:flatline",
  "qc:spatial",
] as const;

export type TempQcConfig = {
  now: Date;
  /** Global plausible range, degrees C. Default -90..60. */
  minC?: number;
  maxC?: number;
  /** Month (1-12, UTC month of the observation) to a plausible band for the city, or undefined for no opinion. */
  monthlyBand?: (month: number) => { minC: number; maxC: number } | undefined;
  /** Source id to its declared unit, for sources that report Fahrenheit or Kelvin. Default Celsius. */
  declaredUnit?: Record<string, "C" | "F" | "K">;
  /** Older than this at `now` is stale. Default 60. */
  staleAfterMin?: number;
  /** A jump larger than stepC between records at most stepWindowMin apart is suspect. Default 5 C in 10 min. */
  stepC?: number;
  stepWindowMin?: number;
  /** Identical values over at least this many hours (and at least 3 records) are a flatline. Default 3. */
  flatlineHours?: number;
  /** Spatial: more than spatialC from the median of at least spatialMinNeighbours others. Default 4 C, 3. */
  spatialC?: number;
  spatialMinNeighbours?: number;
  /** Neighbour records must be within this many minutes of the checked record. Default 15. */
  spatialWindowMin?: number;
  /** City reference elevation, enables the elevation-adjusted spatial comparison. */
  cityElevM?: number;
};

export type TempQcReport = {
  /** Count of records per qc flag. */
  flagCounts: Record<string, number>;
  checked: number;
};

const FLAG_UNIT_K = "qc:unit-converted-K";
const FLAG_UNIT_F = "qc:unit-converted-F";

const key = (o: Observation) => `${o.source}|${o.stationId}`;
const t = (o: Observation) => Date.parse(o.validAt);

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function qcPassed(o: Observation): boolean {
  return !o.flags.some((f) => (QC_REJECT_FLAGS as readonly string[]).includes(f));
}

/** Share of records per source that pass QC (for the "reliable source" rule, P2-05). */
export function qcPassRateBySource(obs: Observation[]): Record<string, number> {
  const tot: Record<string, number> = {};
  const ok: Record<string, number> = {};
  for (const o of obs) {
    tot[o.source] = (tot[o.source] ?? 0) + 1;
    if (qcPassed(o)) ok[o.source] = (ok[o.source] ?? 0) + 1;
  }
  return Object.fromEntries(Object.keys(tot).map((s) => [s, (ok[s] ?? 0) / tot[s]]));
}

export function qcTemperature(input: readonly Observation[], cfg: TempQcConfig): { observations: Observation[]; report: TempQcReport } {
  const minC = cfg.minC ?? -90;
  const maxC = cfg.maxC ?? 60;
  const staleAfterMin = cfg.staleAfterMin ?? 60;
  const stepC = cfg.stepC ?? 5;
  const stepWindowMin = cfg.stepWindowMin ?? 10;
  const flatMin = (cfg.flatlineHours ?? 3) * 60;
  const spatialC = cfg.spatialC ?? 4;
  const spatialN = cfg.spatialMinNeighbours ?? 3;
  const spatialWinMs = (cfg.spatialWindowMin ?? 15) * 60000;
  const nowMs = cfg.now.getTime();

  const out: Observation[] = input.map((o) => ({ ...o, flags: [...o.flags] }));
  const isTemp = (o: Observation) => o.variable === "temp_c";
  const add = (o: Observation, f: string) => {
    if (!o.flags.includes(f)) o.flags.push(f);
  };

  // 1. duplicates (first record wins)
  const seen = new Set<string>();
  for (const o of out) {
    if (!isTemp(o)) continue;
    const k = `${key(o)}|${o.validAt}`;
    if (seen.has(k)) add(o, "qc:duplicate");
    else seen.add(k);
  }

  // 2. units, range, climate range, freshness
  for (const o of out) {
    if (!isTemp(o)) continue;
    const declared = cfg.declaredUnit?.[o.source] ?? "C";
    if (declared === "F") {
      o.value = fToC(o.value);
      add(o, FLAG_UNIT_F);
    } else if (declared === "K" || (Number.isFinite(o.value) && o.value > 150)) {
      o.value = kToC(o.value);
      add(o, FLAG_UNIT_K);
    }
    if (!Number.isFinite(o.value) || o.value < minC || o.value > maxC) add(o, "qc:range");
    else if (cfg.monthlyBand) {
      const band = cfg.monthlyBand(new Date(t(o)).getUTCMonth() + 1);
      if (band && (o.value < band.minC || o.value > band.maxC)) add(o, "qc:climate-range");
    }
    const ageMin = (nowMs - t(o)) / 60000;
    if (ageMin > staleAfterMin) add(o, "qc:stale");
    if (ageMin < -5) add(o, "qc:future");
  }

  // 3. step and flatline per station series
  const series = new Map<string, Observation[]>();
  for (const o of out) {
    if (!isTemp(o) || o.flags.includes("qc:duplicate") || o.flags.includes("qc:range")) continue;
    const k = key(o);
    series.set(k, [...(series.get(k) ?? []), o]);
  }
  for (const s of series.values()) {
    s.sort((a, b) => t(a) - t(b));
    for (let i = 1; i < s.length; i++) {
      const dtMin = (t(s[i]) - t(s[i - 1])) / 60000;
      if (dtMin > 0 && dtMin <= stepWindowMin && Math.abs(s[i].value - s[i - 1].value) > stepC) add(s[i], "qc:step");
    }
    let start = 0;
    for (let i = 1; i <= s.length; i++) {
      if (i < s.length && s[i].value === s[start].value) continue;
      const run = s.slice(start, i);
      if (run.length >= 3 && (t(run[run.length - 1]) - t(run[0])) / 60000 >= flatMin) for (const o of run) add(o, "qc:flatline");
      start = i;
    }
  }

  // 4. spatial consistency against the median of independent neighbours
  const usable = (o: Observation) =>
    isTemp(o) && !["qc:range", "qc:climate-range", "qc:duplicate", "qc:future"].some((f) => o.flags.includes(f));
  const level = (o: Observation) =>
    cfg.cityElevM === undefined ? o.value : adjustForElevation(o.value, o.elevM, cfg.cityElevM).valueC;
  const candidates = out.filter(usable);
  for (const o of out) {
    if (!usable(o)) continue;
    const latestPerStation = new Map<string, Observation>();
    for (const n of candidates) {
      if (key(n) === key(o) || Math.abs(t(n) - t(o)) > spatialWinMs) continue;
      const prev = latestPerStation.get(key(n));
      if (!prev || Math.abs(t(n) - t(o)) < Math.abs(t(prev) - t(o))) latestPerStation.set(key(n), n);
    }
    if (latestPerStation.size < spatialN) continue;
    const med = median([...latestPerStation.values()].map(level));
    if (Math.abs(level(o) - med) > spatialC) add(o, "qc:spatial");
  }

  const flagCounts: Record<string, number> = {};
  for (const o of out) for (const f of o.flags) if (f.startsWith("qc:")) flagCounts[f] = (flagCounts[f] ?? 0) + 1;
  return { observations: out, report: { flagCounts, checked: out.filter(isTemp).length } };
}


export type CrossFieldInput = {
  tempC: number;
  /** WMO weather code. */
  code: number;
  cloudCoverPct?: number;
  precipMmH?: number;
};

export type CrossFieldResult = { flags: string[]; ignoreCode: boolean; ignorePrecip: boolean };

const SNOW_CODES = new Set([71, 73, 75, 77, 85, 86]);
const THUNDER_CODES = new Set([95, 96, 97, 99]);

/** Cross-field sanity. A failing field is flagged and ignored by the caller; nothing is silently rewritten. */
export function crossFieldCheck(i: CrossFieldInput): CrossFieldResult {
  const flags: string[] = [];
  let ignoreCode = false;
  let ignorePrecip = false;
  if (SNOW_CODES.has(i.code) && i.tempC > 5) {
    flags.push("qc:snow-warm");
    ignoreCode = true;
  }
  if (THUNDER_CODES.has(i.code) && i.cloudCoverPct !== undefined && i.cloudCoverPct <= 0) {
    flags.push("qc:thunder-clear-sky");
    ignoreCode = true;
  }
  if (i.precipMmH !== undefined && i.precipMmH < 0) {
    flags.push("qc:precip-negative");
    ignorePrecip = true;
  }
  return { flags, ignoreCode, ignorePrecip };
}

