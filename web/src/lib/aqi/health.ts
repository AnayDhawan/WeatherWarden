// Health wording is quoted or absent: a band gets the agency's own words when read from its page, else `text` is null and `url` links the guidance.
// Quoted: CPCB "associated health impacts" (Ministry release 2014-10-17, https://ies.gov.in/arthapedia/concept/national-air-quality-index, checked 2026-11-26).
// Link only: US (EPA), EAQI, DAQI, Singapore PSI.
export type HealthStandard = "us" | "cpcb" | "eaqi" | "daqi" | "psi";
export type HealthNote = { text: string | null; url: string; source: string };

const CPCB_TEXT: Readonly<Record<string, string>> = {
  Good: "Minimal Impact",
  Satisfactory: "May cause minor breathing discomfort to sensitive people.",
  "Moderately polluted":
    "May cause breathing discomfort to people with lung disease such as asthma, and discomfort to people with heart disease, children and older adults.",
  Poor: "May cause breathing discomfort to people on prolonged exposure, and discomfort to people with heart disease.",
  "Very poor": "May cause respiratory illness to the people on prolonged exposure. Effect may be more pronounced in people with lung and heart diseases.",
  Severe:
    "May cause respiratory impact even on healthy people, and serious health impacts on people with lung/heart disease. The health impacts may be experienced even during light physical activity.",
};

const LINKS: Record<HealthStandard, { url: string; source: string }> = {
  us: { url: "https://www.airnow.gov/aqi/aqi-basics/", source: "US EPA AirNow" },
  cpcb: { url: "https://ies.gov.in/arthapedia/concept/national-air-quality-index", source: "CPCB / Ministry of Environment, Forest and Climate Change" },
  eaqi: {
    url: "https://zenodo.org/records/15781195",
    source: "ETC HE Report 2024/17, Table 6.1 (health messages)",
  },
  daqi: { url: "https://uk-air.defra.gov.uk/air-pollution/daqi?view=more-info", source: "Defra UK-AIR" },
  psi: { url: "https://www.haze.gov.sg/docs/default-source/posters/haze-pm-psi-guide-a4-yoca-english_18-oct.pdf", source: "NEA Singapore" },
};

export function healthNote(standard: HealthStandard, band: string): HealthNote {
  const l = LINKS[standard];
  return { text: standard === "cpcb" ? (CPCB_TEXT[band] ?? null) : null, url: l.url, source: l.source };
}
