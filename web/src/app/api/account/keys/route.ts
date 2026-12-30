// GET lists the developer's keys (never the key itself). POST {name} makes one and shows it once.
import { makeKey } from "@/lib/auth/keys";
import { adminClient, answer } from "@/lib/auth/server";
import { withDeveloper } from "./developer";

export const dynamic = "force-dynamic";

const MAX_ACTIVE = 5;
const COLUMNS = "id, name, key_prefix, created_at, last_used_at, revoked_at";

export function GET(req: Request) {
  return withDeveloper(req, async (user, db) => {
    const { data, error } = await db.from("api_keys").select(COLUMNS).eq("user_id", user.id).order("created_at");
    return error ? answer({ error: "store-failed" }, 502) : answer({ keys: data });
  });
}

export function POST(req: Request) {
  return withDeveloper(req, async (user) => {
    const body = (await req.json().catch(() => null)) as { name?: unknown } | null;
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 60) return answer({ error: "bad-name" }, 400);
    const admin = adminClient();
    const active = await admin.from("api_keys").select("id").eq("user_id", user.id).is("revoked_at", null);
    if (active.error) return answer({ error: "store-failed" }, 502);
    if (active.data.length >= MAX_ACTIVE) return answer({ error: "too-many-keys", max: MAX_ACTIVE }, 409);
    const { key, hash, prefix } = makeKey();
    const { data, error } = await admin.from("api_keys").insert({ user_id: user.id, name, key_hash: hash, key_prefix: prefix }).select(COLUMNS).single();
    if (error) return answer({ error: "store-failed" }, 502);
    // Requests made at the same moment can all pass the count above, so count again and take this one back.
    const now = await admin.from("api_keys").select("id").eq("user_id", user.id).is("revoked_at", null);
    if (now.error || now.data.length > MAX_ACTIVE) {
      const undo = await admin.from("api_keys").delete().eq("id", data.id);
      // The extra key is still active: say so instead of "too many".
      if (undo.error) return answer({ error: "store-failed", keyStillActive: data.id }, 502);
      return answer({ error: "too-many-keys", max: MAX_ACTIVE }, 409);
    }
    return answer({ key, record: data }, 201);
  });
}
