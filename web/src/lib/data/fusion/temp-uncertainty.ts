// Uncertainty shape only, no error numbers here. Empirical 80 % bands per city x lead bucket x season come from the harness via `setBandStore`;
// until a band exists `getBand` returns undefined and nothing is shown. DISAGREE_SPREAD_C is [PROPOSED].
import { storeTempC } from "../units";

/** Forecast lead buckets in hours (BUILD_PLAN P4-04). */
export const LEAD_BUCKETS_H = [0, 3, 6, 12, 24, 48, 72] as const;
export type LeadBucket = (typeof LEAD_BUCKETS_H)[number];

/** A band is only trusted with at least this many paired forecast/observation hours (P4-05). */
export const MIN_PAIRED_HOURS = 200;

/** Spread between sources above which the UI says "sources disagree". [PROPOSED] */
export const DISAGREE_SPREAD_C = 3;

export type Season = "DJF" | "MAM" | "JJA" | "SON";

/** Largest bucket not above the lead, capped at 72 h. */
export function leadBucket(leadHours: number): LeadBucket {
  let pick: LeadBucket = 0;
  for (const b of LEAD_BUCKETS_H) if (leadHours >= b) pick = b;
  return pick;
}

/** Meteorological month group of the city-local date. Month groups are the same name in both hemispheres. */
export function seasonOf(at: Date, tz: string): Season {
  const month = Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, month: "numeric" }).format(at));
  if (month === 12 || month <= 2) return "DJF";
  if (month <= 5) return "MAM";
  if (month <= 8) return "JJA";
  return "SON";
}

export function sourceSpread(values: readonly number[]): { minC: number; maxC: number; spreadC: number } | undefined {
  if (values.length === 0) return undefined;
  const minC = Math.min(...values);
  const maxC = Math.max(...values);
  return { minC, maxC, spreadC: Math.round((maxC - minC) * 1000) / 1000 };
}

export function sourcesDisagree(spreadC: number, thresholdC: number = DISAGREE_SPREAD_C): boolean {
  return spreadC > thresholdC;
}

/** Empirical 80 % error band: forecast minus loC and plus hiC bracket the observation 80 % of the time. */
export type Band = { loC: number; hiC: number; nPairs: number };
/** lead bucket (as string key) -> season -> band. This is the shape P4 writes. */
export type BandTable = Record<string, Partial<Record<Season, Band>>>;

type BandStore = ((city: string) => BandTable | undefined) | undefined;
let store: BandStore;

/** Register where bands come from (P4 wires this to web/generated/accuracy). Pass undefined to clear. */
export function setBandStore(s: BandStore): void {
  store = s;
}

export function getBand(city: string, lead: LeadBucket, season: Season): Band | undefined {
  const band = store?.(city)?.[String(lead)]?.[season];
  if (!band || band.nPairs < MIN_PAIRED_HOURS) return undefined;
  return band;
}

export function applyBand(tempC: number, band: Band | undefined): { tempLo?: number; tempHi?: number } {
  if (!band) return {};
  return { tempLo: storeTempC(tempC - band.loC), tempHi: storeTempC(tempC + band.hiC) };
}

/** The "+- x" figure: the larger side of the band. */
export function typicalErrorC(band: Band): number {
  return Math.max(band.loC, band.hiC);
}
