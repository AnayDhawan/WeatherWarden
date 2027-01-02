// @vitest-environment node
// Settings sync, export, sign-out and delete on a running server and the real database, with a throwaway user. Skipped unless WW_LIVE_AUTH=1.
//   cd web && WW_LIVE_AUTH=1 TARGET_URL=http://localhost:3000 node --env-file=.env.local ./node_modules/vitest/vitest.mjs run src/lib/auth/account.live.test.ts
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const base = (process.env.TARGET_URL ?? "http://localhost:3000").replace(/\/$/, "");

describe.skipIf(!process.env.WW_LIVE_AUTH)("an account, end to end", () => {
  let admin: SupabaseClient;
  let userId = "";
  const email = `account-${Date.now()}@example.com`;
  const password = crypto.randomUUID();

  beforeAll(async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
    const made = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (made.error) throw made.error;
    userId = made.data.user.id;
  }, 30_000);

  // Already gone if the test reached the delete; the error is then ignored.
  afterAll(async () => {
    if (userId) await admin.auth.admin.deleteUser(userId);
  });

  /** One browser: its own session cookies, the same ones the sign-in callback would set. */
  async function browser() {
    const jar = new Map<string, string>();
    const db = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      cookies: { getAll: () => [...jar].map(([name, value]) => ({ name, value })), setAll: (list) => list.forEach((c) => jar.set(c.name, c.value)) },
    });
    const signedIn = await db.auth.signInWithPassword({ email, password });
    if (signedIn.error) throw signedIn.error;
    await new Promise((r) => setTimeout(r, 500));
    return async (path: string, method = "GET", body?: object) => {
      const cookie = [...jar].filter(([, v]) => v).map(([name, value]) => `${name}=${value}`).join("; ");
      const res = await fetch(base + path, { method, headers: { cookie, origin: base, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      // Take the cookies the server changed, so signing out is seen.
      for (const line of res.headers.getSetCookie()) {
        const [pair] = line.split(";");
        jar.set(pair.slice(0, pair.indexOf("=")), pair.slice(pair.indexOf("=") + 1));
      }
      return res;
    };
  }

  it("restores settings in a second browser, exports them, signs out and deletes", async () => {
    const first = await browser();
    const second = await browser();
    expect((await (await first("/api/account/session")).json()).session).toMatchObject({ email, role: "user" });

    expect((await first("/api/account/settings", "PUT", { version: 1, settings: { units: "imperial", extra: "dropped" } })).status).toBe(200);
    const restored = (await (await second("/api/account/settings")).json()) as { settings: Record<string, unknown> };
    expect(restored.settings.units).toBe("imperial");
    expect(restored.settings).not.toHaveProperty("extra");

    const file = await second("/api/account/export");
    expect(file.headers.get("content-disposition")).toContain("attachment");
    expect(await file.json()).toMatchObject({ email, user_settings: { user_id: userId }, api_keys: [] });

    expect((await first("/auth/signout", "POST")).status).toBe(200);
    expect((await first("/api/account/session")).status).toBe(401);
    expect((await second("/api/account/session")).status).toBe(200);

    expect((await second("/api/account", "DELETE")).status).toBe(200);
    const left = await admin.from("user_settings").select("user_id").eq("user_id", userId);
    expect(left.data).toEqual([]);
    expect((await admin.auth.admin.getUserById(userId)).data.user).toBeNull();
  }, 60_000);
});
