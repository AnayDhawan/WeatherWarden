// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cityQuery } from "@/lib/data/cityQuery";
import { createCitySnapshotService } from "@/lib/data/snapshot/service";
import { FIXTURE_DIR, replayFetch } from "@/lib/data/sources/testing";

const T: string = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, "RECORDED_AT.json"), "utf8")).iso;
let fetchImpl: typeof fetch;
const limit = vi.fn();

vi.mock("@/lib/rateLimit", () => ({ checkRateLimit: (...a: unknown[]) => limit(...a), REQUESTS_PER_MINUTE: 120 }));

vi.mock("@/lib/data/snapshot/server", () => ({
  getSnapshotService: () =>
    createCitySnapshotService({
      fetch: (...a) => fetchImpl(...a),
      now: () => new Date(T),
      env: { WW_NEA_MIN_GAP_MS: "0" },
      city: (s) => (["berlin", "singapore"].includes(s) ? cityQuery(s) : null),
    }),
}));

import { GET } from "./route";

const call = (slug: string) => GET(new Request(`http://localhost/api/v1/city/${slug}`), { params: Promise.resolve({ slug }) });

describe("GET /api/v1/city/[slug]", () => {
  beforeEach(() => {
    fetchImpl = replayFetch().fetch;
    limit.mockReset();
    limit.mockResolvedValue(null);
  });

  it("returns the snapshot with s-maxage and stale-while-revalidate", async () => {
    const res = await call("berlin");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("public, s-maxage=600, stale-while-revalidate=900");
    const body = await res.json();
    expect(body.schema).toBe(1);
    expect(body.city).toBe("berlin");
    expect(body.provenance.length).toBeGreaterThan(0);
  });

  it("returns 404 for an unknown or malformed slug", async () => {
    expect((await call("atlantis")).status).toBe(404);
    expect((await call("../etc")).status).toBe(404);
  });

  it("returns 503 no-live-data with the source list when every source fails", async () => {
    fetchImpl = (async () => new Response("down", { status: 503 })) as typeof fetch;
    const res = await call("singapore");
    expect(res.status).toBe(503);
    expect(res.headers.get("retry-after")).toBe("60");
    const body = await res.json();
    expect(body.error).toBe("no-live-data");
    expect(Array.isArray(body.sources)).toBe(true);
    expect(JSON.stringify(body)).not.toMatch(/tempC/);
  });

  it("answers 429 before touching any source when the client is over the limit", async () => {
    limit.mockResolvedValue({ ok: false, limit: 120, remaining: 0, retryAfterSeconds: 20 });
    let called = false;
    fetchImpl = (async () => {
      called = true;
      return new Response("x");
    }) as typeof fetch;
    const res = await call("berlin");
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("20");
    expect(called).toBe(false);
  });

  it("works with no limiter configured and adds no rate limit headers", async () => {
    const res = await call("berlin");
    expect(res.status).toBe(200);
    expect(res.headers.get("ratelimit-policy")).toBeNull();
  });

  it("states the policy on answers when a limiter is on", async () => {
    limit.mockResolvedValue({ ok: true, limit: 120, remaining: 100, retryAfterSeconds: 30 });
    const res = await call("berlin");
    expect(res.headers.get("ratelimit-policy")).toBe("120;w=60");
  });
});
