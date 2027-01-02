// Key routes are for accounts in researcher mode.
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { canUseKeys } from "@/lib/auth/keys";
import { answer, withUser } from "@/lib/auth/server";

export function withDeveloper(req: Request, make: (user: User, db: SupabaseClient) => Promise<Response>): Promise<Response> {
  return withUser(req, async (user, db) => {
    const { data } = await db.from("entitlements").select("role").eq("user_id", user.id).maybeSingle();
    return canUseKeys(data?.role) ? make(user, db) : answer({ error: "not-a-developer" }, 403);
  });
}
