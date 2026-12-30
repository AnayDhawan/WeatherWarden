// The hourly snapshots, kept in Upstash Redis over its REST API. Server only.
import type { CitySnapshot } from "../types";

export type StoredCity = { snapshot: CitySnapshot; aqBySource: Record<string, CitySnapshot["aq"]>; storedAt: string };

// A stored city disappears after this, so nothing older can be shown.
export const STORE_TTL_S = 2 * 60 * 60;

function connection() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, headers: { Authorization: `Bearer ${token}` } } : null;
}

export function storeConfigured(): boolean {
  return connection() !== null;
}

const keyOf = (slug: string) => `ww:snapshot:${slug}`;

/** Null when there is no store, no entry, or the store fails: the caller then does what it did before. */
export async function readStored(slug: string, init: RequestInit & { next?: { revalidate: number } } = { cache: "no-store" }): Promise<StoredCity | null> {
  const c = connection();
  if (!c) return null;
  try {
    const res = await fetch(`${c.url}/get/${keyOf(slug)}`, { ...init, headers: c.headers });
    const body = (await res.json()) as { result?: string | null };
    return res.ok && body.result ? (JSON.parse(body.result) as StoredCity) : null;
  } catch {
    return null;
  }
}

export async function writeStored(slug: string, city: StoredCity): Promise<void> {
  const c = connection();
  if (!c) throw new Error("no store configured");
  const command = ["SET", keyOf(slug), JSON.stringify(city), "EX", STORE_TTL_S];
  const res = await fetch(c.url, { method: "POST", headers: c.headers, body: JSON.stringify(command), cache: "no-store" });
  if (!res.ok) throw new Error(`store write failed: HTTP ${res.status}`);
}
