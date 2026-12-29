import { describe, expect, it } from "vitest";
import { WeatherWarden, WeatherWardenError } from "./index";

function fake(status: number, body: object, headers: Record<string, string> = {}) {
  const calls: Array<{ url: string; headers: Record<string, string> }> = [];
  const fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, headers: init.headers as Record<string, string> });
    return Response.json(body, { status, headers });
  }) as typeof globalThis.fetch;
  return { fetch, calls };
}

describe("WeatherWarden client", () => {
  it("calls the v1 paths and sends the key only when given", async () => {
    const { fetch, calls } = fake(200, { attribution: [] });
    const open = new WeatherWarden({ fetch, baseUrl: "http://x/" });
    await open.cities();
    await open.airQuality("singapore", "openaq");
    await new WeatherWarden({ fetch, apiKey: "k" }).ward("mumbai", "F-S");
    expect(calls.map((c) => c.url)).toEqual([
      "http://x/api/v1/cities",
      "http://x/api/v1/city/singapore/aq?source=openaq",
      "https://weather-warden.vercel.app/api/v1/city/mumbai/ward/F-S",
    ]);
    expect(calls[0].headers.authorization).toBeUndefined();
    expect(calls[2].headers.authorization).toBe("Bearer k");
  });

  it("turns an error answer into WeatherWardenError", async () => {
    const { fetch } = fake(429, { error: "rate-limited" }, { "Retry-After": "7" });
    const error = await new WeatherWarden({ fetch }).city("mumbai").catch((e) => e);
    expect(error).toBeInstanceOf(WeatherWardenError);
    expect(error).toMatchObject({ code: "rate-limited", status: 429, retryAfterSeconds: 7 });
  });
});
