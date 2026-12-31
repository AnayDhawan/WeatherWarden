// GET /api/cron/snapshot with Authorization: Bearer <CRON_SECRET>. Builds and stores every city. Called hourly by GitHub Actions.
import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { demoMode } from "@/lib/data/snapshot/demo";
import { getSnapshotService } from "@/lib/data/snapshot/server";
import { runSnapshotJob } from "@/lib/data/snapshot/job";
import { readStored, storeConfigured, writeStored } from "@/lib/data/snapshot/store";
import { loadCities } from "@/lib/ww/config";
import { loadCityData } from "@/lib/ww/snapshots";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const digest = (s: string) => createHash("sha256").update(s).digest();

function allowed(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return timingSafeEqual(digest(req.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`));
}

const answer = (body: object, status: number) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(req: Request) {
  if (!allowed(req)) return answer({ error: "unauthorized" }, 401);
  if (demoMode()) return answer({ error: "recorded-demo-only" }, 503);
  if (!storeConfigured()) return answer({ error: "no-store-configured" }, 503);

  const service = getSnapshotService();
  const result = await runSnapshotJob({
    cities: loadCities().map((c) => c.slug),
    build: (slug) => loadCityData(slug, service),
    read: (slug) => readStored(slug),
    write: writeStored,
  });
  for (const slug of result.changed) revalidatePath(`/${slug}`);
  // These three show every city. Ward pages keep their hourly revalidate.
  if (result.changed.length > 0) for (const page of ["/", "/cities", "/dashboard"]) revalidatePath(page);
  if (result.degraded.length > 0) console.warn("snapshot job has no live data for", result.degraded);
  if (result.failed.length > 0) console.error("snapshot job failed for", result.failed);
  // A dark city is reported, not fatal. Nothing built at all is.
  return answer(result, result.failed.length > 0 || result.built.length === 0 ? 502 : 200);
}
