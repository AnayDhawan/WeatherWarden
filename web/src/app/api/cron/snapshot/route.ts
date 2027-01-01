// GET /api/cron/snapshot with Authorization: Bearer <CRON_SECRET>. Builds and stores every city. Called every 30 minutes by cron-job.org and hourly by GitHub Actions.
// A plain call answers 202 at once and builds after the response: the job takes about 25 s and cron-job.org's free plan gives up at 30 s, which it then
// records as a failed run. `?wait=1` holds the answer until the job is done and returns what it built (the GitHub workflow uses it, so a red run means a bad run).
import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { demoMode } from "@/lib/data/snapshot/demo";
import { getSnapshotService } from "@/lib/data/snapshot/server";
import { runSnapshotJob, type JobResult } from "@/lib/data/snapshot/job";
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

/** Builds and stores every city, then revalidates the pages whose numbers changed. */
async function runAll(): Promise<JobResult> {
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
  return result;
}

export async function GET(req: Request) {
  if (!allowed(req)) return answer({ error: "unauthorized" }, 401);
  if (demoMode()) return answer({ error: "recorded-demo-only" }, 503);
  if (!storeConfigured()) return answer({ error: "no-store-configured" }, 503);

  if (new URL(req.url).searchParams.get("wait") !== "1") {
    after(async () => {
      try {
        await runAll();
      } catch (e) {
        console.error("snapshot job threw", e instanceof Error ? e.message : e);
      }
    });
    return answer({ accepted: true }, 202);
  }

  const result = await runAll();
  // A dark city is reported, not fatal. Nothing built at all is.
  return answer(result, result.failed.length > 0 || result.built.length === 0 ? 502 : 200);
}
