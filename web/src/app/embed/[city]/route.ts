// GET /embed/[city]?theme=day: a small page other sites can put in an iframe.
import { CACHE_DATA, withSnapshot } from "@/lib/api/v1";
import { htmlCard } from "@/lib/embed/card";
import { loadCity } from "@/lib/ww/config";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ city: string }> }) {
  const { city } = await ctx.params;
  const day = new URL(req.url).searchParams.get("theme") === "day";
  const headers = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": CACHE_DATA };
  return withSnapshot(req, city, undefined, (s) => new Response(htmlCard(s.snapshot, loadCity(city)?.name ?? city, day), { headers }));
}
