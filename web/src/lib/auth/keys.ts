// API keys: ww_live_ and 32 random bytes. Only the hash is stored. Server only.
import { createHash, randomBytes } from "node:crypto";
import { accountsConfigured, adminClient } from "./server";

export const KEY_START = "ww_live_";
const KEY_SHAPE = /^ww_live_[A-Za-z0-9_-]{43}$/;

export function hashKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

export function makeKey(): { key: string; hash: string; prefix: string } {
  const key = KEY_START + randomBytes(32).toString("base64url");
  // Enough to tell keys apart in a list.
  return { key, hash: hashKey(key), prefix: key.slice(0, KEY_START.length + 8) };
}

/** The id of a live key, "unknown" for a wrong or revoked one, "error" when the database cannot be asked. */
export async function findKey(key: string): Promise<{ id: string } | "unknown" | "error"> {
  if (!KEY_SHAPE.test(key) || !accountsConfigured()) return "unknown";
  const db = adminClient();
  const { data, error } = await db.from("api_keys").select("id").eq("key_hash", hashKey(key)).is("revoked_at", null).maybeSingle();
  if (error) return "error";
  if (!data) return "unknown";
  await db.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", data.id);
  return { id: data.id as string };
}
