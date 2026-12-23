// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const limit = vi.fn();
vi.mock("@/lib/rateLimit", () => ({ checkRateLimit: (...a: unknown[]) => limit(...a), REQUESTS_PER_MINUTE: 120 }));

import { POST } from "./route";

const post = (body: unknown) => POST(new Request("http://localhost/api/locate", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }));

describe("POST /api/locate", () => {
  beforeEach(() => {
    limit.mockReset();
    limit.mockResolvedValue(null);
  });
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ["Colaba", 18.9067, 72.8147, "A"],
    ["Bandra", 19.0596, 72.8295, "H-W"],
    ["Andheri West", 19.1197, 72.8464, "K-W"],
    ["Mulund", 19.1726, 72.9565, "T"],
  ])("%s is in ward %s", async (_n, lat, lon, id) => {
    const res = await post({ lat, lon });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ schema: 1, level: "ward", city: "mumbai", ward: { id } });
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("the sea off Mumbai is city only", async () => {
    expect(await (await post({ lat: 19.0, lon: 72.7 })).json()).toMatchObject({ level: "city", city: "mumbai", ward: null });
  });

  it.each([
    ["Woodlands", 1.4369, 103.7865],
    ["Sembawang", 1.4491, 103.8185],
    ["Changi", 1.3644, 103.9915],
    ["Jurong West", 1.3404, 103.709],
    ["Boon Lay", 1.3386, 103.706],
    ["Choa Chu Kang", 1.384, 103.747],
    ["Tuas", 1.319, 103.635],
  ])("%s is in Singapore, not outside it (the extent comes from the planning areas, not the station radius)", async (_n, lat, lon) => {
    expect(await (await post({ lat, lon })).json()).toMatchObject({ level: "city", city: "singapore" });
  });

  it("Tottenville is in New York City, and Oakland is outside San Francisco", async () => {
    expect(await (await post({ lat: 40.5075, lon: -74.2446 })).json()).toMatchObject({ level: "city", city: "new-york-city" });
    expect(await (await post({ lat: 37.8044, lon: -122.2712 })).json()).toMatchObject({ level: "none", nearest: { city: "san-francisco" } });
  });

  it("a city with no ward registry is city only", async () => {
    expect(await (await post({ lat: 52.52, lon: 13.405 })).json()).toMatchObject({ level: "city", city: "berlin", ward: null });
  });

  it("Pune is outside every covered city and the answer offers the nearest one", async () => {
    const body = await (await post({ lat: 18.5204, lon: 73.8567 })).json();
    expect(body).toMatchObject({ level: "none", city: null, ward: null, nearest: { city: "mumbai" } });
    expect(body.nearest.distanceKm).toBeGreaterThan(100);
  });

  it.each([["not json"], [""], ["null"], [{ lat: "19", lon: 72 }], [{ lat: 91, lon: 0 }], [{ lat: 0, lon: 181 }], [{ lat: null, lon: null }], [{ lat: 1e999, lon: 0 }], [[1, 2]]])("rejects %j with 400 and a code", async (body) => {
    const res = await post(body);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "bad-position" });
  });

  it("rejects a large body with 413 without parsing it", async () => {
    const res = await post(JSON.stringify({ lat: 1, lon: 1, pad: "x".repeat(2000) }));
    expect(res.status).toBe(413);
  });

  it("never writes the position to any log", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => undefined));
    await post({ lat: 19.0596, lon: 72.8295 });
    await post("garbage 19.0596 72.8295");
    for (const s of spies) expect(s).not.toHaveBeenCalled();
  });

  it("has no CORS headers: only the site's own pages call it", async () => {
    expect((await post({ lat: 19.0596, lon: 72.8295 })).headers.get("access-control-allow-origin")).toBeNull();
  });

  it("answers 429 over the rate limit", async () => {
    limit.mockResolvedValue({ ok: false, limit: 120, remaining: 0, retryAfterSeconds: 8 });
    const res = await post({ lat: 19.0596, lon: 72.8295 });
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("8");
  });
});
