// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const check = vi.fn();
vi.mock("../rateLimit", () => ({ checkRateLimit: (...a: unknown[]) => check(...a), REQUESTS_PER_MINUTE: 120 }));

import { applyRateLimit } from "./limit";

const req = new Request("http://localhost/api/v1/city/berlin", { headers: { "x-forwarded-for": "203.0.113.4" } });

describe("applyRateLimit", () => {
  beforeEach(() => check.mockReset());

  it("lets everything through when no store is configured", async () => {
    check.mockResolvedValue(null);
    const r = await applyRateLimit(req);
    expect(r.blocked).toBeNull();
    expect(r.headers).toEqual({});
  });

  it("adds only the cache-safe policy header under the limit", async () => {
    check.mockResolvedValue({ ok: true, limit: 120, remaining: 80, retryAfterSeconds: 30 });
    const r = await applyRateLimit(req);
    expect(r.blocked).toBeNull();
    expect(r.headers).toEqual({ "RateLimit-Policy": "120;w=60" });
  });

  it("answers 429 with Retry-After and no caching over the limit", async () => {
    check.mockResolvedValue({ ok: false, limit: 120, remaining: 0, retryAfterSeconds: 17 });
    const r = await applyRateLimit(req);
    const res = r.blocked!;
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("17");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("ratelimit-remaining")).toBe("0");
    expect(await res.json()).toEqual({ error: "rate-limited", retryAfterSeconds: 17, limitPerMinute: 120, attribution: ["WeatherWarden, https://weather-warden.vercel.app"] });
  });

  it("never reports a zero Retry-After", async () => {
    check.mockResolvedValue({ ok: false, limit: 120, remaining: 0, retryAfterSeconds: 0 });
    expect((await applyRateLimit(req)).blocked?.headers.get("retry-after")).toBe("1");
  });
});
