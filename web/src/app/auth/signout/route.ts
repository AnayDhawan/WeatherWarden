// POST /auth/signout: ends this browser's session.
import { accountsConfigured, answer, markSignedIn, sameOrigin, userClient } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return answer({ error: "wrong-origin" }, 403);
  if (accountsConfigured()) await (await userClient()).auth.signOut({ scope: "local" });
  await markSignedIn(false);
  return answer({ signedOut: true });
}
