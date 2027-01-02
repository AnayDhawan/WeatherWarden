// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { accountStatus, createKey, deleteAccount, listKeys, requestEmailLink, revokeKey } from "./client";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const send = (res: Response | Error) => vi.fn(async () => { if (res instanceof Error) throw res; return res; }) as unknown as typeof fetch;

describe("accountStatus", () => {
  it("reads the session", async () => {
    expect(await accountStatus(send(json({ session: { email: "a@b.co", role: "user" } })))).toEqual({ state: "signed-in", session: { email: "a@b.co", role: "user" } });
  });
  it("says signed out on 401 and unavailable on 503 or a network error", async () => {
    expect(await accountStatus(send(json({ error: "not-signed-in" }, 401)))).toEqual({ state: "signed-out" });
    expect(await accountStatus(send(json({ error: "accounts-not-configured" }, 503)))).toEqual({ state: "unavailable" });
    expect(await accountStatus(send(new TypeError("offline")))).toEqual({ state: "unavailable" });
  });
});

describe("requestEmailLink", () => {
  it("posts the address as JSON", async () => {
    const f = send(json({ sent: true }));
    expect(await requestEmailLink("a@b.co", f)).toEqual({ ok: true });
    expect(f).toHaveBeenCalledWith("/auth/email", expect.objectContaining({ method: "POST", body: JSON.stringify({ email: "a@b.co" }) }));
  });
  it("names why it did not go", async () => {
    expect(await requestEmailLink("x", send(json({ error: "bad-email" }, 400)))).toEqual({ ok: false, error: "bad-email" });
    expect(await requestEmailLink("a@b.co", send(json({ error: "rate-limited", retryAfterSeconds: 42 }, 429)))).toEqual({ ok: false, error: "rate-limited", retryAfterSeconds: 42 });
    expect(await requestEmailLink("a@b.co", send(json({ error: "could-not-send" }, 429)))).toEqual({ ok: false, error: "rate-limited" });
    expect(await requestEmailLink("a@b.co", send(json({ error: "could-not-send" }, 502)))).toEqual({ ok: false, error: "could-not-send" });
    expect(await requestEmailLink("a@b.co", send(new TypeError("offline")))).toEqual({ ok: false, error: "could-not-send" });
  });
});

describe("account and keys", () => {
  const record = { id: "k1", name: "app", key_prefix: ["ww", "live", "0000"].join("_"), created_at: "2027-01-02T10:00:00Z", last_used_at: null, revoked_at: null };
  it("deletes the account with DELETE", async () => {
    const f = send(json({ deleted: true }));
    expect(await deleteAccount(f)).toBe(true);
    expect(f).toHaveBeenCalledWith("/api/account", { method: "DELETE" });
    expect(await deleteAccount(send(json({ error: "delete-failed" }, 502)))).toBe(false);
  });
  it("lists keys, or null when the list cannot be read", async () => {
    expect(await listKeys(send(json({ keys: [record] })))).toEqual([record]);
    expect(await listKeys(send(json({ error: "not-a-developer" }, 403)))).toBeNull();
  });
  it("makes a key and reports the refusals", async () => {
    expect(await createKey("app", send(json({ key: "ww_live_x", record }, 201)))).toEqual({ ok: true, key: "ww_live_x", record });
    expect(await createKey("", send(json({ error: "bad-name" }, 400)))).toEqual({ ok: false, error: "bad-name" });
    expect(await createKey("app", send(json({ error: "too-many-keys", max: 5 }, 409)))).toEqual({ ok: false, error: "too-many-keys", max: 5 });
    expect(await createKey("app", send(json({ error: "store-failed" }, 502)))).toEqual({ ok: false, error: "failed" });
  });
  it("revokes a key by its id, encoded", async () => {
    const f = send(json({ revoked: true }));
    expect(await revokeKey("a/b", f)).toBe(true);
    expect(f).toHaveBeenCalledWith("/api/account/keys/a%2Fb", { method: "DELETE" });
  });
});
