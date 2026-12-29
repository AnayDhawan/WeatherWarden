// Rate limit for the public API: per address without a key, per key with "Authorization: Bearer <key>". Inert without Upstash env.
import { findKey } from "../auth/keys";
import { checkKeyRateLimit, checkRateLimit, KEY_REQUESTS_PER_MINUTE, REQUESTS_PER_MINUTE, type RateLimitResult } from "../rateLimit";
import { SITE_CREDIT } from "./credit";

export type Limited = { headers: Record<string, string>; blocked: Response | null; keyed?: boolean };

/** Cache-safe: the same on every answer, so a CDN copy never shows someone else's count. */
export const POLICY_HEADER = `${REQUESTS_PER_MINUTE};w=60`;

function refuse(status: number, body: object, headers: Record<string, string> = {}): Limited {
  return { headers: {}, blocked: Response.json({ ...body, attribution: [SITE_CREDIT] }, { status, headers: { "Cache-Control": "no-store", ...headers } }) };
}

function judge(r: RateLimitResult | null, policy: string): Limited {
  if (!r) return { headers: {}, blocked: null };
  if (r.ok) return { headers: { "RateLimit-Policy": policy }, blocked: null };
  const retry = String(Math.max(1, r.retryAfterSeconds));
  return refuse(
    429,
    { error: "rate-limited", retryAfterSeconds: Number(retry), limitPerMinute: r.limit },
    { "Retry-After": retry, "RateLimit-Policy": policy, "RateLimit-Limit": String(r.limit), "RateLimit-Remaining": "0", "RateLimit-Reset": retry }
  );
}

export async function applyRateLimit(req: Request): Promise<Limited> {
  const bearer = /^Bearer\s+(.*)$/i.exec(req.headers.get("authorization") ?? "");
  if (!bearer) return judge(await checkRateLimit(req.headers), POLICY_HEADER);

  const found = await findKey(bearer[1].trim());
  if (found === "error") return refuse(503, { error: "key-check-failed" }, { "Retry-After": "30" });
  if (found === "unknown") {
    // Wrong keys count against the address, so guessing is limited too.
    const anonymous = judge(await checkRateLimit(req.headers), POLICY_HEADER);
    return anonymous.blocked ? anonymous : refuse(401, { error: "bad-api-key" });
  }
  return { ...judge(await checkKeyRateLimit(found.id), `${KEY_REQUESTS_PER_MINUTE};w=60`), keyed: true };
}
