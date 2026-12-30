// Supabase on the server. The browser never talks to Supabase itself: it calls our routes, and the session lives in cookies.
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { cookies } from "next/headers";

/** A cookie with no secret in it, so the page knows whether to ask for synced settings. */
export const SIGNED_IN_COOKIE = "ww-signed-in";

export function accountsConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/** Acts as the visitor: row level security applies. */
export async function userClient(): Promise<SupabaseClient> {
  const jar = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => list.forEach(({ name, value, options }) => jar.set(name, value, options)),
    },
  });
}

/** Bypasses row level security. Server routes only, after their own checks. */
export function adminClient(): SupabaseClient {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function markSignedIn(signedIn: boolean): Promise<void> {
  const jar = await cookies();
  if (signedIn) jar.set(SIGNED_IN_COOKIE, "1", { path: "/", sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 365 });
  else jar.delete(SIGNED_IN_COOKIE);
}

export function answer(body: object, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

/** A page on another site must not be able to act with the visitor's cookies. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  return !origin || origin === new URL(req.url).origin;
}

/** Runs `make` for the signed-in user, or answers why it cannot. */
export async function withUser(req: Request, make: (user: User, db: SupabaseClient) => Promise<Response>): Promise<Response> {
  if (!accountsConfigured()) return answer({ error: "accounts-not-configured" }, 503);
  if (req.method !== "GET" && !sameOrigin(req)) return answer({ error: "wrong-origin" }, 403);
  const db = await userClient();
  const { data } = await db.auth.getUser();
  if (!data.user) return answer({ error: "not-signed-in" }, 401);
  return make(data.user, db);
}
