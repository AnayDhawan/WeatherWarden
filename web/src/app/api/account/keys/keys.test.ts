// @vitest-environment node
// Create, use, limit and revoke against an in-memory table and limiter.
import { beforeAll, describe, expect, it, vi } from "vitest";

type Row = Record<string, unknown>;
const tables: Record<string, Row[]> = { api_keys: [], entitlements: [{ user_id: "u1", role: "developer" }] };

// Set to make another key appear during an insert, and the take-back fail.
let race = false;

function query(table: string) {
  const tests: ((r: Row) => boolean)[] = [];
  let change: Row | null = null;
  let added: Row | null = null;
  const run = () => {
    if (added) return [added];
    const rows = tables[table].filter((r) => tests.every((t) => t(r)));
    if (change) rows.forEach((r) => Object.assign(r, change));
    return rows;
  };
  const q = {
    select: () => q,
    order: () => q,
    insert: (row: Row) => {
      added = { id: `k${tables[table].length + 1}`, revoked_at: null, ...row };
      tables[table].push(added);
      if (race) tables[table].push({ ...added, id: "other", key_hash: "other" });
      return q;
    },
    delete: () => ({ eq: async () => ({ error: race ? { message: "down" } : null }) }),
    update: (row: Row) => ((change = row), q),
    eq: (column: string, value: unknown) => (tests.push((r) => r[column] === value), q),
    is: (column: string, value: unknown) => (tests.push((r) => r[column] === value), q),
    single: async () => ({ data: run()[0], error: null }),
    maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
    then: (done: (v: { data: Row[]; error: null }) => unknown) => Promise.resolve({ data: run(), error: null }).then(done),
  };
  return q;
}

let user: { id: string } = { id: "u1" };
vi.mock("next/server", () => ({ after: (task: () => unknown) => void task() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ getAll: () => [], set: () => {}, delete: () => {} }) }));
vi.mock("@supabase/ssr", () => ({ createServerClient: () => ({ auth: { getUser: async () => ({ data: { user } }) }, from: query }) }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ from: query }) }));
vi.mock("@upstash/redis", () => ({ Redis: class {} }));
vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class {
    static slidingWindow = (n: number) => n;
    seen = new Map<string, number>();
    constructor(private o: { limiter: number }) {}
    async limit(key: string) {
      const n = (this.seen.get(key) ?? 0) + 1;
      this.seen.set(key, n);
      // The real limits are hundreds a minute; the fake allows three.
      return { success: n <= 3, limit: this.o.limiter, remaining: 0, reset: Date.now() + 1000 };
    }
  },
}));

import { GET as cities } from "@/app/api/v1/cities/route";
import { DELETE } from "./[id]/route";
import { GET, POST } from "./route";

const account = (method = "GET", body?: object) => new Request("http://site/api/account/keys", { method, body: body ? JSON.stringify(body) : undefined });
const call = (key: string, from = "203.0.113.1") => cities(new Request("http://site/api/v1/cities", { headers: { authorization: `Bearer ${key}`, "x-forwarded-for": from } }));

beforeAll(() => {
  for (const n of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"]) vi.stubEnv(n, "x");
});

describe("API keys", () => {
  it.each(["researcher", "developer"])("work for the %s role", async (role) => {
    tables.entitlements[0].role = role;
    const made = await POST(account("POST", { name: role }));
    expect(made.status).toBe(201);
    expect((await call(((await made.json()) as { key: string }).key, "203.0.113.9")).status).toBe(200);
    tables.api_keys = [];
    tables.entitlements[0].role = "developer";
  });

  it("are closed to everyone else", async () => {
    user = { id: "u2" };
    expect((await POST(account("POST", { name: "mine" }))).status).toBe(403);
    user = { id: "u1" };
  });

  it("are stored as a hash, work, are limited, and stop when revoked", async () => {
    const made = await POST(account("POST", { name: "test" }));
    expect(made.status).toBe(201);
    const { key, record } = (await made.json()) as { key: string; record: { id: string } };
    expect(key).toMatch(/^ww_live_[A-Za-z0-9_-]{43}$/);
    expect(JSON.stringify(tables.api_keys)).not.toContain(key);
    expect(((await (await GET(account())).json()) as { keys: unknown[] }).keys).toHaveLength(1);

    const ok = await call(key);
    expect(ok.status).toBe(200);
    expect(ok.headers.get("RateLimit-Policy")).toBe("600;w=60");
    expect(ok.headers.get("Cache-Control")).toBe("private, no-store");

    await call(key);
    await call(key);
    expect((await call(key)).status).toBe(429);

    expect((await DELETE(account("DELETE"), { params: Promise.resolve({ id: record.id }) })).status).toBe(200);
    expect((await call(key)).status).toBe(401);
  });

  it("note the last use at most every five minutes, and stop with the developer role", async () => {
    const { key, record } = (await (await POST(account("POST", { name: "later" }))).json()) as { key: string; record: { id: string } };
    const row = tables.api_keys.find((r) => r.id === record.id)!;
    const clock = vi.spyOn(Date, "now");
    const start = new Date().getTime();
    const recent = new Date(start).toISOString();
    row.last_used_at = recent;
    await call(key);
    expect(row.last_used_at).toBe(recent);
    row.last_used_at = "2000-01-01T00:00:00.000Z";
    // Inside the minute the key comes from memory: no database, so nothing is written.
    await call(key);
    expect(row.last_used_at).toBe("2000-01-01T00:00:00.000Z");
    clock.mockReturnValue(start + 61_000);
    await call(key);
    await vi.waitFor(() => expect(row.last_used_at).not.toBe("2000-01-01T00:00:00.000Z"));
    tables.entitlements[0].role = "user";
    clock.mockReturnValue(start + 122_000);
    expect((await call(key, "203.0.113.2")).status).toBe(401);
    tables.entitlements[0].role = "developer";
    clock.mockRestore();
  });

  it("say so when a key over the limit cannot be taken back", async () => {
    race = true;
    tables.api_keys = Array.from({ length: 4 }, (_, i) => ({ id: `old${i}`, user_id: "u1", revoked_at: null }));
    const res = await POST(account("POST", { name: "sixth" }));
    expect(res.status).toBe(502);
    expect(await res.json()).toMatchObject({ error: "store-failed" });
    race = false;
  });

  it("answer 401 for a key that does not exist", async () => {
    expect((await call("ww_live_wrong")).status).toBe(401);
    expect((await call(`ww_live_${"a".repeat(43)}`)).status).toBe(401);
  });
});
