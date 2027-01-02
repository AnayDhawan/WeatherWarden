"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createKey, listKeys, revokeKey, type KeyRecord } from "@/lib/auth/client";
import Button from "../kit/Button";
import Field from "../kit/Field";

const day = (iso: string) => iso.slice(0, 10);

const CREATE_ERRORS = {
  "bad-name": "Give the key a name, and keep it short.",
  failed: "The key could not be made. Try again.",
} as const;

/** API keys for an account in researcher mode: list, make one (shown once), revoke. The server decides who may; this only shows what it allows. */
export default function ApiKeys() {
  const [keys, setKeys] = useState<KeyRecord[] | null | undefined>(undefined);
  const [name, setName] = useState("");
  const [fresh, setFresh] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    void listKeys().then((k) => live && setKeys(k));
    return () => {
      live = false;
    };
  }, []);

  const make = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage(null);
    setFresh(null);
    setCopied(false);
    const made = await createKey(name.trim());
    if (made.ok) {
      setFresh(made.key);
      setName("");
      setKeys(await listKeys());
    } else if (made.error === "too-many-keys") {
      setMessage(made.max ? `You have ${made.max} active keys, the most there can be. Revoke one first.` : "You have the most active keys there can be. Revoke one first.");
    } else {
      setMessage(CREATE_ERRORS[made.error]);
    }
    setBusy(false);
  };

  const revoke = async (id: string) => {
    setMessage((await revokeKey(id)) ? null : "The key could not be revoked. Try again.");
    setKeys(await listKeys());
  };

  const copy = async () => {
    if (!fresh) return;
    try {
      await navigator.clipboard.writeText(fresh);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="ww-keys" data-testid="api-keys">
      <h3>API keys</h3>
      <p>
        A key goes in the <code>X-API-Key</code> header and gives higher limits than reading without one. A key is shown once, when you make it, so copy it then.
      </p>
      {fresh ? (
        <div className="ww-keys__fresh" role="status" data-testid="new-key">
          <p>Copy this key now. It will not be shown again.</p>
          <p>
            <code>{fresh}</code>
          </p>
          <div className="ww-setactions">
            <Button variant="ghost" onClick={copy}>
              {copied ? "Copied" : "Copy key"}
            </Button>
            <Button variant="ghost" onClick={() => setFresh(null)}>
              I have saved it
            </Button>
          </div>
        </div>
      ) : null}
      {keys === undefined ? null : keys === null ? (
        <p role="alert">The list of keys could not be loaded. Reload the page to try again.</p>
      ) : keys.length === 0 ? (
        <p data-testid="no-keys">No keys yet.</p>
      ) : (
        <ul className="ww-keys__list" data-testid="key-list">
          {keys.map((k) => (
            <li key={k.id} data-revoked={k.revoked_at ? "1" : undefined}>
              <span className="ww-keys__name">{k.name}</span>
              <code>{k.key_prefix}</code>
              <span className="ww-keys__meta">
                made {day(k.created_at)}, {k.last_used_at ? `last used ${day(k.last_used_at)}` : "never used"}
                {k.revoked_at ? `, revoked ${day(k.revoked_at)}` : ""}
              </span>
              {k.revoked_at ? null : (
                <Button variant="ghost" aria-label={`Revoke the key ${k.name}`} onClick={() => revoke(k.id)}>
                  Revoke
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={make} className="ww-keys__form">
        <Field label="key name" hint="For you to tell keys apart, for example the app that uses it." value={name} maxLength={60} onChange={(e) => setName(e.target.value)} required />
        <Button type="submit" disabled={busy || !name.trim()}>
          Make a key
        </Button>
      </form>
      {message ? <p role="alert">{message}</p> : null}
    </div>
  );
}
