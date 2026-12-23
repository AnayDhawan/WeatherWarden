// GET /api/v1/city/[slug]/accuracy: the accuracy summary. A stub until the evaluation harness publishes results (W2): always "not-validated".
import { CACHE_STATIC, fail, guarded, OPTIONS, reply, SITE_CREDIT, SLUG } from "@/lib/api/v1";
import { loadCity } from "@/lib/ww/config";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  return guarded(req, () => {
    if (!SLUG.test(slug) || !loadCity(slug)) return fail(404, "unknown-city");
    return reply({ schema: 1, city: slug, status: "not-validated", accuracy: null, attribution: [SITE_CREDIT] }, 200, { "Cache-Control": CACHE_STATIC });
  });
}
export { OPTIONS };
