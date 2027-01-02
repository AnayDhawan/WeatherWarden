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

export type AccountStatus = { state: "unavailable" } | { state: "signed-out" } | { state: "signed-in"; session: NonNullable<Session> };

/** Where the visitor stands. Unavailable means the site has no accounts switched on, or the answer did not come. */
export async function accountStatus(send: typeof fetch = fetch): Promise<AccountStatus> {
  try {
    const res = await send("/api/account/session");
    if (res.status === 401) return { state: "signed-out" };
    if (!res.ok) return { state: "unavailable" };
    const { session } = (await res.json()) as { session: Session };
    return session ? { state: "signed-in", session } : { state: "signed-out" };
  } catch {
    return { state: "unavailable" };
  }
}

export type LinkResult = { ok: true } | { ok: false; error: "bad-email" | "rate-limited" | "could-not-send"; retryAfterSeconds?: number };

/** Asks for a login link by email and says why when it did not go. */
export async function requestEmailLink(email: string, send: typeof fetch = fetch): Promise<LinkResult> {
  try {
    const res = await send("/auth/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    if (res.ok) return { ok: true };
    const body = (await res.json().catch(() => ({}))) as { error?: string; retryAfterSeconds?: unknown };
    if (body.error === "bad-email") return { ok: false, error: "bad-email" };
    if (res.status === 429) return { ok: false, error: "rate-limited", ...(typeof body.retryAfterSeconds === "number" ? { retryAfterSeconds: body.retryAfterSeconds } : {}) };
    return { ok: false, error: "could-not-send" };
  } catch {
    return { ok: false, error: "could-not-send" };
  }
}

/** Removes the account and everything it holds. True when it is gone. */
export async function deleteAccount(send: typeof fetch = fetch): Promise<boolean> {
  try {
    return (await send("/api/account", { method: "DELETE" })).ok;
  } catch {
    return false;
  }
}

export type KeyRecord = { id: string; name: string; key_prefix: string; created_at: string; last_used_at: string | null; revoked_at: string | null };
export type NewKey = { ok: true; key: string; record: KeyRecord } | { ok: false; error: "bad-name" | "too-many-keys" | "failed"; max?: number };

/** The account's keys, never the keys themselves. Null when the list could not be read. */
export async function listKeys(send: typeof fetch = fetch): Promise<KeyRecord[] | null> {
  try {
    const res = await send("/api/account/keys");
    return res.ok ? ((await res.json()) as { keys: KeyRecord[] }).keys : null;
  } catch {
    return null;
  }
}

/** Makes a key. The key itself is in the answer once and is never stored in the clear. */
export async function createKey(name: string, send: typeof fetch = fetch): Promise<NewKey> {
  try {
    const res = await send("/api/account/keys", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
    const body = (await res.json().catch(() => ({}))) as { key?: string; record?: KeyRecord; error?: string; max?: number };
    if (res.ok && body.key && body.record) return { ok: true, key: body.key, record: body.record };
    if (body.error === "bad-name") return { ok: false, error: "bad-name" };
    if (body.error === "too-many-keys") return { ok: false, error: "too-many-keys", ...(typeof body.max === "number" ? { max: body.max } : {}) };
    return { ok: false, error: "failed" };
  } catch {
    return { ok: false, error: "failed" };
  }
}

export async function revokeKey(id: string, send: typeof fetch = fetch): Promise<boolean> {
  try {
    return (await send(`/api/account/keys/${encodeURIComponent(id)}`, { method: "DELETE" })).ok;
  } catch {
    return false;
  }
}
