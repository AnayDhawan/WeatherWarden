// Per-client rate limit for the public API. Returns the headers to add to a normal answer, or the 429 to send. Inert without Upstash env.
import { checkRateLimit, REQUESTS_PER_MINUTE } from "../rateLimit";
import { SITE_CREDIT } from "./credit";

export type Limited = { headers: Record<string, string>; blocked: Response | null };

/** Cache-safe: the same on every answer, so a CDN copy never shows someone else's count. */
export const POLICY_HEADER = `${REQUESTS_PER_MINUTE};w=60`;

export async function applyRateLimit(req: Request): Promise<Limited> {
  const r = await checkRateLimit(req.headers);
  if (!r) return { headers: {}, blocked: null };
  if (r.ok) return { headers: { "RateLimit-Policy": POLICY_HEADER }, blocked: null };
  const retry = String(Math.max(1, r.retryAfterSeconds));
  const blocked = Response.json(
    { error: "rate-limited", retryAfterSeconds: Number(retry), limitPerMinute: r.limit, attribution: [SITE_CREDIT] },
    {
      status: 429,
      headers: {
        "Cache-Control": "no-store",
        "Retry-After": retry,
        "RateLimit-Policy": POLICY_HEADER,
        "RateLimit-Limit": String(r.limit),
        "RateLimit-Remaining": "0",
        "RateLimit-Reset": retry,
      },
    }
  );
  return { headers: {}, blocked };
}
