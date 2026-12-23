// GET /api/v1/city/[slug]/aq: raw concentrations and the index. ?source=<id> uses one source instead of the blend.
import { fail, OPTIONS, slice, SLUG, withSnapshot } from "@/lib/api/v1";
import { SOURCES } from "@/lib/data/registry/sources";
import { localIndexFor } from "@/lib/ww/localIndex";

export const dynamic = "force-dynamic";

const AQ_SOURCES = SOURCES.filter((s) => s.provides.includes("pm25_ugm3") && (s.status ?? "active") === "active").map((s) => s.id);

export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const source = new URL(req.url).searchParams.get("source") ?? undefined;
  if (source !== undefined && source !== "blend" && !AQ_SOURCES.includes(source)) return fail(400, "bad-source", { allowed: ["blend", ...AQ_SOURCES] });
  const local = SLUG.test(slug) ? localIndexFor(slug) : undefined;
  const aq = { ...(source && source !== "blend" ? { source } : {}), ...(local ? { local } : {}) };
  return withSnapshot(req, slug, aq, (s) => slice(s, { source: source ?? "blend", localIndex: local ?? null, aq: s.snapshot.aq }));
}
export { OPTIONS };
