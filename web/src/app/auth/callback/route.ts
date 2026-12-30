// GET /auth/callback: swaps the code from Google or the mail link for a session.
import { accountsConfigured, markSignedIn, userClient } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  let ok = false;
  if (code && accountsConfigured()) {
    const db = await userClient();
    ok = !(await db.auth.exchangeCodeForSession(code)).error;
  }
  if (ok) await markSignedIn(true);
  return new Response(null, { status: 303, headers: { Location: ok ? "/settings" : "/settings?signin=failed", "Cache-Control": "no-store" } });
}
