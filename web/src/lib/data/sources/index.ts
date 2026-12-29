/** Adapter table: id -> adapter and the request cost one refresh reserves in the budget (settled to the real cost afterwards). Server only. */
import type { SourceAdapter } from "../types";
import { airnow } from "./airnow";
import { aviationWeatherMetar } from "./aviationweather-metar";
import { cpcb } from "./cpcb-data-gov-in";
import { defraUkAir } from "./defra-uk-air";
import { dwdPoi } from "./dwd-poi";
import { nea } from "./nea-data-gov-sg";
import { nwsObs } from "./nws-obs";
import { openaq, MAX_LOCATIONS } from "./openaq";
import { smhiMetobs, SMHI_REQUESTS_PER_STATION } from "./smhi-metobs";
import { openMeteoAq } from "./open-meteo-aq";
import { estimateCost, OM_MODELS, openMeteoForecast } from "./open-meteo-forecast";
import { DWD_STATIONS, NWS_STATIONS, SMHI_STATIONS } from "./stations";

export type AdapterEntry = { adapter: SourceAdapter; cost: (slug: string) => number };

export const ADAPTERS: Readonly<Record<string, AdapterEntry>> = {
  // 8 models x 1 variable + best_match x 14 variables
  "open-meteo-forecast": { adapter: openMeteoForecast, cost: () => estimateCost(1, OM_MODELS.length) + estimateCost(14, 1, 4) },
  "open-meteo-aq": { adapter: openMeteoAq, cost: () => estimateCost(7, 1) },
  "nea-data-gov-sg": { adapter: nea, cost: () => 7 },
  "dwd-poi": { adapter: dwdPoi, cost: (slug) => DWD_STATIONS[slug]?.length ?? 1 },
  "nws-obs": { adapter: nwsObs, cost: (slug) => NWS_STATIONS[slug]?.length ?? 1 },
  "aviationweather-metar": { adapter: aviationWeatherMetar, cost: () => 1 },
  airnow: { adapter: airnow, cost: () => 1 },
  openaq: { adapter: openaq, cost: () => 1 + MAX_LOCATIONS },
  "cpcb-data-gov-in": { adapter: cpcb, cost: () => 1 },
  "defra-uk-air": { adapter: defraUkAir, cost: () => 5 },
  "smhi-metobs": { adapter: smhiMetobs, cost: (slug) => (SMHI_STATIONS[slug]?.length ?? 1) * SMHI_REQUESTS_PER_STATION },
};
