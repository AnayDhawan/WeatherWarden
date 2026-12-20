// UK DAQI (Defra, tables/uk-daqi.json, checked 2026-11-26): index 1-10 = worst pollutant. O3 8 h mean, NO2 1 h, PM2.5 and PM10 24 h, ug/m3.
// SO2 needs 15 min means that hourly adapters cannot give, so it is ignored. Values round to whole ug/m3 first (assumption, Q6 in BUILD_STATUS).
import table from "./tables/uk-daqi.json";
import { isValidConc, roundHalfUp } from "./math";

export const DAQI_METHOD = table.id;
export type DaqiPollutant = "o3" | "no2" | "pm25" | "pm10";
export type DaqiInput = Partial<Record<DaqiPollutant | "so2", number>>;
export type DaqiResult = { index: number; band: string; pollutant: DaqiPollutant; method: string; indices: Partial<Record<DaqiPollutant, number>> };

const LOWER = Object.fromEntries(
  (["o3", "no2", "pm25", "pm10"] as DaqiPollutant[]).map((p) => [p, table.pollutants[p].lower])
) as Record<DaqiPollutant, number[]>;

export function daqiBand(index: number): string {
  for (const b of table.bands) if (index >= b.indices[0] && index <= b.indices[1]) return b.name;
  return "Very High";
}

export function daqi(input: Readonly<DaqiInput>): DaqiResult | null {
  const indices: Partial<Record<DaqiPollutant, number>> = {};
  let best: DaqiPollutant | null = null;
  for (const p of Object.keys(LOWER) as DaqiPollutant[]) {
    const v = input[p];
    if (!isValidConc(v)) continue;
    const c = roundHalfUp(v);
    let idx = 1;
    LOWER[p].forEach((lo, i) => {
      if (c >= lo) idx = i + 1;
    });
    indices[p] = idx;
    if (best === null || idx > indices[best]!) best = p;
  }
  if (best === null) return null;
  return { index: indices[best]!, band: daqiBand(indices[best]!), pollutant: best, method: DAQI_METHOD, indices };
}
