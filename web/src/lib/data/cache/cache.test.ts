// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createBreaker } from "./breaker";
import { createBudget, DEFAULT_BUDGETS } from "./budget";
import { createGuard } from "./guard";
import { createSwrCache } from "./swr";
import type { AdapterResult, CityQuery, SourceAdapter } from "../types";
import { getSource } from "../registry/sources";

function clock(startIso = "2026-11-26T12:00:00Z") {
  let t = Date.parse(startIso);
  return { now: () => t, advance: (ms: number) => void (t += ms), date: () => new Date(t) };
}

describe("swr cache", () => {
  it("serves fresh values without calling the loader again", async () => {
    const c = clock();
    const cache = createSwrCache<number>({ now: c.now, freshMs: 10 * 60_000, staleMs: 60 * 60_000 });
    let calls = 0;
    const load = async () => ++calls;
    expect((await cache.get("k", load)).value).toBe(1);
    c.advance(5 * 60_000);
    const r = await cache.get("k", load);
    expect(r).toMatchObject({ value: 1, state: "fresh" });
    expect(calls).toBe(1);
  });

  it("serves stale immediately and revalidates in the background (stale-while-revalidate)", async () => {
    const c = clock();
    const cache = createSwrCache<number>({ now: c.now, freshMs: 10 * 60_000, staleMs: 60 * 60_000 });
    let calls = 0;
    const load = async () => ++calls;
    await cache.get("k", load);
    c.advance(20 * 60_000);
    const r = await cache.get("k", load);
    expect(r).toMatchObject({ value: 1, state: "stale" });
    await cache.idle();
    expect((await cache.get("k", load)).value).toBe(2);
    expect(calls).toBe(2);
  });

  it("de-duplicates concurrent loads of the same key", async () => {
    const c = clock();
    const cache = createSwrCache<number>({ now: c.now, freshMs: 1000, staleMs: 5000 });
    let calls = 0;
    const load = async () => {
      await Promise.resolve();
      return ++calls;
    };
    const [a, b, d] = await Promise.all([cache.get("k", load), cache.get("k", load), cache.get("k", load)]);
    expect([a.value, b.value, d.value]).toEqual([1, 1, 1]);
    expect(calls).toBe(1);
  });

  it("keeps the last good value when a refresh fails, until the stale limit, then reports failure", async () => {
    const c = clock();
    const cache = createSwrCache<number>({ now: c.now, freshMs: 10 * 60_000, staleMs: 60 * 60_000 });
    await cache.get("k", async () => 7);
    c.advance(20 * 60_000);
    const failing = async (): Promise<number> => {
      throw new Error("down");
    };
    expect(await cache.get("k", failing)).toMatchObject({ value: 7, state: "stale" });
    await cache.idle();
    c.advance(61 * 60_000);
    await expect(cache.get("k", failing)).rejects.toThrow("down");
  });

  it("never serves a value whose oldest data is past the stale limit, even if the value itself is new", async () => {
    const c = clock();
    const dataAt = c.now() - 50 * 60_000; // built now from a 50 min old part
    const cache = createSwrCache<number>({ now: c.now, freshMs: 10 * 60_000, staleMs: 60 * 60_000, dataAtOf: () => dataAt });
    let calls = 0;
    await cache.get("k", async () => ++calls);
    c.advance(5 * 60_000);
    expect((await cache.get("k", async () => ++calls)).state).toBe("fresh");
    c.advance(6 * 60_000); // the old part is now 61 min old
    const r = await cache.get("k", async () => ++calls);
    expect(r).toMatchObject({ value: 2, state: "miss" });
  });

  it("a clock that moves backwards never makes an entry look fresh", async () => {
    const c = clock();
    const cache = createSwrCache<number>({ now: c.now, freshMs: 10 * 60_000, staleMs: 60 * 60_000 });
    await cache.get("k", async () => 1);
    c.advance(-3 * 3_600_000);
    expect(await cache.get("k", async () => 2)).toMatchObject({ value: 2, state: "miss" });
  });

  it("reports the age of what it serves", async () => {
    const c = clock();
    const cache = createSwrCache<number>({ now: c.now, freshMs: 10 * 60_000, staleMs: 60 * 60_000 });
    await cache.get("k", async () => 1);
    c.advance(3 * 60_000);
    expect((await cache.get("k", async () => 2)).ageMs).toBe(3 * 60_000);
  });
});

