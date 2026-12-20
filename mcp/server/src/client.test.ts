import { describe, expect, it, vi } from "vitest";
import { WeatherwardenClient } from "./client.js";

describe("WeatherwardenClient request timeout", () => {
  it("passes an abort signal to fetch", async () => {
    const fetchStub = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      expect(init?.signal).toBeInstanceOf(AbortSignal);
      expect(init?.signal?.aborted).toBe(false);
      return new Response(JSON.stringify({ name: "weatherwarden" }), { status: 200 });
    }) as unknown as typeof globalThis.fetch;

    const client = new WeatherwardenClient({ fetch: fetchStub });
    await expect(client.meta()).resolves.toEqual({ name: "weatherwarden" });
    expect(fetchStub).toHaveBeenCalledTimes(1);
  });

  it("aborts a request that outlives the timeout", async () => {
    // A fetch that never settles on its own and rejects only when its signal fires.
    const hangingFetch = ((_url: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
      })) as typeof globalThis.fetch;

    const client = new WeatherwardenClient({ fetch: hangingFetch, timeoutMs: 20 });
    await expect(client.meta()).rejects.toMatchObject({ name: "TimeoutError" });
  });
});
