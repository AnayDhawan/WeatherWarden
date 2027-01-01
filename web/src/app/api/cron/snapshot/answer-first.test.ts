// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { JobResult } from "@/lib/data/snapshot/job";

const later: (() => Promise<void>)[] = [];
const revalidatePath = vi.fn();
const runSnapshotJob = vi.fn<(deps: unknown) => Promise<JobResult>>(async () => ({ built: ["berlin"], changed: ["berlin"], degraded: [], failed: [] }));

vi.mock("next/cache", () => ({ revalidatePath: (p: string) => revalidatePath(p) }));
vi.mock("next/server", () => ({ after: (fn: () => Promise<void>) => later.push(fn) }));
vi.mock("@/lib/data/snapshot/job", () => ({ runSnapshotJob: (deps: unknown) => runSnapshotJob(deps) }));

import { GET } from "./route";

const call = (query = "") => GET(new Request(`http://x/api/cron/snapshot${query}`, { headers: { authorization: "Bearer s" } }));

beforeEach(() => {
  later.length = 0;
  revalidatePath.mockClear();
  runSnapshotJob.mockClear();
  for (const [name, value] of [["CRON_SECRET", "s"], ["UPSTASH_REDIS_REST_URL", "x"], ["UPSTASH_REDIS_REST_TOKEN", "x"]]) vi.stubEnv(name, value);
});
afterEach(() => vi.unstubAllEnvs());

describe("the cron route answers first", () => {
  it("answers 202 at once and builds only after the response", async () => {
    const res = await call();
    expect(res.status).toBe(202);
    expect(await res.json()).toEqual({ accepted: true });
    expect(runSnapshotJob).not.toHaveBeenCalled();
    expect(later).toHaveLength(1);
    await later[0]();
    expect(runSnapshotJob).toHaveBeenCalledOnce();
    expect(revalidatePath).toHaveBeenCalledWith("/berlin");
    expect(revalidatePath).toHaveBeenCalledWith("/cities");
  });

  it("still refuses a caller with no secret before scheduling anything", async () => {
    const res = await GET(new Request("http://x/api/cron/snapshot"));
    expect(res.status).toBe(401);
    expect(later).toHaveLength(0);
  });

  it("?wait=1 holds the answer for the result and schedules nothing", async () => {
    const res = await call("?wait=1");
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ built: ["berlin"] });
    expect(later).toHaveLength(0);
  });

  it("?wait=1 still answers 502 when a city failed", async () => {
    runSnapshotJob.mockResolvedValueOnce({ built: ["berlin"], changed: [], degraded: [], failed: [{ city: "dubai", reason: "boom" }] });
    expect((await call("?wait=1")).status).toBe(502);
  });

  it("a job that throws after the response is logged, not left to crash the function", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    runSnapshotJob.mockRejectedValueOnce(new Error("store down"));
    await call();
    await expect(later[0]()).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledWith("snapshot job threw", "store down");
    log.mockRestore();
  });
});
