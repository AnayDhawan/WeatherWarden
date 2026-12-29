// India NAQI from tables/cpcb-naqi.json (Ministry release 2014-10-17 and the IES worked examples, checked 2026-11-26). Linear sub-index, rounded to the nearest integer
// (exact CPCB rule still VERIFY). Averaging 24 h (PM, NO2, SO2) and 8 h (O3, CO), 16 of 24 h needed. Overall = max with 3+ pollutants incl. PM. Above the last limit: 400 with
// `severe-band-formula-unverified`. PM above 999 ug/m3 is excluded and flagged `analyser-range-exceeded` (CPCB does the same), never capped.
import table from "./tables/cpcb-naqi.json";
import { isValidConc, mean, roundHalfUp } from "./math";

export const CPCB_METHOD = "cpcb-naqi/2014";

export type CpcbPollutant = "pm25" | "pm10" | "no2" | "o3" | "co" | "so2";

type Spec = { unit: string; averaging: string; upper: number[] };
const POLLUTANTS = table.pollutants as unknown as Record<CpcbPollutant, Spec>;
const AQI_UPPER = table.aqiUpper;

export function cpcbBand(aqi: number): string {
  for (const c of table.categories) if (aqi <= c.hi) return c.name;
  return "Severe";
}

export type CpcbSubIndex = { value: number; band: string; flags: string[] };

/** Concentration in the table's unit: ug/m3, CO in mg/m3. */
export function cpcbSubIndex(pollutant: CpcbPollutant, conc: number): CpcbSubIndex | null {
  if (!isValidConc(conc)) return null;
  const upper = POLLUTANTS[pollutant].upper;
  const last = upper.length - 1;
  if (conc > upper[last]) {
    return { value: AQI_UPPER[last], band: "Severe", flags: ["severe-band-formula-unverified"] };
  }
  let k = 0;
  while (conc > upper[k]) k++;
  const uPrev = k === 0 ? 0 : upper[k - 1];
  const aPrev = k === 0 ? 0 : AQI_UPPER[k - 1];
  const value = roundHalfUp(aPrev + ((conc - uPrev) * (AQI_UPPER[k] - aPrev)) / (upper[k] - uPrev));
  return { value, band: cpcbBand(value), flags: [] };
}

/** The concentration behind a sub-index, the reverse of cpcbSubIndex. Null above the table, where no formula is published. */
export function cpcbConcentration(pollutant: CpcbPollutant, index: number): number | null {
  if (!isValidConc(index) || index > AQI_UPPER[AQI_UPPER.length - 1]) return null;
  const upper = POLLUTANTS[pollutant].upper;
  let k = 0;
  while (index > AQI_UPPER[k]) k++;
  const uPrev = k === 0 ? 0 : upper[k - 1];
  const aPrev = k === 0 ? 0 : AQI_UPPER[k - 1];
  return uPrev + ((index - aPrev) * (upper[k] - uPrev)) / (AQI_UPPER[k] - aPrev);
}

export type CpcbInput = Partial<Record<CpcbPollutant, ReadonlyArray<number | null | undefined>>>;

export type CpcbResult = {
  /** Overall AQI. Undefined when the 3-pollutant rule is not met. */
  value?: number;
  band?: string;
  pollutant?: CpcbPollutant;
  method: string;
  subIndices: Partial<Record<CpcbPollutant, number>>;
  /** The averaged concentration each sub-index came from. */
  averages: Partial<Record<CpcbPollutant, { value: number; validHours: number; windowHours: number }>>;
  flags: string[];
};

const EIGHT_HOUR: CpcbPollutant[] = ["o3", "co"];

/** Most recent hourly values, newest first: 24 for PM, NO2, SO2 and 8 for O3, CO. Extra entries are ignored. */
export function cpcbAqi(input: Readonly<CpcbInput>): CpcbResult {
  const sub: Partial<Record<CpcbPollutant, number>> = {};
  const averages: CpcbResult["averages"] = {};
  const flags: string[] = [];
  const sevFlags = new Set<string>();

  for (const p of Object.keys(POLLUTANTS) as CpcbPollutant[]) {
    const series = input[p];
    if (!series) continue;
    const windowHours = EIGHT_HOUR.includes(p) ? 8 : 24;
    const minHours = windowHours === 24 ? table.minimumDataHours24h : Math.ceil(windowHours * 0.75);
    const isPm = p === "pm25" || p === "pm10";
    const valid: number[] = [];
    for (const c of series.slice(0, windowHours)) {
      if (!isValidConc(c)) continue;
      if (isPm && c > table.analyserRangeUgm3) {
        if (!flags.includes("analyser-range-exceeded")) flags.push("analyser-range-exceeded");
        continue;
      }
      valid.push(c);
    }
    if (valid.length < minHours) continue;
    const avg = mean(valid);
    averages[p] = { value: avg, validHours: valid.length, windowHours };
    const r = cpcbSubIndex(p, avg);
    if (r) {
      sub[p] = r.value;
      r.flags.forEach((f) => sevFlags.add(f));
    }
  }
  sevFlags.forEach((f) => flags.push(f));

  const present = Object.keys(sub) as CpcbPollutant[];
  const hasPm = present.includes("pm25") || present.includes("pm10");
  const result: CpcbResult = { method: CPCB_METHOD, subIndices: sub, averages, flags };
  if (present.length < table.minimumPollutantsForOverall) {
    flags.push("fewer-than-3-pollutants");
    return result;
  }
  if (!hasPm) {
    flags.push("no-particulate-matter");
    return result;
  }
  let best = present[0];
  for (const p of present) if (sub[p]! > sub[best]!) best = p;
  result.value = sub[best];
  result.band = cpcbBand(sub[best]!);
  result.pollutant = best;
  return result;
}
