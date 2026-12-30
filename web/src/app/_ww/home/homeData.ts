// What the home page shows that comes from config and the registry (never from a snapshot, so it needs no data date).
import { SOURCES } from "@/lib/data/registry/sources";
import { loadCities, loadWards, type City } from "@/lib/ww/config";

/** The five cities on the home page, in order: the stack's front card first. Change this list to feature other cities. */
export const FEATURED_SLUGS = ["mumbai", "singapore", "berlin", "new-york-city", "delhi"] as const;

export function featuredCities(): City[] {
  const all = loadCities();
  return FEATURED_SLUGS.map((slug) => all.find((c) => c.slug === slug)).filter((c): c is City => c !== undefined);
}

/** How many cities the site covers, for copy that names the number. */
export function cityCount(): number {
  return loadCities().length;
}

/**
 * The day the figures were counted: the day the page is built, because the counts are read from the city config and the source registry then.
 * No single read date exists in the data (the registry's `checkedOn` dates only each source's terms check), so the build day is the honest one.
 */
export const COUNTED_ON: string = new Date().toISOString().slice(0, 10);

export type Fact = { value: number; label: string };

/** Four counts: cities, time zones, wards and districts in the registries, and sources that provide data. */
export function homeFacts(): Fact[] {
  const cities = loadCities();
  return [
    { value: cities.length, label: "cities" },
    { value: new Set(cities.map((c) => c.timezone)).size, label: "time zones" },
    { value: cities.reduce((sum, c) => sum + loadWards(c.slug).length, 0), label: "wards and districts" },
    { value: SOURCES.filter((s) => (s.status ?? "active") === "active").length, label: "data sources" },
  ];
}
