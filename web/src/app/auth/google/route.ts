// GET /auth/google: sends the visitor to Google, which comes back to /auth/callback.
import { accountsConfigured, answer, userClient } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!accountsConfigured()) return answer({ error: "accounts-not-configured" }, 503);
  const db = await userClient();
  const { data, error } = await db.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${new URL(req.url).origin}/auth/callback`, scopes: "email profile" },
  });
  if (error || !data.url) return answer({ error: "sign-in-failed" }, 502);
  return Response.redirect(data.url, 302);
}
