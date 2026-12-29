# Accounts (W2-17, P10-03)

Owner decision 2026-12-28: Supabase Auth, sign in with Google or with email, nothing else.

## How it is built

- The browser talks only to this site. Route handlers talk to Supabase, and the session is an httpOnly cookie.
- So no Supabase code or key is in the page, the city page budget does not move, and the content security policy needs no new host.
- Email is a sign-in link, not a password. Open the link in the same browser that asked for it.
- Signed out, nothing changes. Signed in, settings sync to `user_settings`; on arrival the account's copy wins.

## What is stored

An email address, the settings JSON and, for developers, API key hashes. Never a location.

## Routes

`GET /auth/google`, `POST /auth/email`, `GET /auth/callback`, `POST /auth/signout`, `GET /api/account/session`, `GET|PUT /api/account/settings`, `GET /api/account/export`, `DELETE /api/account`.

The login screens are W2-08; they call `web/src/lib/auth/client.ts`.
