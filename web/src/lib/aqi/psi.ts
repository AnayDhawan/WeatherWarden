// Singapore PSI from tables/sg-psi-breakpoints.json (NEA, "Computation of the Pollutant Standards Index", March 2014). Segmented linear sub-index
// per pollutant, rounded to the nearest integer (the worked example 40 ug/m3 PM2.5 gives 82.56, printed 83), overall = the highest.
// The averaging (24 h, 8 h) and any completeness rule are the caller's: the NEA document states none, so none is invented here.
import bands from "./tables/sg-psi-bands.json";
import table from "./tables/sg-psi-breakpoints.json";
import { isValidConc, roundHalfUp } from "./math";

export const PSI_METHOD = table.id;

export function psiBand(psi: number): string {
  for (const b of bands.bands) if (b.hi === null || psi <= b.hi) return b.name;
  return bands.bands[bands.bands.length - 1].name;
}

export type PsiPollutant = "pm25" | "pm10" | "so2" | "co" | "o3" | "no2";

type Spec = { conc: number[]; index?: number[] };
const SPECS = table.pollutants as unknown as Record<PsiPollutant, Spec>;

export type PsiSubIndex = { value: number; flags: string[] };

/** Concentration in the table's unit (ug/m3, CO in mg/m3). Null when there is no sub-index: bad input, or NO2 under 1130 ug/m3 (not reported). */
export function psiSubIndex(pollutant: PsiPollutant, conc: number): PsiSubIndex | null {
  if (!isValidConc(conc)) return null;
  const spec = SPECS[pollutant];
  const idx = spec.index ?? table.index;
  const x = spec.conc;
  if (conc < x[0]) return null;
  const last = x.length - 1;
  if (conc > x[last]) return { value: idx[last], flags: ["above-table-range"] };
  let j = 0;
  while (conc > x[j + 1]) j++;
  return { value: roundHalfUp(idx[j] + ((conc - x[j]) * (idx[j + 1] - idx[j])) / (x[j + 1] - x[j])), flags: [] };
}

export type PsiInput = {
  pm25_24h?: number;
  pm10_24h?: number;
  so2_24h?: number;
  /** mg/m3 */
  co_8h?: number;
  o3_8h?: number;
  /** Used for ozone when the 8 h value is over 785 ug/m3. */
  o3_1h?: number;
  no2_1h?: number;
};

export type PsiResult = {
  value?: number;
  band?: string;
  pollutant?: PsiPollutant;
  method: string;
  subIndices: Partial<Record<PsiPollutant, number>>;
  flags: string[];
};

const ALWAYS_REPORTED: PsiPollutant[] = ["pm25", "pm10", "so2", "co", "o3"];

export function computePsi(input: PsiInput): PsiResult {
  const flags: string[] = [];
  const subs: Partial<Record<PsiPollutant, number>> = {};
  const add = (p: PsiPollutant, conc: number | undefined) => {
    if (conc === undefined) return;
    const s = psiSubIndex(p, conc);
    if (!s) return;
    subs[p] = s.value;
    for (const f of s.flags) if (!flags.includes(f)) flags.push(f);
  };
  add("pm25", input.pm25_24h);
  add("pm10", input.pm10_24h);
  add("so2", input.so2_24h);
  add("co", input.co_8h);
  const useOneHour = input.o3_8h !== undefined && input.o3_8h > table.pollutants.o3.useOneHourAbove;
  if (useOneHour && input.o3_1h === undefined) flags.push("o3-needs-1h-value");
  else add("o3", useOneHour ? input.o3_1h : input.o3_8h);
  add("no2", input.no2_1h);
  if (!ALWAYS_REPORTED.every((p) => p in subs)) flags.push("partial-pollutants");
  const entries = Object.entries(subs) as Array<[PsiPollutant, number]>;
  if (entries.length === 0) return { method: PSI_METHOD, subIndices: subs, flags };
  const [pollutant, value] = entries.reduce((a, b) => (b[1] > a[1] ? b : a));
  return { value, band: psiBand(value), pollutant, method: PSI_METHOD, subIndices: subs, flags };
}