describe("circuit breaker", () => {
  it("opens after consecutive failures, blocks, then allows one probe after the cool-down", () => {
    const c = clock();
    const b = createBreaker({ now: c.now, failureThreshold: 3, cooldownMs: 5 * 60_000 });
    expect(b.canRequest("s")).toBe(true);
    b.failure("s");
    b.failure("s");
    expect(b.canRequest("s")).toBe(true);
    b.failure("s");
    expect(b.state("s")).toBe("open");
    expect(b.canRequest("s")).toBe(false);
    c.advance(5 * 60_000);
    expect(b.canRequest("s")).toBe(true); // half-open probe
    expect(b.state("s")).toBe("half-open");
    expect(b.canRequest("s")).toBe(false); // only one probe at a time
    b.success("s");
    expect(b.state("s")).toBe("closed");
    expect(b.canRequest("s")).toBe(true);
  });

  it("a failed probe re-opens with a longer cool-down (capped)", () => {
    const c = clock();
    const b = createBreaker({ now: c.now, failureThreshold: 1, cooldownMs: 60_000, maxCooldownMs: 240_000 });
    b.failure("s");
    c.advance(60_000);
    expect(b.canRequest("s")).toBe(true);
    b.failure("s");
    c.advance(60_000);
    expect(b.canRequest("s")).toBe(false); // doubled to 120 s
    c.advance(60_000);
    expect(b.canRequest("s")).toBe(true);
    b.failure("s");
    c.advance(10 * 60_000);
    expect(b.canRequest("s")).toBe(true);
    b.failure("s");
    c.advance(239_000);
    expect(b.canRequest("s")).toBe(false); // capped at 240 s, not 480 s
    c.advance(2000);
    expect(b.canRequest("s")).toBe(true);
  });

  it("a success resets the failure count, and sources are independent", () => {
    const c = clock();
    const b = createBreaker({ now: c.now, failureThreshold: 2, cooldownMs: 1000 });
    b.failure("a");
    b.success("a");
    b.failure("a");
    expect(b.state("a")).toBe("closed");
    b.failure("b");
    b.failure("b");
    expect(b.state("b")).toBe("open");
    expect(b.state("a")).toBe("closed");
  });
});

describe("request budget", () => {
  it("counts weighted cost per minute, hour and day and refuses past the limit", () => {
    const c = clock();
    const bud = createBudget({ now: c.now, budgets: { x: { perMinute: 10, perHour: 30, perDay: 60 } } });
    expect(bud.tryConsume("x", 6)).toBe(true);
    expect(bud.tryConsume("x", 4)).toBe(true);
    expect(bud.tryConsume("x", 0.5)).toBe(false); // minute full
    c.advance(61_000);
    expect(bud.tryConsume("x", 10)).toBe(true);
    c.advance(61_000);
    expect(bud.tryConsume("x", 10)).toBe(true);
    c.advance(61_000);
    expect(bud.tryConsume("x", 1)).toBe(false); // hour: 30 used
    c.advance(3_600_000);
    expect(bud.tryConsume("x", 10)).toBe(true);
  });

  it("applies a soft fraction so the day limit is never fully spent", () => {
    const c = clock();
    const bud = createBudget({ now: c.now, budgets: { x: { perDay: 100, soft: 0.7 } } });
    expect(bud.tryConsume("x", 70)).toBe(true);
    expect(bud.tryConsume("x", 1)).toBe(false);
    expect(bud.remaining("x").perDay).toBe(0);
  });

  it("an unknown source has no limit; refund returns unused cost", () => {
    const c = clock();
    const bud = createBudget({ now: c.now, budgets: { x: { perMinute: 5 } } });
    expect(bud.tryConsume("nobudget", 1000)).toBe(true);
    expect(bud.tryConsume("x", 5)).toBe(true);
    bud.settle("x", 5, 2);
    expect(bud.tryConsume("x", 3)).toBe(true);
  });

  it("Open-Meteo forecast and air quality share one pool using the documented free-tier limits", () => {
    expect(DEFAULT_BUDGETS["open-meteo-forecast"]).toMatchObject({ pool: "open-meteo", perMinute: 600, perHour: 5000, perDay: 10000 });
    expect(DEFAULT_BUDGETS["open-meteo-aq"]?.pool).toBe("open-meteo");
    const c = clock();
    const bud = createBudget({ now: c.now, budgets: { a: { pool: "p", perMinute: 10 }, b: { pool: "p", perMinute: 10 } } });
    expect(bud.tryConsume("a", 8)).toBe(true);
    expect(bud.tryConsume("b", 3)).toBe(false);
  });
});

