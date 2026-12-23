// New South Wales air quality categories (tables/au-nsw-categories.json, airquality.nsw.gov.au, read 2026-12-23). A value on an edge is in the higher category.
// Values are in the table's unit: pphm for ozone, nitrogen dioxide and sulphur dioxide (0.01 ppm), ppm for carbon monoxide, ug/m3 for particles.
import table from "./tables/au-nsw-categories.json";
import { isValidConc } from "./math";

type Entry = { pollutant: string; averaging: string; unit: string; edges: number[] };

export const NSW_CATEGORIES: readonly string[] = table.categories;

export function nswCategory(pollutant: string, averaging: string, value: number): string | null {
  if (!isValidConc(value)) return null;
  const e = (table.entries as Entry[]).find((x) => x.pollutant === pollutant && x.averaging === averaging);
  if (!e) return null;
  let k = 0;
  while (k < e.edges.length && value >= e.edges[k]) k++;
  return table.categories[k];
}

export type NswReading = { pollutant: string; averaging: string; value: number };

/** A site's category is the worst of its pollutants'. Readings the table has no row for are ignored. */
export function nswSiteCategory(readings: readonly NswReading[]): { category: string; pollutant: string; averaging: string } | null {
  let best: { category: string; pollutant: string; averaging: string; rank: number } | null = null;
  for (const r of readings) {
    const c = nswCategory(r.pollutant, r.averaging, r.value);
    if (c === null) continue;
    const rank = table.categories.indexOf(c);
    if (!best || rank > best.rank) best = { category: c, pollutant: r.pollutant, averaging: r.averaging, rank };
  }
  return best ? { category: best.category, pollutant: best.pollutant, averaging: best.averaging } : null;
}
