// Shared adapter helpers. Adapters never throw: failures become { ok: false, error }. Keys come from ctx.env only and never end up in stored URLs.
import type { AdapterResult, CityQuery, FetchContext, Observation } from "../types";

export const DEFAULT_TIMEOUT_MS = 15_000;

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371.0088;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** A finite number from a number or numeric string, else null. "NA", "---", "", null, NaN, Infinity are null. */
export function num(x: unknown): number | null {
  if (typeof x === "number") return Number.isFinite(x) ? x : null;
  if (typeof x === "string") {
    const t = x.trim();
    if (t === "" || /^(NA|N\/A|---|null|undefined)$/i.test(t)) return null;
    const n = Number(t.replace(",", "."));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export const KT_TO_KMH = 1.852;
export const MS_TO_KMH = 3.6;

export function round(x: number, digits: number): number {
  const f = 10 ** digits;
  return Math.round(x * f) / f;
}

/** Remove secrets from a URL before it is stored, named or logged. */
export function redactUrl(url: string): string {
  return url.replace(/([?&](?:API_KEY|api[-_]?key|apikey|key|token)=)[^&]*/gi, "$1REDACTED");
}

export type HttpOk = { ok: true; status: number; text: string; headers: Headers; url: string };
export type HttpFail = { ok: false; status?: number; error: string; url: string };

/** GET with a timeout. Never throws. `url` in the result is already redacted. */
export async function httpGet(
  ctx: FetchContext,
  url: string,
  headers: Record<string, string> = {},
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<HttpOk | HttpFail> {
  const safe = redactUrl(url);
  try {
    const res = await ctx.fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
    const text = await res.text();
    if (!res.ok) return { ok: false, status: res.status, error: `HTTP ${res.status}`, url: safe };
    return { ok: true, status: res.status, text, headers: res.headers, url: safe };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? `${e.name}: ${e.message}` : "fetch failed", url: safe };
  }
}

export type HttpBytesOk = { ok: true; status: number; bytes: Uint8Array; headers: Headers; url: string };

/** GET a binary body (zip files). Never throws. */
export async function httpGetBytes(
  ctx: FetchContext,
  url: string,
  headers: Record<string, string> = {},
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<HttpBytesOk | HttpFail> {
  const safe = redactUrl(url);
  try {
    const res = await ctx.fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
    if (!res.ok) return { ok: false, status: res.status, error: `HTTP ${res.status}`, url: safe };
    return { ok: true, status: res.status, bytes: new Uint8Array(await res.arrayBuffer()), headers: res.headers, url: safe };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? `${e.name}: ${e.message}` : "fetch failed", url: safe };
  }
}

export function parseJson(text: string): { ok: true; value: unknown } | { ok: false; error: string } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, error: "invalid JSON" };
  }
}

export function failure(source: string, ctx: FetchContext, error: string, extras?: AdapterResult["extras"]): AdapterResult {
  return { source, fetchedAt: ctx.now().toISOString(), ok: false, observations: [], error, ...(extras ? { extras } : {}) };
}

export function success(source: string, ctx: FetchContext, observations: Observation[], extras?: AdapterResult["extras"]): AdapterResult {
  return { source, fetchedAt: ctx.now().toISOString(), ok: true, observations, ...(extras ? { extras } : {}) };
}

/** For keyed sources: a missing key is a skip, not a crash. Error text starts with "skipped:". */
export function skipped(source: string, ctx: FetchContext, envVar: string): AdapterResult {
  return failure(source, ctx, `skipped: ${envVar} is not set`);
}

export function isSkipped(r: AdapterResult): boolean {
  return !r.ok && (r.error ?? "").startsWith("skipped:");
}

export function obs(partial: Omit<Observation, "flags"> & { flags?: string[] }): Observation {
  return { ...partial, flags: partial.flags ?? [] };
}

/** Bounding box [minLon, minLat, maxLon, maxLat] around a city, from the radius. */
export function bbox(city: CityQuery): [number, number, number, number] {
  const dLat = city.radiusKm / 111.32;
  const dLon = city.radiusKm / (111.32 * Math.max(0.1, Math.cos((city.lat * Math.PI) / 180)));
  return [round(city.lon - dLon, 4), round(city.lat - dLat, 4), round(city.lon + dLon, 4), round(city.lat + dLat, 4)];
}

export function sleep(ms: number): Promise<void> {
  return ms > 0 ? new Promise((r) => setTimeout(r, ms)) : Promise.resolve();
}