describe("guarded adapter", () => {
  const city: CityQuery = { slug: "berlin", lat: 52.5, lon: 13.4, elevM: 74, tz: "Europe/Berlin", radiusKm: 25 };
  const okResult = (cost?: number): AdapterResult => ({ source: "open-meteo-forecast", fetchedAt: "x", ok: true, observations: [], extras: cost ? { cost } : undefined });
  const mk = (impl: () => Promise<AdapterResult>): { adapter: SourceAdapter; calls: () => number } => {
    let n = 0;
    return { adapter: { meta: getSource("open-meteo-forecast"), fetch: async () => (n++, impl()) }, calls: () => n };
  };
  const ctx = (c: ReturnType<typeof clock>) => ({ fetch: fetch, now: c.date, env: {} });

  it("trips the breaker after repeated failures and stops calling the source", async () => {
    const c = clock();
    const { adapter, calls } = mk(async () => ({ source: "open-meteo-forecast", fetchedAt: "x", ok: false, observations: [], error: "HTTP 500" }));
    const g = createGuard({ now: c.now, breaker: { failureThreshold: 2, cooldownMs: 60_000 } });
    const w = g.wrap(adapter, 1);
    await w.fetch(city, ctx(c));
    await w.fetch(city, ctx(c));
    const r = await w.fetch(city, ctx(c));
    expect(calls()).toBe(2);
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/circuit open/);
  });

  it("does not count a skipped (missing key) result as a failure", async () => {
    const c = clock();
    const { adapter } = mk(async () => ({ source: "openaq", fetchedAt: "x", ok: false, observations: [], error: "skipped: OPENAQ_API_KEY is not set" }));
    const g = createGuard({ now: c.now, breaker: { failureThreshold: 1, cooldownMs: 60_000 } });
    const w = g.wrap(adapter, 1);
    await w.fetch(city, ctx(c));
    expect(g.breaker.state("open-meteo-forecast")).toBe("closed");
  });

  it("refuses when the budget is spent, without calling the source", async () => {
    const c = clock();
    const { adapter, calls } = mk(async () => okResult());
    const g = createGuard({ now: c.now, budgets: { "open-meteo-forecast": { perMinute: 5 } } });
    const w = g.wrap(adapter, 5);
    expect((await w.fetch(city, ctx(c))).ok).toBe(true);
    const r = await w.fetch(city, ctx(c));
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/budget/);
    expect(calls()).toBe(1);
  });

  it("settles the budget to the cost the source reports", async () => {
    const c = clock();
    const { adapter } = mk(async () => okResult(2));
    const g = createGuard({ now: c.now, budgets: { "open-meteo-forecast": { perMinute: 10 } } });
    const w = g.wrap(adapter, 9);
    await w.fetch(city, ctx(c));
    expect(g.budget.remaining("open-meteo-forecast").perMinute).toBe(8);
  });
});
