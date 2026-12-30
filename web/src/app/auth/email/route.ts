// POST /auth/email {email}: mails a sign-in link. No passwords anywhere.
import { accountsConfigured, answer, sameOrigin, userClient } from "@/lib/auth/server";
import { checkEmailRateLimit } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  if (!accountsConfigured()) return answer({ error: "accounts-not-configured" }, 503);
  if (!sameOrigin(req)) return answer({ error: "wrong-origin" }, 403);
  const body = (await req.json().catch(() => null)) as { email?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  if (!EMAIL.test(email) || email.length > 254) return answer({ error: "bad-email" }, 400);
  const limited = await checkEmailRateLimit(req.headers, email);
  if (limited) {
    const wait = Math.max(1, limited.retryAfterSeconds);
    return answer({ error: "rate-limited", retryAfterSeconds: wait }, 429, { "Retry-After": String(wait) });
  }
  const db = await userClient();
  const { error } = await db.auth.signInWithOtp({ email, options: { emailRedirectTo: `${new URL(req.url).origin}/auth/callback` } });
  if (error) return answer({ error: "could-not-send" }, error.status === 429 ? 429 : 502);
  return answer({ sent: true });
}
