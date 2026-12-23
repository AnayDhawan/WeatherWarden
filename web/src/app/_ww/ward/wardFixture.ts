// What the ward page reads: there are no ward-level values, so a ward shows its city's snapshot (basis "city", see lib/data/ward/ward.ts),
// labelled with the station distances the snapshot carries (null means unknown, shown as the copy placeholder).
import type { CityData } from "@/lib/ww/snapshots";

export type WardView = {
  ward: string;
  city: string;
  /** Always "city" until a ward-level source exists. */
  basis: "city";
  /** Distance from the city reference point to the nearest temperature station; null when the temperature is modelled. */
  tempStationKm: number | null;
  /** Nearest air quality station used, from the snapshot. */
  aqStationKm: number | null;
  data: CityData;
};

export function wardView(ward: string, city: string, data: CityData): WardView {
  const s = data.status === "ok" ? data.snapshot : null;
  return { ward, city, basis: "city", tempStationKm: s?.now.temp.nearestStationKm ?? null, aqStationKm: s?.aq.nearestStationKm ?? null, data };
}
