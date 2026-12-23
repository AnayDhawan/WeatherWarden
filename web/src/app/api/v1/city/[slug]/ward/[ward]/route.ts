// GET /api/v1/city/[slug]/ward/[ward]: a ward and the CITY's values around it. No ward-level numbers exist yet, so `basis` is "city".
import { fail, OPTIONS, slice, SLUG, withSnapshot } from "@/lib/api/v1";
import { buildWardSnapshot } from "@/lib/data/ward/ward";
import { loadWard } from "@/lib/ww/config";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ slug: string; ward: string }> }) {
  const { slug, ward: wardId } = await ctx.params;
  const found = SLUG.test(slug) && /^[A-Za-z0-9-]+$/.test(wardId) ? loadWard(slug, wardId) : null;
  if (!found) return fail(404, "unknown-ward");
  return withSnapshot(req, slug, undefined, (s) => {
    const { schema, city, asOf, generatedAt, tz, ...rest } = buildWardSnapshot(found, s.snapshot);
    void [schema, city, asOf, generatedAt, tz];
    return slice(s, rest);
  });
}
export { OPTIONS };
