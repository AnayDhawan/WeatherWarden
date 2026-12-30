// Per-client rate limit for the public API, backed by Upstash Redis.
// With no UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN every request passes. A store outage also lets requests through.
// Cache headers do most of the work: a cached answer never reaches this code. IPv6 clients are counted by their /64.
// An address never reaches Redis or a log: the key is an HMAC-SHA256 of it under the store's own token (stable across instances, secret per deploy).

import { createHmac } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/** Requests a minute per client, above anything a person browsing produces. */
export const REQUESTS_PER_MINUTE = 120;
/** Requests a minute per API key. */
export const KEY_REQUESTS_PER_MINUTE = 600;
/** Sign-in mails a minute per client. The mail quota is small and shared by everyone. */
export const EMAILS_PER_MINUTE = 3;


// Sign-in mails per hour, to one mailbox and in total: many addresses could still drain the shared mail quota.
export const EMAILS_PER_HOUR_PER_MAILBOX = 5;
export const EMAILS_PER_HOUR_TOTAL = 30;

// The Redis prefix of each limit.
const LIMITS = {
  "weatherwarden-api": [REQUESTS_PER_MINUTE, "1 m"],
  "weatherwarden-key": [KEY_REQUESTS_PER_MINUTE, "1 m"],
  "weatherwarden-email": [EMAILS_PER_MINUTE, "1 m"],
  "weatherwarden-email-mailbox": [EMAILS_PER_HOUR_PER_MAILBOX, "1 h"],
  "weatherwarden-email-total": [EMAILS_PER_HOUR_TOTAL, "1 h"],
} as const;

type LimitName = keyof typeof LIMITS;

const limiters = new Map<LimitName, Ratelimit | null>();

function getLimiter(name: LimitName): Ratelimit | null {
  const made = limiters.get(name);
  if (made !== undefined) return made;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  // No credentials means no limiting, not a crash.
  const [max, window] = LIMITS[name];
  const limiter =
    url && token
      ? new Ratelimit({ redis: new Redis({ url, token }), limiter: Ratelimit.slidingWindow(max, window), analytics: false, prefix: name })
      : null;
  limiters.set(name, limiter);
  return limiter;
}

/** Strips brackets, a port and a zone id, leaving a bare address. */
function bareAddress(raw: string): string {
  let addr = raw.trim();

  if (addr.startsWith("[")) {
    const close = addr.indexOf("]");
    if (close > 0) return addr.slice(1, close).split("%")[0];
  }

  // A single colon with a dot means IPv4 with a port; IPv6 always has two or more.
  const firstColon = addr.indexOf(":");
  if (firstColon > 0 && addr.indexOf(":", firstColon + 1) === -1 && addr.includes(".")) {
    addr = addr.slice(0, firstColon);
  }

  return addr.split("%")[0];
}

/** The eight hextets of an IPv6 address, or null if it does not parse. */
function expandIpv6(addr: string): number[] | null {
  const halves = addr.split("::");
  if (halves.length > 2) return null;

  const toHextets = (part: string): number[] | null => {
    if (part === "") return [];
    const groups = part.split(":");
    const out: number[] = [];

    for (let i = 0; i < groups.length; i++) {
      const g = groups[i];
      // A trailing dotted quad (::ffff:203.0.113.4) occupies two hextets.
      if (g.includes(".")) {
        if (i !== groups.length - 1) return null;
        const octets = g.split(".");
        if (octets.length !== 4) return null;
        const nums = octets.map((o) => (/^\d{1,3}$/.test(o) ? Number(o) : NaN));
        if (nums.some((n) => Number.isNaN(n) || n > 255)) return null;
        out.push((nums[0] << 8) | nums[1], (nums[2] << 8) | nums[3]);
        continue;
      }
      if (!/^[0-9a-fA-F]{1,4}$/.test(g)) return null;
      out.push(parseInt(g, 16));
    }
    return out;
  };

  const head = toHextets(halves[0]);
  const tail = halves.length === 2 ? toHextets(halves[1]) : [];
  if (head === null || tail === null) return null;

  if (halves.length === 1) return head.length === 8 ? head : null;

  const gap = 8 - head.length - tail.length;
  if (gap < 1) return null;
  return [...head, ...Array(gap).fill(0), ...tail];
}

/** The key a request is counted against: the IPv4 address, or the /64 of an IPv6 one (a client can pick any address inside its /64). */
export function rateLimitKey(headers: Headers): string {
  const forwardedFor = headers.get("x-forwarded-for");
  const raw = forwardedFor
    ? forwardedFor.split(",")[0].trim()
    : headers.get("x-real-ip") ?? "unknown";

  if (raw === "unknown" || !raw.includes(":")) return raw;

  const addr = bareAddress(raw);
  if (!addr.includes(":")) return addr;

  const hextets = expandIpv6(addr);
  if (!hextets) return raw;

  // ::ffff:203.0.113.4 is an IPv4 client behind an IPv6-aware proxy. It has no
  // meaningful /64, so it keys on the IPv4 address.
  const isIpv4Mapped = hextets.slice(0, 5).every((h) => h === 0) && hextets[5] === 0xffff;
  if (isIpv4Mapped) {
    const a = hextets[6];
    const b = hextets[7];
    return `${a >> 8}.${a & 0xff}.${b >> 8}.${b & 0xff}`;
  }

  const prefix = hextets
    .slice(0, 4)
    .map((h) => h.toString(16))
    .join(":");
  return `${prefix}::/64`;
}

/** What is stored in Redis: the counting key, hashed so no address is kept. The Upstash token is the per-deploy secret. */
export function hashedKey(key: string, secret: string): string {
  return createHmac("sha256", secret).update(key).digest("hex");
}

export type RateLimitResult = {
  ok: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
};

async function count(name: LimitName, key: string): Promise<RateLimitResult | null> {
  const ratelimit = getLimiter(name);
  if (!ratelimit) return null;

  try {
    const { success, limit, remaining, reset } = await ratelimit.limit(key);
    return {
      ok: success,
      limit,
      remaining,
      retryAfterSeconds: Math.max(0, Math.ceil((reset - Date.now()) / 1000)),
    };
  } catch (error) {
    // Only the error's name: the store's error text carries the command, key included.
    console.error("Rate limit check failed, failing open:", error instanceof Error ? error.name : "unknown error");
    return null;
  }
}

const secretHash = (key: string) => hashedKey(key, process.env.UPSTASH_REDIS_REST_TOKEN ?? "");

/** Null means no opinion (no store configured, or the store failed): the request proceeds. */
export function checkRateLimit(headers: Headers): Promise<RateLimitResult | null> {
  return count("weatherwarden-api", secretHash(rateLimitKey(headers)));
}

/** A request with a valid API key is counted against the key's id, not the address. */
export function checkKeyRateLimit(keyId: string): Promise<RateLimitResult | null> {
  return count("weatherwarden-key", keyId);
}

/** The first mail limit that is used up, else null. A refused request does not count against the later ones. */
export async function checkEmailRateLimit(headers: Headers, email: string): Promise<RateLimitResult | null> {
  const checks: Array<[LimitName, string]> = [
    ["weatherwarden-email", rateLimitKey(headers)],
    ["weatherwarden-email-mailbox", email.toLowerCase()],
    ["weatherwarden-email-total", "all"],
  ];
  for (const [name, key] of checks) {
    const result = await count(name, secretHash(key));
    if (result && !result.ok) return result;
  }
  return null;
}

/** Test seam: forces the limiters to be rebuilt after env vars change. */
export function _resetRateLimitForTests() {
  limiters.clear();
}
