import { cache } from "react";
import { loadCities } from "./config";
import { freshness } from "./cityView";
import { loadCityData, type CityData } from "./snapshots";

export type AvailableCity = { slug: string; name: string; country: string; availability: "live" | "recorded" | "none" };

export function hasDisplayData(data: CityData): boolean {
  return data.status === "ok" && freshness(data.snapshot, data.clock).state !== "no-live-data";
}

// Use the same stored snapshot/replay loader as the page, not a hardcoded list.
export const cityDataForPage = cache((slug: string) => loadCityData(slug));
export const cityAvailability = cache(async (): Promise<AvailableCity[]> =>
  Promise.all(loadCities().map(async (city) => {
    const data = await cityDataForPage(city.slug);
    return { slug: city.slug, name: city.name, country: city.country, availability: hasDisplayData(data) ? data.replay ? "recorded" : "live" : "none" };
  })),
);
