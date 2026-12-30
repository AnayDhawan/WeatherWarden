// @vitest-environment node
// The API under load, on the recorded fixtures: the rate limit holds, a burst costs one upstream refresh, and Open-Meteo stays in its free tier.
import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { applyRateLimit } from "@/lib/api/limit";
import { createGuard } from "@/lib/data/cache/guard";
import { DEFAULT_BUDGETS } from "@/lib/data/cache/budget";
import { cityQuery } from "@/lib/data/cityQuery";
import { createCitySnapshotService } from "@/lib/data/snapshot/service";
import { FIXTURE_DIR, replayFetch } from "@/lib/data/sources/testing";
import type { SourceAdapter } from "@/lib/data/types";
import { _resetRateLimitForTests, REQUESTS_PER_MINUTE } from "@/lib/rateLimit";

// Upstash does the counting in production. This stands in for it: a plain count per key within one minute.
const counts = vi.hoisted(() => new Map<string, number>());
vi.mock("@upstash/redis", () => ({ Redis: class {} }));
vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class {
    static slidingWindow(perMinute: number) {
      return perMinute;
    }
    max: number;
    constructor(o: { limiter: number }) {
      this.max = o.limiter;
    }
    async limit(key: string) {
      const n = (counts.get(key) ?? 0) + 1;
      counts.set(key, n);
      return { success: n <= this.max, limit: this.max, remaining: Math.max(0, this.max - n), reset: Date.now() + 60_000 };
    }
  },
}));

const T: string = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, "RECORDED_AT.json"), "utf8")).iso;

/** A service on the replay that counts the upstream calls by host. */
function counted() {
  const hosts: string[] = [];
  const replay = replayFetch().fetch;
  const service = createCitySnapshotService({
    fetch: ((input: RequestInfo | URL, init?: RequestInit) => {
      hosts.push(new URL(input instanceof Request ? input.url : input).host);
      return replay(input, init);
    }) as typeof fetch,
    now: () => new Date(T),
    env: { WW_NEA_MIN_GAP_MS: "0" },
    city: (s) => cityQuery(s),
  });
  return { service, hosts };
}

describe("rate limit under load", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    _resetRateLimitForTests();
    counts.clear();
  });

  it("lets one address through up to the limit and no further, without touching another address", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://store.example.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
    _resetRateLimitForTests();
    const from = (ip: string) => applyRateLimit(new Request("http://localhost/api/v1/cities", { headers: { "x-forwarded-for": ip } }));
    const burst = await Promise.all(Array.from({ length: 500 }, () => from("203.0.113.7")));
    expect(burst.filter((r) => !r.blocked)).toHaveLength(REQUESTS_PER_MINUTE);
    for (const r of burst.filter((r) => r.blocked)) {
      expect(r.blocked!.status).toBe(429);
      expect(Number(r.blocked!.headers.get("retry-after"))).toBeGreaterThan(0);
    }
    expect((await from("198.51.100.4")).blocked).toBeNull();
  });
});

describe("upstream under load", () => {
  it("200 requests at once for one city cost the same upstream calls as one", async () => {
    const one = counted();
    await one.service.get("berlin");
    const many = counted();
    const answers = await Promise.all(Array.from({ length: 200 }, () => many.service.get("berlin")));
    expect(answers.every((a) => a.status === "ok")).toBe(true);
    expect(many.hosts.sort()).toEqual(one.hosts.sort());
  });

  it("the Open-Meteo guard stops at its share of the free tier over a day of constant calls", async () => {
    let clock = Date.parse(T);
    let called = 0;
    const guard = createGuard({ now: () => clock });
    const adapter = {
      meta: { id: "open-meteo-forecast", kind: "model" },
      async fetch() {
        called++;
        return { source: "open-meteo-forecast", fetchedAt: new Date(clock).toISOString(), ok: true, observations: [] };
      },
    } as unknown as SourceAdapter;
    const wrapped = guard.wrap(adapter, 1);
    const ctx = { fetch, now: () => new Date(clock), env: {} };
    let refused = 0;
    // One call every 2 seconds is 43,200 a day, four times the free tier.
    for (let i = 0; i < 43_200; i++) {
      const r = await wrapped.fetch(cityQuery("berlin"), ctx);
      if (!r.ok) refused++;
      clock += 2000;
    }
    const { perDay, soft } = DEFAULT_BUDGETS["open-meteo-forecast"];
    expect(called).toBeLessThanOrEqual(perDay! * soft!);
    expect(refused).toBe(43_200 - called);
    // 43,200 awaited calls: about 1 s alone, over 5 s when the whole suite runs at once.
  }, 30_000);
});
