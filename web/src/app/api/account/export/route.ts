// GET /api/account/export: everything the account holds, as a JSON file.
import { answer, withUser } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export function GET(req: Request) {
  return withUser(req, async (user, db) => {
    const { data, error } = await db.from("user_settings").select("*").eq("user_id", user.id).maybeSingle();
    if (error) return answer({ error: "store-failed" }, 502);
    const keys = await db.from("api_keys").select("name, key_prefix, created_at, last_used_at, revoked_at").eq("user_id", user.id);
    if (keys.error) return answer({ error: "store-failed" }, 502);
    const res = answer({ email: user.email ?? "", user_settings: data, api_keys: keys.data });
    res.headers.set("Content-Disposition", 'attachment; filename="weatherwarden-account.json"');
    return res;
  });
}
