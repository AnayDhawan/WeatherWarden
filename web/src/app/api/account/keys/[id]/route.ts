// DELETE /api/account/keys/[id]: revokes one of the developer's keys.
import { forgetKey } from "@/lib/auth/keys";
import { answer } from "@/lib/auth/server";
import { withDeveloper } from "../developer";

export const dynamic = "force-dynamic";

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  return withDeveloper(req, async (user, db) => {
    const { data, error } = await db.from("api_keys").update({ revoked_at: new Date().toISOString() }).eq("id", id).eq("user_id", user.id).select("id");
    if (error) return answer({ error: "store-failed" }, 502);
    if (!data.length) return answer({ error: "unknown-key" }, 404);
    forgetKey(id);
    return answer({ revoked: true });
  });
}
