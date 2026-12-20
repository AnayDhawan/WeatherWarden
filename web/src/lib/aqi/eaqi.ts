// European AQI, bands of ETC HE Report 2024/17 Table 5.2 (tables/eaqi-2024-17.json). Hourly ug/m3, index = worst pollutant.
// Values round to whole ug/m3 before comparison (assumption, Q6 in BUILD_STATUS: the report states no rounding rule).
import table from "./tables/eaqi-2024-17.json";
import { isValidConc, roundHalfUp } from "./math";

export const EAQI_METHOD = table.id;
export type EaqiPollutant = "pm25" | "pm10" | "o3" | "no2" | "so2";
export type EaqiInput = Partial<Record<EaqiPollutant, number>>;
export type EaqiResult = { index: 1 | 2 | 3 | 4 | 5 | 6; band: string; pollutant: EaqiPollutant; method: string; indices: Partial<Record<EaqiPollutant, number>> };

const UPPER = table.upper as Record<EaqiPollutant, number[]>;

export function eaqi(input: Readonly<EaqiInput>): EaqiResult | null {
  const indices: Partial<Record<EaqiPollutant, number>> = {};
  let best: EaqiPollutant | null = null;
  for (const p of Object.keys(UPPER) as EaqiPollutant[]) {
    const v = input[p];
    if (!isValidConc(v)) continue;
    const c = roundHalfUp(v);
    let k = 0;
    while (k < UPPER[p].length && c > UPPER[p][k]) k++;
    indices[p] = k + 1;
    if (best === null || k + 1 > indices[best]!) best = p;
  }
  if (best === null) return null;
  const index = indices[best]! as EaqiResult["index"];
  return { index, band: table.bands[index - 1], pollutant: best, method: EAQI_METHOD, indices };
}
