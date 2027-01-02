import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { leaks, textOutsideCode } from "@/lib/ww/visibleText";
import AccountPanel from "./AccountPanel";

type Reply = { status?: number; body?: unknown };
let routes: Record<string, (init?: RequestInit) => Reply>;
const calls: string[] = [];

// Built from parts so a secret scanner does not take the fake prefix for a real key.
const PREFIX = ["ww", "live", "0000"].join("_");
const KEY = { id: "k1", name: "my app", key_prefix: PREFIX, created_at: "2027-01-02T10:00:00Z", last_used_at: null, revoked_at: null };

beforeEach(() => {
  calls.length = 0;
  routes = {};
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push(`${init?.method ?? "GET"} ${url}`);
      const r = routes[`${init?.method ?? "GET"} ${url}`]?.(init) ?? { status: 404, body: {} };
      return new Response(JSON.stringify(r.body ?? {}), { status: r.status ?? 200, headers: { "Content-Type": "application/json" } });
    }),
  );
  window.history.replaceState(null, "", "/settings");
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const signedOut = () => (routes["GET /api/account/session"] = () => ({ status: 401, body: { error: "not-signed-in" } }));
const signedIn = (role: string) => (routes["GET /api/account/session"] = () => ({ body: { session: { email: "anay@example.com", role } } }));
const settle = () => act(async () => {});

describe("account panel", () => {
  it("is not drawn when the site has no accounts switched on", async () => {
    routes["GET /api/account/session"] = () => ({ status: 503, body: { error: "accounts-not-configured" } });
    const { container } = render(<AccountPanel />);
    await settle();
    expect(container.innerHTML).toBe("");
  });

  it("signed out: a Google link to the server route and an email form, and nothing else is fetched", async () => {
    signedOut();
    render(<AccountPanel />);
    expect(await screen.findByTestId("account-panel")).toHaveAttribute("data-state", "signed-out");
    expect(screen.getByTestId("google-login")).toHaveAttribute("href", "/auth/google");
    expect(screen.getByRole("link", { name: "privacy page" })).toHaveAttribute("href", "/privacy");
    expect(calls).toEqual(["GET /api/account/session"]);
  });

  it("sends the email login and says where to look", async () => {
    signedOut();
    routes["POST /auth/email"] = (init) => {
      expect(JSON.parse(String(init?.body))).toEqual({ email: "anay@example.com" });
      return { body: { sent: true } };
    };
    render(<AccountPanel />);
    const form = await screen.findByTestId("email-login");
    fireEvent.change(within(form).getByLabelText("or get a login link by email"), { target: { value: " anay@example.com " } });
    await act(async () => {
      fireEvent.click(within(form).getByRole("button", { name: "Email me a login link" }));
    });
    expect(screen.getByTestId("link-sent")).toHaveTextContent("Check your inbox for the login link.");
  });

  it("explains a refusal: the wait when rate limited, and a send that failed", async () => {
    signedOut();
    routes["POST /auth/email"] = () => ({ status: 429, body: { error: "rate-limited", retryAfterSeconds: 42 } });
    render(<AccountPanel />);
    const form = await screen.findByTestId("email-login");
    fireEvent.change(within(form).getByLabelText("or get a login link by email"), { target: { value: "a@b.co" } });
    await act(async () => {
      fireEvent.click(within(form).getByRole("button", { name: "Email me a login link" }));
    });
    expect(screen.getByTestId("link-error")).toHaveTextContent("Try again in 42 seconds.");
    routes["POST /auth/email"] = () => ({ status: 502, body: { error: "could-not-send" } });
    await act(async () => {
      fireEvent.click(within(form).getByRole("button", { name: "Email me a login link" }));
    });
    expect(screen.getByTestId("link-error")).toHaveTextContent("could not be sent");
  });

  it("says so when the callback sent the visitor back with signin=failed", async () => {
    window.history.replaceState(null, "", "/settings?signin=failed");
    signedOut();
    render(<AccountPanel />);
    expect(await screen.findByTestId("login-failed")).toHaveTextContent("That login did not work.");
  });

  it("signed in as a plain account: the email, researcher mode off with how to ask, no keys", async () => {
    signedIn("user");
    render(<AccountPanel />);
    expect(await screen.findByTestId("account-email")).toHaveTextContent("anay@example.com");
    expect(screen.getByTestId("research-mode")).toHaveTextContent("Researcher mode is off");
    expect(screen.getByRole("link", { name: "issue on GitHub" })).toHaveAttribute("href", expect.stringContaining("/issues/new/choose"));
    expect(screen.queryByTestId("api-keys")).toBeNull();
    expect(calls).toEqual(["GET /api/account/session"]);
  });

  it("signs out, and the panel goes back to the login", async () => {
    signedIn("user");
    routes["POST /auth/signout"] = () => ({ body: { signedOut: true } });
    render(<AccountPanel />);
    const out = await screen.findByRole("button", { name: "Sign out" });
    await act(async () => {
      fireEvent.click(out);
    });
    expect(calls).toContain("POST /auth/signout");
    expect(screen.getByTestId("account-panel")).toHaveAttribute("data-state", "signed-out");
  });

  it("offers the data file as a download", async () => {
    signedIn("user");
    render(<AccountPanel />);
    const link = await screen.findByTestId("export-link");
    expect(link).toHaveAttribute("href", "/api/account/export");
    expect(link).toHaveAttribute("download");
  });

  it("deletes only after a confirmation, and says it is done", async () => {
    signedIn("user");
    routes["DELETE /api/account"] = () => ({ body: { deleted: true } });
    render(<AccountPanel />);
    fireEvent.click(await screen.findByRole("button", { name: "Delete my account" }));
    expect(calls).not.toContain("DELETE /api/account");
    fireEvent.click(screen.getByRole("button", { name: "Keep my account" }));
    expect(screen.queryByTestId("delete-confirm")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Delete my account" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Delete everything" }));
    });
    expect(calls).toContain("DELETE /api/account");
    expect(screen.getByTestId("account-note")).toHaveTextContent("Your account is deleted.");
    expect(screen.getByTestId("account-panel")).toHaveAttribute("data-state", "signed-out");
  });

  it("keeps the account when the delete fails", async () => {
    signedIn("user");
    routes["DELETE /api/account"] = () => ({ status: 502, body: { error: "delete-failed" } });
    render(<AccountPanel />);
    fireEvent.click(await screen.findByRole("button", { name: "Delete my account" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Delete everything" }));
    });
    expect(screen.getByRole("alert")).toHaveTextContent("could not be deleted");
    expect(screen.getByTestId("account-panel")).toHaveAttribute("data-state", "signed-in");
  });
});

