// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const call = (authorization?: string) => GET(new Request("http://x/api/cron/snapshot", { headers: authorization ? { authorization } : {} }));

afterEach(() => vi.unstubAllEnvs());

describe("GET /api/cron/snapshot", () => {
  it("answers 401 without the secret, with a wrong one, and when none is set", async () => {
    vi.stubEnv("CRON_SECRET", "right");
    expect((await call()).status).toBe(401);
    expect((await call("Bearer wrong")).status).toBe(401);
    vi.stubEnv("CRON_SECRET", "");
    expect((await call("Bearer ")).status).toBe(401);
  });

  it("answers 503 when there is nowhere to store", async () => {
    vi.stubEnv("CRON_SECRET", "right");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    expect((await call("Bearer right")).status).toBe(503);
  });
});
