// Air-quality source tiers: 1 official stations (on), 2 aggregators (off until terms are read), 3 low-cost sensors (off for v1,
// EPA's correction is US-only), 4 models (CAMS: regional background, a labelled fallback, never blended with stations).
// A source id matches a key exactly or as `<key>:<x>` / `<key>-<x>`. No entry: excluded and reported as `source-unclassified:<id>`.
export type AqTierEntry = {
  tier: 1 | 2 | 3 | 4;
  kind: "official" | "aggregator" | "low-cost" | "model";
  enabled: boolean;
  note: string;
};

export const AQ_SOURCE_TIERS: Readonly<Record<string, AqTierEntry>> = {
  openaq: { tier: 1, kind: "official", enabled: true, note: "Aggregates regulatory stations; v3 API, key server-side" },
  airnow: { tier: 1, kind: "official", enabled: true, note: "US EPA AirNow" },
  "cpcb-data-gov-in": { tier: 1, kind: "official", enabled: false, note: "Off: 24 h and 8 h means worked back from index scores, not current readings (DATA_SOURCES.md)" },
  cpcb: { tier: 1, kind: "official", enabled: true, note: "India CPCB" },
  "defra-uk-air": { tier: 1, kind: "official", enabled: true, note: "UK-AIR, OGL" },
  "uk-air": { tier: 1, kind: "official", enabled: true, note: "UK-AIR, OGL" },
  "nea-data-gov-sg": { tier: 1, kind: "official", enabled: true, note: "Singapore NEA via data.gov.sg" },
  nea: { tier: 1, kind: "official", enabled: true, note: "Singapore NEA" },
  eea: { tier: 1, kind: "official", enabled: true, note: "European Environment Agency" },
  uba: { tier: 1, kind: "official", enabled: true, note: "German Umweltbundesamt" },
  waqi: { tier: 2, kind: "aggregator", enabled: false, note: "Terms read 2026-12-23: no redistribution as cached or archived data, prior email for non-profit use. Stays off (DATA_SOURCES.md)" },
  aqicn: { tier: 2, kind: "aggregator", enabled: false, note: "Same service as waqi. Stays off (DATA_SOURCES.md)" },
  iqair: { tier: 2, kind: "aggregator", enabled: false, note: "Free plan gives city AQI only, no concentrations; terms page unreachable 2026-12-23. Stays off (DATA_SOURCES.md)" },
  purpleair: { tier: 3, kind: "low-cost", enabled: false, note: "Off for v1, correction not validated outside the US" },
  "open-meteo-aq": { tier: 4, kind: "model", enabled: true, note: "CAMS ENSEMBLE via Open-Meteo, fallback only" },
  cams: { tier: 4, kind: "model", enabled: true, note: "CAMS, fallback only" },
};

export function aqTierOf(sourceId: string): AqTierEntry | undefined {
  const exact = AQ_SOURCE_TIERS[sourceId];
  if (exact) return exact;
  for (const key of Object.keys(AQ_SOURCE_TIERS)) {
    if (sourceId.startsWith(`${key}:`) || sourceId.startsWith(`${key}-`)) return AQ_SOURCE_TIERS[key];
  }
  return undefined;
}
