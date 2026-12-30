// GET /card/[city]: the terminal view. next.config.ts sends curl on /[city] here.
import { OPTIONS, withSnapshot } from "@/lib/api/v1";
import { textCard } from "@/lib/embed/card";
import { loadCity } from "@/lib/ww/config";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ city: string }> }) {
  const { city } = await ctx.params;
  // no-store: the same /[city] address is a web page for browsers.
  const headers = { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" };
  return withSnapshot(req, city, undefined, (s) => new Response(textCard(s.snapshot, loadCity(city)?.name ?? city), { headers }));
}

export { OPTIONS };
