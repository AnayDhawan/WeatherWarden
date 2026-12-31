// Shared parts of the /api/v1 routes: CORS, attribution, cache, rate limit and the error answers. Server only.
import { demoMode } from "@/lib/data/snapshot/demo";
import { getSnapshotService } from "@/lib/data/snapshot/server";
import { readStored } from "@/lib/data/snapshot/store";
import type { BuildAqOptionsLite } from "@/lib/data/snapshot/settings";
import type { CitySnapshot, Provenance } from "@/lib/data/types";
import { SITE_URL } from "@/lib/ww/site";
import { SITE_CREDIT } from "./credit";
import { applyRateLimit } from "./limit";

export { SITE_CREDIT };

export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const CACHE_DATA = "public, s-maxage=600, stale-while-revalidate=900";
export const CACHE_STATIC = "public, s-maxage=3600, stale-while-revalidate=86400";

const BASE: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Expose-Headers": "Retry-After, RateLimit-Policy, RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset, X-WW-Cache, X-WW-Cache-Age, X-WW-Attribution",
  "Access-Control-Max-Age": "86400",
  "X-WW-Attribution": `${SITE_URL}/sources`,
};

/** Every answer, error or not, goes through here so CORS and the attribution link are never missing. */
export function reply(body: object, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { ...BASE, ...headers } });
}

export function fail(status: number, error: string, extra: object = {}, headers: Record<string, string> = {}): Response {
  return reply({ error, ...extra, attribution: [SITE_CREDIT] }, status, { "Cache-Control": status === 404 ? "public, s-maxage=3600" : "no-store", ...headers });
}

export function OPTIONS(): Response {
  return new Response(null, { status: 204, headers: BASE });
}

/** Each source's credit line once, in the order the snapshot lists them. */
export function attributionOf(provenance: readonly Provenance[], onlyOk = true): string[] {
  return [...new Set(provenance.filter((p) => p.ok || !onlyOk).map((p) => p.attribution))];
}

type Served = { snapshot: CitySnapshot; cache: { state: string; ageMs: number } };

/** Runs `make` unless the client is over the limit; the rate limit headers are added to its answer. */
export async function guarded(req: Request, make: () => Response | Promise<Response>): Promise<Response> {
  if (demoMode()) return fail(503, "recorded-demo-only");
  const limited = await applyRateLimit(req);
  if (limited.blocked) {
    for (const [k, v] of Object.entries(BASE)) limited.blocked.headers.set(k, v);
    return limited.blocked;
  }
  const res = await make();
  for (const [k, v] of Object.entries(limited.headers)) res.headers.set(k, v);
  // A keyed answer carries that key's limit, so no shared cache may keep it.
  if (limited.keyed) res.headers.set("Cache-Control", "private, no-store");
  return res;
}

// The hourly snapshot is used while it is younger than the "now" stale limit.
const STORED_MAX_MS = 60 * 60_000;

async function storedFor(slug: string) {
  const stored = await readStored(slug);
  if (!stored) return null;
  const ageMs = Date.now() - Date.parse(stored.storedAt);
  if (ageMs < 0 || ageMs > STORED_MAX_MS) return null;
  return { status: "ok" as const, snapshot: stored.snapshot, cache: { state: ageMs <= 10 * 60_000 ? "fresh" : "stale", ageMs } };
}

/** Checks the limit and the slug, loads the snapshot, and hands it to `make`. Every failure is already an answer. */
export function withSnapshot(req: Request, slug: string, aq: BuildAqOptionsLite | undefined, make: (s: Served) => Response): Promise<Response> {
  return guarded(req, async () => {
    if (!SLUG.test(slug)) return fail(404, "unknown-city");
    // The stored snapshot is the blend; one chosen source is always built.
    const r = (aq?.source ? null : await storedFor(slug)) ?? (await getSnapshotService().get(slug, aq));
    if (r.status === "unknown-city") return fail(404, "unknown-city");
    if (r.status === "no-live-data") {
      return fail(503, "no-live-data", { reason: r.reason, sources: r.provenance }, { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60", "Retry-After": "60" });
    }
    return make(r);
  });
}

type Ctx = { params: Promise<{ slug: string }> };

/** The common envelope: city, times, the picked part, and the credit lines of the sources that answered. */
export function slice(s: Served, part: object): Response {
  const { snapshot, cache } = s;
  const body = { schema: 1, city: snapshot.city, asOf: snapshot.asOf, generatedAt: snapshot.generatedAt, tz: snapshot.tz, ...part, attribution: attributionOf(snapshot.provenance) };
  return reply(body, 200, { "Cache-Control": CACHE_DATA, "X-WW-Cache": cache.state, "X-WW-Cache-Age": String(Math.round(cache.ageMs / 1000)) });
}

/** A GET handler for /api/v1/city/[slug]/...: `part` picks what goes in the body. */
export function cityRoute(part: (s: CitySnapshot) => object) {
  return async (req: Request, ctx: Ctx) => {
    const { slug } = await ctx.params;
    return withSnapshot(req, slug, undefined, (s) => slice(s, part(s.snapshot)));
  };
}
