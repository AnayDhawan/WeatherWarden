// @vitest-environment node
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

const sent: string[] = [];
const used = new Map<string, number>();
vi.mock("next/headers", () => ({ cookies: async () => ({ getAll: () => [], set: () => {}, delete: () => {} }) }));
vi.mock("@supabase/ssr", () => ({ createServerClient: () => ({ auth: { signInWithOtp: async (o: { email: string }) => (sent.push(o.email), { error: null }) } }) }));
vi.mock("@upstash/redis", () => ({ Redis: class {} }));
vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class {
    static slidingWindow = (n: number) => n;
    constructor(private o: { limiter: number; prefix: string }) {}
    async limit(key: string) {
      const id = `${this.o.prefix}:${key}`;
      used.set(id, (used.get(id) ?? 0) + 1);
      return { success: used.get(id)! <= this.o.limiter, limit: this.o.limiter, remaining: 0, reset: Date.now() + 5000 };
    }
  },
}));

import { POST } from "./route";

const send = (email: string, from: string) =>
  POST(new Request("http://site/auth/email", { method: "POST", headers: { "x-forwarded-for": from }, body: JSON.stringify({ email }) }));

beforeAll(() => {
  for (const n of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"]) vi.stubEnv(n, "x");
});
afterEach(() => (used.clear(), (sent.length = 0)));

describe("POST /auth/email limits", () => {
  it("caps one mailbox across many addresses, with Retry-After", async () => {
    for (let i = 0; i < 5; i++) expect((await send("A@example.com", `203.0.113.${i}`)).status).toBe(200);
    const res = await send("a@example.com", "203.0.113.99");
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThan(0);
  });

  it("caps all mail together", async () => {
    for (let i = 0; i < 30; i++) expect((await send(`p${i}@example.com`, `198.51.100.${i}`)).status).toBe(200);
    expect((await send("one-more@example.com", "198.51.100.200")).status).toBe(429);
    expect(sent).toHaveLength(30);
  });
});
