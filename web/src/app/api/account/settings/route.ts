// The signed-in user's synced settings. GET reads them, PUT replaces them.
import { answer, withUser } from "@/lib/auth/server";
import { migrate, SETTINGS_VERSION } from "@/lib/settings/schema";

export const dynamic = "force-dynamic";

export function GET(req: Request) {
  return withUser(req, async (user, db) => {
    const { data, error } = await db.from("user_settings").select("settings, schema_version").eq("user_id", user.id).maybeSingle();
    if (error) return answer({ error: "store-failed" }, 502);
    return answer({ settings: data ? migrate({ version: data.schema_version, settings: data.settings }) : null });
  });
}

export function PUT(req: Request) {
  return withUser(req, async (user, db) => {
    const body = (await req.json().catch(() => null)) as { version?: unknown; settings?: unknown } | null;
    if (typeof body?.version !== "number" || !body.settings || typeof body.settings !== "object") return answer({ error: "bad-settings" }, 400);
    // Only known fields with allowed values are stored, so nothing else can be put in the row.
    const row = { user_id: user.id, settings: migrate(body), schema_version: SETTINGS_VERSION, updated_at: new Date().toISOString() };
    const { error } = await db.from("user_settings").upsert(row);
    return error ? answer({ error: "store-failed" }, 502) : answer({ saved: true });
  });
}
