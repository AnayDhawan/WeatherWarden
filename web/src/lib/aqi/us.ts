// US AQI (EPA), 2024-05-06 breakpoints from tables/us-aqi-2024-05.json. Truncate, TAD Equation 1, round; AQI = max sub-index, last segment extended above 500.
// usSubIndex works in the table's unit. usAqi takes our stored ug/m3 (CO mg/m3), converts gases at EPA conditions and flags inputs real-time data cannot meet.
import table from "./tables/us-aqi-2024-05.json";
import { roundHalfUp, truncate, isValidConc } from "./math";
import { REFERENCES, ugm3ToPpb } from "./units";

export const US_METHOD = table.id; // "us-aqi/2024-05"

export type UsPollutant = "pm25" | "pm10" | "co" | "so2" | "no2" | "o3_8h" | "o3_1h";

type Spec = { truncateDecimals: number; breakpoints: number[][] };
const POLLUTANTS = table.pollutants as unknown as Record<UsPollutant, Spec>;

export function usBand(aqi: number): string {
  for (const c of table.categories) if (aqi <= c.hi) return c.name;
  return table.categories[table.categories.length - 1].name;
}

export type SubIndex = { value: number; band: string; aboveScale: boolean; truncated: number };

/** Concentration in the table's unit for `pollutant`. Null when below the pollutant's first breakpoint or invalid. */
export function usSubIndex(pollutant: UsPollutant, conc: number): SubIndex | null {
  if (!isValidConc(conc)) return null;
  const spec = POLLUTANTS[pollutant];
  const c = truncate(conc, spec.truncateDecimals);
  const bps = spec.breakpoints;
  if (c < bps[0][0]) return null;
  let seg = bps.find(([lo, hi]) => c >= lo && c <= hi);
  let aboveScale = false;
  if (!seg) {
    // Between segments cannot happen after truncation; beyond the last one extend it.
    if (c > bps[bps.length - 1][1]) {
      seg = bps[bps.length - 1];
      aboveScale = true;
    } else {
      seg = [...bps].reverse().find(([, hi]) => hi < c)!;
    }
  }
  const [bpLo, bpHi, iLo, iHi] = seg;
  const value = roundHalfUp(((iHi - iLo) / (bpHi - bpLo)) * (c - bpLo) + iLo);
  return { value, band: usBand(value), aboveScale, truncated: c };
}

export type UsAqiInput = {
  /** NowCast (or 24 h) PM2.5, ug/m3. */
  pm25?: number;
  /** NowCast (or 24 h) PM10, ug/m3. */
  pm10?: number;
  /** 8 h running mean O3, ug/m3. */
  o3?: number;
  /** 1 h O3, ug/m3 (only used at or above 0.125 ppm, and above the 8 h scale). */
  o3_1h?: number;
  /** 1 h NO2, ug/m3. */
  no2?: number;
  /** 1 h SO2, ug/m3. */
  so2?: number;
  /** 24 h SO2, ug/m3, needed for 305 ppb and above. */
  so2_24h?: number;
  /** 8 h CO, mg/m3. */
  co?: number;
};

export type UsAqiResult = {
  value: number;
  band: string;
  /** Pollutant key of the highest sub-index. */
  pollutant: UsPollutant;
  method: string;
  subIndices: Partial<Record<UsPollutant, number>>;
  flags: string[];
};

const ORDER: UsPollutant[] = ["pm25", "pm10", "o3_8h", "o3_1h", "no2", "so2", "co"];

export function usAqi(input: Readonly<UsAqiInput>): UsAqiResult | null {
  const ref = REFERENCES["us-epa"];
  const sub: Partial<Record<UsPollutant, number>> = {};
  const flags: string[] = [];
  const put = (p: UsPollutant, r: SubIndex | null) => {
    if (r) sub[p] = r.value;
  };

  if (isValidConc(input.pm25)) put("pm25", usSubIndex("pm25", input.pm25));
  if (isValidConc(input.pm10)) put("pm10", usSubIndex("pm10", input.pm10));

  if (isValidConc(input.o3)) {
    const ppm = ugm3ToPpb("o3", input.o3, ref) / 1000;
    const r = usSubIndex("o3_8h", ppm);
    if (r?.aboveScale) {
      // TAD footnote 2: 8 h O3 does not define AQI above 300; 1 h O3 does.
      sub.o3_8h = 300;
      if (!isValidConc(input.o3_1h)) flags.push("o3-8h-above-scale");
    } else put("o3_8h", r);
  }
  if (isValidConc(input.o3_1h)) {
    const ppm = ugm3ToPpb("o3", input.o3_1h, ref) / 1000;
    put("o3_1h", usSubIndex("o3_1h", ppm));
  }
  if (isValidConc(input.no2)) put("no2", usSubIndex("no2", ugm3ToPpb("no2", input.no2, ref)));
  if (isValidConc(input.so2)) {
    const ppb = ugm3ToPpb("so2", input.so2, ref);
    if (truncate(ppb, 0) >= 305) {
      if (isValidConc(input.so2_24h)) {
        const ppb24 = ugm3ToPpb("so2", input.so2_24h, ref);
        if (truncate(ppb24, 0) >= 305) put("so2", usSubIndex("so2", ppb24));
        else sub.so2 = 200; // TAD: fix at 200 when the daily max 1 h is >= 305 but the 24 h average is not
      } else {
        sub.so2 = 200;
        flags.push("so2-needs-24h-average");
      }
    } else put("so2", usSubIndex("so2", ppb));
  }
  if (isValidConc(input.co)) put("co", usSubIndex("co", ugm3ToPpb("co", input.co * 1000, ref) / 1000));

  let best: UsPollutant | null = null;
  for (const p of ORDER) {
    const v = sub[p];
    if (v !== undefined && (best === null || v > sub[best]!)) best = p;
  }
  if (best === null) return null;
  const value = sub[best]!;
  return { value, band: usBand(value), pollutant: best, method: US_METHOD, subIndices: sub, flags };
}
