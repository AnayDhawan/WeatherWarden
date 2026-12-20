// Queensland air quality categories (tables/au-qld-categories.json); other Australian states are not implemented.
// Bands include their upper bound, like the published "0.0 to 10.0 / 10.1 to 20.0".
import table from "./tables/au-qld-categories.json";
import { isValidConc } from "./math";

type Entry = { pollutant: string; averaging: string; unit: string; upper: number[] };

export function qldCategory(pollutant: string, averaging: string, value: number): string | null {
  if (!isValidConc(value)) return null;
  const e = (table.entries as Entry[]).find((x) => x.pollutant === pollutant && x.averaging === averaging);
  if (!e) return null;
  let k = 0;
  while (k < e.upper.length && value > e.upper[k]) k++;
  return table.categories[k];
}