describe("api keys in researcher mode", () => {
  it.each(["researcher", "developer"])("the %s role sees the keys, and a plain account does not", async (role) => {
    signedIn(role);
    routes["GET /api/account/keys"] = () => ({ body: { keys: [KEY, { ...KEY, id: "k2", name: "old", revoked_at: "2027-01-01T00:00:00Z", last_used_at: "2026-12-30T08:00:00Z" }] } });
    render(<AccountPanel />);
    expect(await screen.findByTestId("research-mode")).toHaveTextContent("Researcher mode is on");
    const list = await screen.findByTestId("key-list");
    expect(list).toHaveTextContent("my app");
    expect(list).toHaveTextContent(PREFIX);
    expect(list).toHaveTextContent("made 2027-01-02, never used");
    expect(list).toHaveTextContent("last used 2026-12-30, revoked 2027-01-01");
    expect(within(list).getAllByRole("button", { name: /Revoke/ })).toHaveLength(1);
  });

  it("makes a key, shows it once, and lists it", async () => {
    signedIn("researcher");
    let listed = [] as unknown[];
    routes["GET /api/account/keys"] = () => ({ body: { keys: listed } });
    routes["POST /api/account/keys"] = (init) => {
      expect(JSON.parse(String(init?.body))).toEqual({ name: "my app" });
      listed = [KEY];
      return { status: 201, body: { key: "ww_live_SECRETSECRET", record: KEY } };
    };
    render(<AccountPanel />);
    expect(await screen.findByTestId("no-keys")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("key name"), { target: { value: " my app " } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Make a key" }));
    });
    expect(screen.getByTestId("new-key")).toHaveTextContent("ww_live_SECRETSECRET");
    expect(screen.getByTestId("key-list")).toHaveTextContent("my app");
    // The key is gone once dismissed, and the list never held it.
    fireEvent.click(screen.getByRole("button", { name: "I have saved it" }));
    expect(screen.queryByTestId("new-key")).toBeNull();
    expect(screen.getByTestId("key-list")).not.toHaveTextContent("SECRETSECRET");
  });

  it("says when there are too many keys", async () => {
    signedIn("researcher");
    routes["GET /api/account/keys"] = () => ({ body: { keys: [] } });
    routes["POST /api/account/keys"] = () => ({ status: 409, body: { error: "too-many-keys", max: 5 } });
    render(<AccountPanel />);
    await screen.findByTestId("no-keys");
    fireEvent.change(screen.getByLabelText("key name"), { target: { value: "one more" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Make a key" }));
    });
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("You have 5 active keys"));
  });

  it("revokes a key and reloads the list", async () => {
    signedIn("researcher");
    let revoked = false;
    routes["GET /api/account/keys"] = () => ({ body: { keys: [{ ...KEY, revoked_at: revoked ? "2027-01-02T12:00:00Z" : null }] } });
    routes["DELETE /api/account/keys/k1"] = () => {
      revoked = true;
      return { body: { revoked: true } };
    };
    render(<AccountPanel />);
    const revokeButton = await screen.findByRole("button", { name: "Revoke the key my app" });
    await act(async () => {
      fireEvent.click(revokeButton);
    });
    expect(calls).toContain("DELETE /api/account/keys/k1");
    expect(screen.getByTestId("key-list")).toHaveTextContent("revoked 2027-01-02");
    expect(screen.queryByRole("button", { name: /Revoke/ })).toBeNull();
  });
});

describe("copy", () => {
  const DASHES = /[\u2013\u2014]/;
  const CURLY = /[\u2018\u2019\u201C\u201D\u2026]/;
  const BANNED = /\b(delve|robust|seamless|navigate|unlock|leverage|enhance|showcase|harness|elevate|crucial)\b/i;
  const PLANNING = /\b(phase|roadmap|soon|later release|not yet|coming|planned)\b/i;

  it.each([
    ["signed out", () => signedOut()],
    ["signed in", () => signedIn("user")],
    ["researcher", () => {
      signedIn("researcher");
      routes["GET /api/account/keys"] = () => ({ body: { keys: [KEY] } });
    }],
  ])("%s follows the writing rules", async (_name, setup) => {
    setup();
    const { container } = render(<AccountPanel />);
    await screen.findByTestId("account-panel");
    await settle();
    const text = textOutsideCode(container);
    expect(DASHES.test(container.textContent ?? "")).toBe(false);
    expect(CURLY.test(container.textContent ?? "")).toBe(false);
    expect(BANNED.test(text)).toBe(false);
    expect(PLANNING.test(text)).toBe(false);
    expect(leaks(text)).toEqual([]);
  });
});
