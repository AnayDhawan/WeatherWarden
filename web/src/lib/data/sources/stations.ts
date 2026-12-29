// Which sources and stations serve which city. Every id was checked against the live service on 2026-11-26 (docs/DATA_SOURCES.md).

import { aqTierOf } from "../fusion/aq-tiers";

export type DwdStation = {
  /** Display id: the POI (WMO) id when there is one, else the 10-minute id. */
  id: string;
  name: string;
  lat: number;
  lon: number;
  elevM: number;
  /** WMO station id in the hourly POI feed (wind, gusts, precipitation, MSL pressure, and temperature if no 10-minute feed). */
  poiId?: string;
  /** DWD station number in the 10-minute air_temperature feed (temperature, humidity, dew point, station pressure). */
  tenMinId?: string;
};

// Berlin-area DWD stations. 10-minute stations come from zehn_now_tu_Beschreibung_Stationen.txt (decimal degrees); POI-only ones from the MOSMIX
// catalogue, which prints degrees.minutes (52.28 = 52 deg 28 min), converted here. Where a station has both feeds, temperature comes from the
// 10-minute feed (POI is 40-100 min old) and POI supplies the rest. Berlin-Tegel (10382) has no data since the airport closed.
export const DWD_STATIONS: Record<string, DwdStation[]> = {
  berlin: [
    // Dahlem: the MOSMIX catalogue only has minutes (52 28, 13 18), 1.5 km off; the hourly station list (00403, Berlin-Dahlem FU) has decimals.
    { id: "10381", name: "Berlin-Dahlem", lat: 52.4537, lon: 13.3017, elevM: 51, poiId: "10381" },
    { id: "10384", name: "Berlin-Tempelhof", lat: 52.4676, lon: 13.402, elevM: 48, poiId: "10384", tenMinId: "00433" },
    { id: "10385", name: "Berlin Brandenburg", lat: 52.3805, lon: 13.5304, elevM: 46, poiId: "10385", tenMinId: "00427" },
    { id: "00400", name: "Berlin-Buch", lat: 52.631, lon: 13.5021, elevM: 60, tenMinId: "00400" },
    { id: "00420", name: "Berlin-Marzahn", lat: 52.5447, lon: 13.5598, elevM: 61, tenMinId: "00420" },
    { id: "10382", name: "Berlin-Tegel (no data)", lat: 52 + 34 / 60, lon: 13 + 19 / 60, elevM: 37, poiId: "10382" },
  ],
};

/** NWS station ids per city (api.weather.gov/stations/{id}). */
export const NWS_STATIONS: Record<string, string[]> = {
  "new-york-city": ["KNYC", "KLGA", "KJFK", "KEWR", "KTEB"],
  "san-francisco": ["KSFO", "KOAK", "KHAF"],
};

/** ICAO ids for METAR (aviationweather.gov). All verified to return reports on 2026-11-26 (Rio de Janeiro and McMurdo: 2026-11-28; NZCM is Williams Field). */
export const METAR_STATIONS: Record<string, string[]> = {
  // VAJJ (Juhu) and VANM (Navi Mumbai) added 2026-12-23: both report METAR now (stationinfo and metar API).
  mumbai: ["VABB", "VAJJ", "VANM"],
  "delhi-ncr": ["VIDP"],
  bengaluru: ["VOBL"],
  singapore: ["WSSS"],
  dubai: ["OMDB"],
  nairobi: ["HKJK"],
  "new-york-city": ["KJFK", "KLGA", "KEWR"],
  london: ["EGLL", "EGLC"],
  paris: ["LFPG", "LFPO", "LFPB"],
  "san-francisco": ["KSFO", "KOAK"],
  sydney: ["YSSY"],
  melbourne: ["YMML"],
  "rio-de-janeiro": ["SBGL", "SBRJ"],
  "mcmurdo-antarctica": ["NZCM"],
  stockholm: ["ESSA", "ESSB"],
  berlin: ["EDDB"],
};

/** SMHI station ids: Stockholm Observatoriekullen, Bromma and Arlanda. Checked against the live service on 2026-12-29. */
export const SMHI_STATIONS: Record<string, string[]> = {
  stockholm: ["98230", "97200", "97400"],
};

/** City name as CPCB / data.gov.in spells it in its `city` field. */
export const CPCB_CITY: Record<string, string> = {
  mumbai: "Mumbai",
  "delhi-ncr": "Delhi",
  bengaluru: "Bengaluru",
};

/** Cities served by AirNow (US only). */
// AirNow also carries the US consulate and embassy monitors abroad. Probed live 2026-12-23 for all 16 cities: only Mumbai (consulate) and Delhi (embassy) answer.
export const AIRNOW_CITIES: readonly string[] = ["new-york-city", "san-francisco", "mumbai", "delhi-ncr"];

/** Singapore is the only city covered by NEA / data.gov.sg. */
export const NEA_CITIES: readonly string[] = ["singapore"];

/** Which adapters apply to which city. Open-Meteo (forecast and AQ) and OpenAQ cover every city. */
export function adapterIdsFor(slug: string): string[] {
  const ids = ["open-meteo-forecast", "open-meteo-aq", "openaq"];
  if (NEA_CITIES.includes(slug)) ids.push("nea-data-gov-sg");
  if (DWD_STATIONS[slug]) ids.push("dwd-poi");
  if (NWS_STATIONS[slug]) ids.push("nws-obs");
  // METAR serves cities with no national open API and supplements feeds that lag (DWD). Skipped where NWS or NEA serve the same sites,
  // so none is counted twice. Co-located sites from different sources (EDDB vs DWD Berlin Brandenburg, 20 m apart) are collapsed by fusion.
  if (METAR_STATIONS[slug] && !NEA_CITIES.includes(slug) && !NWS_STATIONS[slug]) ids.push("aviationweather-metar");
  if (AIRNOW_CITIES.includes(slug)) ids.push("airnow");
  if (slug === "london") ids.push("defra-uk-air");
  // Not fetched while the blend has it switched off, to save the data.gov.in quota.
  if (CPCB_CITY[slug] && aqTierOf("cpcb-data-gov-in")?.enabled) ids.push("cpcb-data-gov-in");
  if (SMHI_STATIONS[slug]) ids.push("smhi-metobs");
  return ids;
}
