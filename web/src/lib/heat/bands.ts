// WBGT band schemes, one per official source. Bands are never invented: a city with no transcribed scheme stays "unclassified".
// Sources, page references and the dates read are in docs/verdict-sources.md.
import type { WbgtBandScheme } from "./wbgt";

/** Singapore NEA heat stress advisory for the general population, prolonged outdoor activity: Low below 31, Moderate 31 to below 33, High 33 and above. */
export const SINGAPORE_NEA_SCHEME: WbgtBandScheme = {
  source: "https://www.weather.gov.sg/wp-content/uploads/2026/06/Manage-HeatStress-Eng_updated.pdf",
  checkedOn: "2026-12-23",
  bands: [
    { id: "low", upToC: 31 },
    { id: "moderate", upToC: 33 },
    { id: "high", upToC: Infinity },
  ],
};

const SCHEMES: Record<string, WbgtBandScheme> = { singapore: SINGAPORE_NEA_SCHEME };

/** The scheme for a city, or null. A scheme is one country's advisory, so it is not lent to other cities. */
export function wbgtSchemeFor(citySlug: string): WbgtBandScheme | null {
  return SCHEMES[citySlug] ?? null;
}
