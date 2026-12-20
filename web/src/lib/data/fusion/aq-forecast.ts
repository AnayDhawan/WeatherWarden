// AQ forecast shape: CAMS only, labelled "forecast, modelled". Takes the Observation[] from the Open-Meteo AQ adapter and shapes future hours.
// The index uses the instantaneous modelled value (no NowCast exists for a forecast) and says so in `basis`.
import type { Observation } from "../types";
import { aqTierOf } from "./aq-tiers";
import { usAqi } from "../../aqi/us";
import { median } from "../../aqi/math";

export const AQ_FORECAST_LABEL = "forecast, modelled" as const;

export type AqForecastHour = {
  /** UTC ISO. */
  t: string;
  pm25?: number;
  pm10?: number;
  usAqi?: { value: number; band: string; pollutant: string; method: string };
  basis: "instantaneous-modelled";
  label: typeof AQ_FORECAST_LABEL;
};

export function buildAqForecast(modelled: readonly Observation[], opts: { now: Date }): AqForecastHour[] {
  const byHour = new Map<string, { pm25: number[]; pm10: number[] }>();
  for (const o of modelled) {
    if (aqTierOf(o.source)?.kind !== "model" || !Number.isFinite(o.value) || o.value < 0) continue;
    if (Date.parse(o.validAt) <= opts.now.getTime()) continue;
    if (o.variable !== "pm25_ugm3" && o.variable !== "pm10_ugm3") continue;
    const e = byHour.get(o.validAt) ?? { pm25: [], pm10: [] };
    (o.variable === "pm25_ugm3" ? e.pm25 : e.pm10).push(o.value);
    byHour.set(o.validAt, e);
  }
  return [...byHour.entries()]
    .sort((a, b) => Date.parse(a[0]) - Date.parse(b[0]))
    .map(([t, e]) => {
      const pm25 = e.pm25.length ? median(e.pm25) : undefined;
      const pm10 = e.pm10.length ? median(e.pm10) : undefined;
      const r = usAqi({ pm25, pm10 });
      const h: AqForecastHour = { t, basis: "instantaneous-modelled", label: AQ_FORECAST_LABEL };
      if (pm25 !== undefined) h.pm25 = pm25;
      if (pm10 !== undefined) h.pm10 = pm10;
      if (r) h.usAqi = { value: r.value, band: r.band, pollutant: r.pollutant, method: r.method };
      return h;
    });
}
