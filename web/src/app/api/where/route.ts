// Where the visitor is, from the edge's own IP lookup, so the home page's sky can follow the real time of day there.
// Nothing is stored or logged and the answer is never cached. Off Vercel (local dev) the headers are missing and the answer is 204;
// the page then works the place out from the device's clock offset.
export const dynamic = "force-dynamic";

export function GET(req: Request): Response {
  const h = req.headers;
  const lat = Number(h.get("x-vercel-ip-latitude"));
  const lon = Number(h.get("x-vercel-ip-longitude"));
  const ok = h.get("x-vercel-ip-latitude") !== null && h.get("x-vercel-ip-longitude") !== null && Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
  if (!ok) return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  return Response.json({ lat, lon }, { headers: { "Cache-Control": "private, no-store" } });
}
