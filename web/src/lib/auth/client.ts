// The sign-in helpers the login screens call. No Supabase code or key reaches the browser.

export type Session = { email: string; role: "user" | "researcher" | "developer" } | null;

export function signInWithGoogle(): void {
  window.location.assign("/auth/google");
}

/** Sends a sign-in link. True when the mail was accepted. */
export async function signInWithEmail(email: string): Promise<boolean> {
  const res = await fetch("/auth/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
  return res.ok;
}

export async function signOut(): Promise<void> {
  await fetch("/auth/signout", { method: "POST" });
}

export async function getSession(): Promise<Session> {
  const res = await fetch("/api/account/session");
  return res.ok ? ((await res.json()) as { session: Session }).session : null;
}
