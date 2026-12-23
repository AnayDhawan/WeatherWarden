// Which ward, or which city, a point is in. Pure: the cities and ward outlines come in as arguments, nothing is logged or stored.
import { inMultiPolygon } from "./pointInPolygon";

export type LocateCity = { slug: string; lat: number; lon: number; radiusKm: number };
export type WardOutline = { id: string; name: string; polygons: number[][][][] };

export type LocateAnswer =
  | { level: "ward"; city: string; ward: { id: string; name: string } }
  | { level: "city"; city: string; ward: null }
  | { level: "none"; city: null; ward: null; nearest: { city: string; distanceKm: number } };

export type LocateData = { cities: readonly LocateCity[]; wards: (citySlug: string) => readonly WardOutline[] };

/** Great-circle distance in km (haversine, mean Earth radius 6371 km). */
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * rad) / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Coordinates are rounded to 3 decimals (about 110 m) before any use, so a finer fix is never kept. */
export const roundCoord = (x: number): number => Math.round(x * 1000) / 1000;

export function locate(latIn: number, lonIn: number, data: LocateData): LocateAnswer {
  const lat = roundCoord(latIn);
  const lon = roundCoord(lonIn);
  for (const c of data.cities) {
    const w = data.wards(c.slug).find((x) => inMultiPolygon(lon, lat, x.polygons));
    if (w) return { level: "ward", city: c.slug, ward: { id: w.id, name: w.name } };
  }
  const ranked = data.cities.map((c) => ({ c, km: distanceKm(lat, lon, c.lat, c.lon) })).sort((a, b) => a.km - b.km);
  const nearest = ranked[0];
  if (nearest.km <= nearest.c.radiusKm) return { level: "city", city: nearest.c.slug, ward: null };
  return { level: "none", city: null, ward: null, nearest: { city: nearest.c.slug, distanceKm: Math.round(nearest.km) } };
}
