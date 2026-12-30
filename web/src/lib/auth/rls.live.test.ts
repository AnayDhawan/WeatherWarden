// @vitest-environment node
// Row level security against the real project, with two throwaway users that are deleted afterwards. Skipped unless WW_LIVE_AUTH=1.
//   cd web && WW_LIVE_AUTH=1 node --env-file=.env.local ./node_modules/vitest/vitest.mjs run src/lib/auth/rls.live.test.ts
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const options = { auth: { persistSession: false, autoRefreshToken: false } };

describe.skipIf(!process.env.WW_LIVE_AUTH)("row level security", () => {
  let admin: SupabaseClient;
  const users: { id: string; db: SupabaseClient }[] = [];

  beforeAll(async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, options);
    for (const name of ["a", "b"]) {
      const email = `rls-${name}-${Date.now()}@example.com`;
      const password = crypto.randomUUID();
      const made = await admin.auth.admin.createUser({ email, password, email_confirm: true });
      if (made.error) throw made.error;
      const db = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, options);
      const signedIn = await db.auth.signInWithPassword({ email, password });
      if (signedIn.error) throw signedIn.error;
      users.push({ id: made.data.user.id, db });
    }
  }, 30_000);

  afterAll(async () => {
    for (const u of users) await admin.auth.admin.deleteUser(u.id);
  });

  it("lets a user write and read only their own settings", async () => {
    const [a, b] = users;
    const row = { user_id: b.id, settings: {}, schema_version: 1 };
    expect((await b.db.from("user_settings").insert(row)).error).toBeNull();
    expect((await a.db.from("user_settings").select("*").eq("user_id", b.id)).data).toEqual([]);
    expect((await a.db.from("user_settings").upsert(row)).error).not.toBeNull();
    expect((await b.db.from("user_settings").select("*")).data).toHaveLength(1);
  });

  it("shows a user only their own API keys, lets them revoke, and never lets a key come back", async () => {
    const [a, b] = users;
    const made = await admin.from("api_keys").insert({ user_id: b.id, name: "t", key_hash: `test-${b.id}`, key_prefix: "ww_live_test" }).select("id").single();
    expect(made.error).toBeNull();
    expect((await a.db.from("api_keys").select("id")).data).toEqual([]);
    expect((await b.db.from("api_keys").insert({ user_id: b.id, name: "x", key_hash: "x", key_prefix: "x" })).error).not.toBeNull();
    const revoke = await b.db.from("api_keys").update({ revoked_at: new Date().toISOString() }).eq("id", made.data!.id).select("id");
    expect(revoke.data).toHaveLength(1);
    expect((await b.db.from("api_keys").update({ revoked_at: null }).eq("id", made.data!.id)).error).not.toBeNull();
  });

  it("lets nobody give themselves a role", async () => {
    const [a] = users;
    expect((await a.db.from("entitlements").insert({ user_id: a.id, role: "developer" })).error).not.toBeNull();
    await admin.from("entitlements").insert({ user_id: a.id, role: "user" });
    await a.db.from("entitlements").update({ role: "developer" }).eq("user_id", a.id);
    expect((await a.db.from("entitlements").select("role")).data).toEqual([{ role: "user" }]);
  });
});
