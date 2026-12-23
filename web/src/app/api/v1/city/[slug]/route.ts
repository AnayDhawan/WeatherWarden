// GET /api/v1/city/[slug]: the CitySnapshot for one city. Pull-through cache, 10 min fresh then 15 min stale-while-revalidate (memory and CDN).
// If nothing can be built the answer is 503 "no-live-data" with the source list and reasons.
import { NextResponse } from "next/server";
import { applyRateLimit } from "@/lib/api/limit";
import { getSnapshotService } from "@/lib/data/snapshot/server";

export const dynamic = "force-dynamic";

const OK_CACHE = "public, s-maxage=600, stale-while-revalidate=900";

export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const limited = await applyRateLimit(req);
  if (limited.blocked) return limited.blocked;
  const { slug } = await ctx.params;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return NextResponse.json({ error: "unknown-city" }, { status: 404, headers: { "Cache-Control": "public, s-maxage=3600" } });
  const r = await getSnapshotService().get(slug);
  if (r.status === "unknown-city") return NextResponse.json({ error: "unknown-city" }, { status: 404, headers: { "Cache-Control": "public, s-maxage=3600" } });
  if (r.status === "no-live-data") {
    return NextResponse.json(
      { error: "no-live-data", reason: r.reason, sources: r.provenance },
      { status: 503, headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60", "Retry-After": "60" } }
    );
  }
  return NextResponse.json(r.snapshot, {
    headers: {
      ...limited.headers,
      "Cache-Control": OK_CACHE,
      "X-WW-Cache": r.cache.state,
      "X-WW-Cache-Age": String(Math.round(r.cache.ageMs / 1000)),
    },
  });
}
