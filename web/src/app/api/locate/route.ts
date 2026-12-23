// POST /api/locate: { lat, lon } -> the ward, the city, or "none" with the nearest city. The position is rounded to 3 decimals, never logged,
// never stored, and the answer is never cached. Same-site only: no CORS.
import { applyRateLimit } from "@/lib/api/limit";
import { locate, type LocateData } from "@/lib/locate/locate";
import { loadCities, loadWard, loadWardGeometry } from "@/lib/ww/config";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 1024;
const NO_STORE = { "Cache-Control": "no-store" };

function data(): LocateData {
  return {
    cities: loadCities().map((c) => ({ slug: c.slug, lat: c.geo.lat, lon: c.geo.lon, radiusKm: c.extent_km ?? c.station_radius_km })),
    wards: (slug) => loadWardGeometry(slug).map((g) => ({ id: g.id, name: loadWard(slug, g.id)?.name ?? g.id, polygons: g.polygons })),
  };
}

const bad = (error: string, status = 400) => Response.json({ error }, { status, headers: NO_STORE });
const inRange = (x: unknown, max: number): x is number => typeof x === "number" && Number.isFinite(x) && Math.abs(x) <= max;

export async function POST(req: Request) {
  const limited = await applyRateLimit(req);
  if (limited.blocked) return limited.blocked;
  const text = await req.text();
  if (text.length > MAX_BODY_BYTES) return bad("too-large", 413);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return bad("bad-position");
  }
  const { lat, lon } = (body ?? {}) as { lat?: unknown; lon?: unknown };
  if (!inRange(lat, 90) || !inRange(lon, 180)) return bad("bad-position");
  return Response.json({ schema: 1, ...locate(lat, lon, data()) }, { headers: NO_STORE });
}
