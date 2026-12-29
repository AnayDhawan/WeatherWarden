// GET /api/account/session: who is signed in, and with what role.
import { answer, withUser } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export function GET(req: Request) {
  return withUser(req, async (user, db) => {
    const { data } = await db.from("entitlements").select("role").eq("user_id", user.id).maybeSingle();
    return answer({ session: { email: user.email ?? "", role: data?.role ?? "user" } });
  });
}
