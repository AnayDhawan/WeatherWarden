// DELETE /api/account: removes the signed-in user. Their rows go with them (on delete cascade).
import { adminClient, answer, markSignedIn, withUser } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export function DELETE(req: Request) {
  return withUser(req, async (user, db) => {
    const { error } = await adminClient().auth.admin.deleteUser(user.id);
    if (error) return answer({ error: "delete-failed" }, 502);
    await db.auth.signOut({ scope: "local" });
    await markSignedIn(false);
    return answer({ deleted: true });
  });
}
