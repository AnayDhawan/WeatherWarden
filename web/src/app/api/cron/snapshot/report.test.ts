// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/data/snapshot/job", () => ({
  runSnapshotJob: async () => ({ built: ["berlin"], changed: [], degraded: [{ city: "dubai", reason: "no source answered" }], failed: [] }),
}));

import { GET } from "./route";

describe("the cron answer", () => {
  it("lists the built and the degraded cities, so the workflow log shows them", async () => {
    for (const [name, value] of [["CRON_SECRET", "s"], ["UPSTASH_REDIS_REST_URL", "x"], ["UPSTASH_REDIS_REST_TOKEN", "x"]]) vi.stubEnv(name, value);
    const res = await GET(new Request("http://x/api/cron/snapshot?wait=1", { headers: { authorization: "Bearer s" } }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ built: ["berlin"], degraded: [{ city: "dubai" }] });
  });
});
