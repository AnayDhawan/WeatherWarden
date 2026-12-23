// GET /api/v1/cities: the cities the API covers, with the slug every other endpoint takes.
import { CACHE_STATIC, guarded, OPTIONS, reply, SITE_CREDIT } from "@/lib/api/v1";
import { loadCities, loadWards } from "@/lib/ww/config";

export const dynamic = "force-dynamic";

export function GET(req: Request) {
  return guarded(req, () => {
    const cities = loadCities().map((c) => ({ slug: c.slug, name: c.name, country: c.country, countryCode: c.country_code, tz: c.timezone, lat: c.geo.lat, lon: c.geo.lon, wards: loadWards(c.slug).length }));
    return reply({ schema: 1, cities, attribution: [SITE_CREDIT] }, 200, { "Cache-Control": CACHE_STATIC });
  });
}
export { OPTIONS };
