/** City config to the CityQuery the adapters use. Server only. */
import { loadCity } from "../ww/config";
import type { CityQuery } from "./types";

export function cityQuery(slug: string): CityQuery {
  const c = loadCity(slug);
  if (!c) throw new Error(`unknown city: ${slug}`);
  return { slug: c.slug, lat: c.geo.lat, lon: c.geo.lon, elevM: c.geo.elevation_m, tz: c.timezone, radiusKm: c.station_radius_km };
}
