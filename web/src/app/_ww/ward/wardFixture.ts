// Stand-in for the ward snapshot service (W1-22) until it exists. There are no ward-level values: a ward shows its city's
// snapshot, labelled with the station distance when the snapshot has one (null means unknown, shown as the copy placeholder).
import type { CityData } from "@/lib/ww/snapshots";

export type WardView = {
  ward: string;
  city: string;
  /** Always "city" until a ward-level source exists. */
  basis: "city";
  /** Distance from the city reference point to the nearest temperature station; not in the snapshot yet. */
  tempStationKm: number | null;
  /** Nearest air quality station used, from the snapshot. */
  aqStationKm: number | null;
  data: CityData;
};

export function wardView(ward: string, city: string, data: CityData): WardView {
  const aqKm = data.status === "ok" ? data.snapshot.aq.nearestStationKm : undefined;
  return { ward, city, basis: "city", tempStationKm: null, aqStationKm: aqKm ?? null, data };
}
