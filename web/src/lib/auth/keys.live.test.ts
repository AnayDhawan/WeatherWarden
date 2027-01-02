// @vitest-environment node
// Create, use and revoke a key on a running server and the real database, with a throwaway user. Skipped unless WW_LIVE_AUTH=1.
//   cd web && WW_LIVE_AUTH=1 TARGET_URL=http://localhost:3000 node --env-file=.env.local ./node_modules/vitest/vitest.mjs run src/lib/auth/keys.live.test.ts
import { createHash } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const base = (process.env.TARGET_URL ?? "http://localhost:3000").replace(/\/$/, "");
const role = process.env.KEY_ROLE ?? "researcher";

describe.skipIf(!process.env.WW_LIVE_AUTH)("API keys, end to end", () => {
  let admin: SupabaseClient;
  let userId = "";
  let cookie = "";

  beforeAll(async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
    const email = `keys-${Date.now()}@example.com`;
    const password = crypto.randomUUID();
    const made = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (made.error) throw made.error;
    userId = made.data.user.id;
    expect((await admin.from("entitlements").insert({ user_id: userId, role })).error).toBeNull();
    // The same session cookies the sign-in callback would set.
    const jar = new Map<string, string>();
    const db = createServerClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      cookies: { getAll: () => [...jar].map(([name, value]) => ({ name, value })), setAll: (list) => list.forEach((c) => jar.set(c.name, c.value)) },
    });
    const signedIn = await db.auth.signInWithPassword({ email, password });
    if (signedIn.error) throw signedIn.error;
    await new Promise((r) => setTimeout(r, 500));
    cookie = [...jar].map(([name, value]) => `${name}=${value}`).join("; ");
  }, 30_000);

  afterAll(async () => {
    if (userId) await admin.auth.admin.deleteUser(userId);
  });

  const account = (path: string, method = "GET", body?: object) =>
    fetch(`${base}/api/account/keys${path}`, { method, headers: { cookie, origin: base, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const use = (key: string) => fetch(`${base}/api/v1/city/singapore`, { headers: { authorization: `Bearer ${key}` } });

  it("makes a key, stores only its hash, accepts it and refuses it once revoked", async () => {
    const made = await account("", "POST", { name: "end to end" });
    expect(made.status).toBe(201);
    const { key, record } = (await made.json()) as { key: string; record: { id: string } };

    const { data } = await admin.from("api_keys").select("*").eq("id", record.id).single();
    expect(data.key_hash).toBe(createHash("sha256").update(key).digest("hex"));
    expect(JSON.stringify(data)).not.toContain(key);

    const ok = await use(key);
    expect(ok.status).toBe(200);
    expect(ok.headers.get("ratelimit-policy")).toBe("600;w=60");
    expect(ok.headers.get("cache-control")).toBe("private, no-store");
    expect((await account("")).status).toBe(200);

    expect((await account(`/${record.id}`, "DELETE")).status).toBe(200);
    // Another server instance may remember a good key for up to a minute.
    if (!base.includes("localhost")) await new Promise((r) => setTimeout(r, 65_000));
    expect((await use(key)).status).toBe(401);
  }, 120_000);
});
