// Singapore PSI category bands only (NEA poster, checked 2026-11-26). The sub-index breakpoint table was not found on an official page,
// so there is no PSI calculator. Do not add one from memory: resolve the [VERIFY] in BUILD_STATUS first.
import table from "./tables/sg-psi-bands.json";

export function psiBand(psi: number): string {
  for (const b of table.bands) if (b.hi === null || psi <= b.hi) return b.name;
  return table.bands[table.bands.length - 1].name;
}
