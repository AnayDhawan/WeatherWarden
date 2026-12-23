// GET /api/v1/city/[slug]/ward/[ward]: a ward and the CITY-level values around it. No ward-level numbers exist yet, so `level` says "city".
import { fail, OPTIONS, slice, SLUG, withSnapshot } from "@/lib/api/v1";
import { loadWard } from "@/lib/ww/config";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ slug: string; ward: string }> }) {
  const { slug, ward: wardId } = await ctx.params;
  const found = SLUG.test(slug) && /^[A-Za-z0-9-]+$/.test(wardId) ? loadWard(slug, wardId) : null;
  if (!found) return fail(404, "unknown-ward");
  const ward = { id: found.id, name: found.name, areas: found.areas };
  return withSnapshot(req, slug, undefined, (s) => slice(s, { ward, level: "city", now: s.snapshot.now, aq: s.snapshot.aq }));
}
export { OPTIONS };
