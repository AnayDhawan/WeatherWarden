"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { accountStatus, deleteAccount, requestEmailLink, signOut, type AccountStatus, type LinkResult } from "@/lib/auth/client";
import { REPO_URL } from "@/lib/ww/site";
import Button from "../kit/Button";
import Field from "../kit/Field";
import PixelPanel from "../kit/PixelPanel";
import ApiKeys from "./ApiKeys";

// The callback sends the visitor back here with ?signin=failed when the link or the Google trip did not work.
const noSubscription = () => () => {};
const loginFailed = () => window.location.search.includes("signin=failed");
const never = () => false;

const wait = (s: number) => (s <= 90 ? `${Math.max(1, Math.ceil(s))} seconds` : `${Math.ceil(s / 60)} minutes`);

function linkMessage(r: Exclude<LinkResult, { ok: true }>): string {
  if (r.error === "bad-email") return "That does not look like an email address.";
  if (r.error === "rate-limited") return r.retryAfterSeconds ? `Too many requests. Try again in ${wait(r.retryAfterSeconds)}.` : "Too many requests. Try again in a little while.";
  return "The login link could not be sent. Try again, or sign in with Google.";
}

function SignedOut() {
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<LinkResult | null>(null);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setResult(await requestEmailLink(email.trim()));
    setSending(false);
  };

  return (
    <>
      <p>
        You do not need an account to use WeatherWarden. An account keeps these settings on every device you sign in on, and can be switched to researcher mode, which gives
        API keys. What an account holds is on the <Link href="/privacy">privacy page</Link>.
      </p>
      {/* A plain link, not a Next link: it is a server route that sends the visitor to Google, so a prefetch or a client navigation must not take it. */}
      <p>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className="ww-btn ww-btn--primary" href="/auth/google" data-testid="google-login">
          Sign in with Google
        </a>
      </p>
      <form onSubmit={send} className="ww-account__form" data-testid="email-login">
        <Field label="or get a login link by email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Button type="submit" variant="ghost" disabled={sending || !email.trim()}>
          Email me a login link
        </Button>
      </form>
      {result ? (
        result.ok ? (
          <p role="status" data-testid="link-sent">
            Check your inbox for the login link. It can be used once.
          </p>
        ) : (
          <p role="alert" data-testid="link-error">
            {linkMessage(result)}
          </p>
        )
      ) : null}
    </>
  );
}

const RESEARCH_ROLES = ["researcher", "developer"];

function SignedIn({ email, role, onGone }: { email: string; role: string; onGone: (note?: string) => void }) {
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  const research = RESEARCH_ROLES.includes(role);

  const leave = async () => {
    await signOut();
    onGone();
  };
  const remove = async () => {
    if (await deleteAccount()) onGone("Your account is deleted.");
    else setFailed(true);
  };

  return (
    <>
      <p>
        Signed in as <strong data-testid="account-email">{email}</strong>.
      </p>
      {research ? (
        <p data-testid="research-mode">Researcher mode is on for this account.</p>
      ) : (
        <p data-testid="research-mode">
          Researcher mode is off for this account. It gives API keys. The WeatherWarden team turns it on by hand: ask for it in an{" "}
          <a href={`${REPO_URL}/issues/new/choose`}>issue on GitHub</a>.
        </p>
      )}
      <div className="ww-setactions">
        <Button variant="ghost" onClick={leave}>
          Sign out
        </Button>
        <a className="ww-btn ww-btn--ghost" href="/api/account/export" download data-testid="export-link">
          Download my data
        </a>
        {confirming ? null : (
          <Button variant="ghost" onClick={() => setConfirming(true)}>
            Delete my account
          </Button>
        )}
      </div>
      {confirming ? (
        <div className="ww-account__confirm" role="alertdialog" aria-label="Delete your account" data-testid="delete-confirm">
          <p>This removes your account, your saved settings and your API keys. It cannot be undone.</p>
          <div className="ww-setactions">
            <Button variant="ghost" onClick={remove}>
              Delete everything
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              Keep my account
            </Button>
          </div>
          {failed ? <p role="alert">The account could not be deleted. Try again.</p> : null}
        </div>
      ) : null}
      {research ? <ApiKeys /> : null}
    </>
  );
}

/**
 * Login and account, at the bottom of the settings page. Normal visitors never need it: signed out the site works the same, and where the site has no
 * accounts switched on the panel is not drawn at all. Google is a link to the server route, the email login is a form that posts to it.
 */
export default function AccountPanel() {
  const [status, setStatus] = useState<AccountStatus | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const failed = useSyncExternalStore(noSubscription, loginFailed, never);

  useEffect(() => {
    let live = true;
    void accountStatus().then((s) => live && setStatus(s));
    return () => {
      live = false;
    };
  }, []);

  if (!status || status.state === "unavailable") return null;
  return (
    <PixelPanel as="section" title="account">
      <div className="ww-account" data-testid="account-panel" data-state={status.state}>
        {note ? (
          <p role="status" data-testid="account-note">
            {note}
          </p>
        ) : null}
        {failed && status.state === "signed-out" ? (
          <p role="alert" data-testid="login-failed">
            That login did not work. The link may have expired or been used already. Try again.
          </p>
        ) : null}
        {status.state === "signed-out" ? (
          <SignedOut />
        ) : (
          <SignedIn
            email={status.session.email}
            role={status.session.role}
            onGone={(n) => {
              setNote(n ?? null);
              setStatus({ state: "signed-out" });
            }}
          />
        )}
      </div>
    </PixelPanel>
  );
}
