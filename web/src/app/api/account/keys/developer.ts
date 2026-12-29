// Key routes are for accounts with the developer role.
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { answer, withUser } from "@/lib/auth/server";

export function withDeveloper(req: Request, make: (user: User, db: SupabaseClient) => Promise<Response>): Promise<Response> {
  return withUser(req, async (user, db) => {
    const { data } = await db.from("entitlements").select("role").eq("user_id", user.id).maybeSingle();
    return data?.role === "developer" ? make(user, db) : answer({ error: "not-a-developer" }, 403);
  });
}
