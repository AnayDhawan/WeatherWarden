// GET /api/account/export: everything the account holds, as a JSON file.
import { answer, withUser } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export function GET(req: Request) {
  return withUser(req, async (user, db) => {
    const { data, error } = await db.from("user_settings").select("*").eq("user_id", user.id).maybeSingle();
    if (error) return answer({ error: "store-failed" }, 502);
    const res = answer({ email: user.email ?? "", user_settings: data });
    res.headers.set("Content-Disposition", 'attachment; filename="weatherwarden-account.json"');
    return res;
  });
}
