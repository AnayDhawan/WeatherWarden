// API keys: ww_live_ and 32 random bytes. Only the hash is stored. Server only.
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { after } from "next/server";
import { accountsConfigured, adminClient } from "./server";

export const KEY_START = "ww_live_";
// Researcher mode opens API keys (KEY_DECISIONS). "developer" is the older name of the same mode.
const KEY_ROLES: unknown[] = ["researcher", "developer"];
export const canUseKeys = (role: unknown) => KEY_ROLES.includes(role);
// last_used_at is for people to read, so it is not written on every request.
const TOUCH_MS = 5 * 60_000;
// A good key is remembered this long by each server instance, so most requests skip the database.
const CACHE_MS = 60_000;
const known = new Map<string, { id: string; until: number }>();
const KEY_SHAPE = /^ww_live_[A-Za-z0-9_-]{43}$/;

export function hashKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

export function makeKey(): { key: string; hash: string; prefix: string } {
  const key = KEY_START + randomBytes(32).toString("base64url");
  // Enough to tell keys apart in a list.
  return { key, hash: hashKey(key), prefix: key.slice(0, KEY_START.length + 8) };
}

/** Called on revoke. Other instances forget within CACHE_MS. */
export function forgetKey(id: string): void {
  for (const [hash, key] of known) if (key.id === id) known.delete(hash);
}

/** The id of a live key, "unknown" for a wrong or revoked one, "error" when the database cannot be asked. */
export async function findKey(key: string): Promise<{ id: string } | "unknown" | "error"> {
  if (!KEY_SHAPE.test(key)) return "unknown";
  if (!accountsConfigured()) return "error";
  const hash = hashKey(key);
  const hit = known.get(hash);
  if (hit && hit.until > Date.now()) return { id: hit.id };
  known.delete(hash);
  const db = adminClient();
  const { data, error } = await db.from("api_keys").select("id, user_id, last_used_at").eq("key_hash", hash).is("revoked_at", null).maybeSingle();
  if (error) return "error";
  if (!data) return "unknown";
  // A key stops working when its owner loses the role.
  const owner = await db.from("entitlements").select("role").eq("user_id", data.user_id).maybeSingle();
  if (owner.error) return "error";
  if (!canUseKeys(owner.data?.role)) return "unknown";
  if (!data.last_used_at || Date.now() - Date.parse(data.last_used_at) > TOUCH_MS) {
    after(async () => {
      await db.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", data.id);
    });
  }
  known.set(hash, { id: data.id as string, until: Date.now() + CACHE_MS });
  return { id: data.id as string };
}
