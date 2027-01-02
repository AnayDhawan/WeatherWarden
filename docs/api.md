# API

Base URL `https://weather-warden.vercel.app/api/v1`. The endpoints and every field are in the OpenAPI description at `/docs/api/openapi.json`. A Postman collection with one request for each endpoint is in [api/weatherwarden.postman_collection.json](api/weatherwarden.postman_collection.json).

## Rate limits

| Caller | Limit | Counted by |
|---|---|---|
| no key | 120 requests a minute | address (IPv6 by /64), stored only as a keyed hash |
| API key | 600 requests a minute | key id |

Past the limit the answer is 429 with `Retry-After`, `RateLimit-Policy`, `RateLimit-Limit`, `RateLimit-Remaining` and `RateLimit-Reset`. With no Upstash database configured there is no limit.

The 600 is a starting value, to be confirmed by the owner.

## API keys

```bash
curl -H "Authorization: Bearer $WW_API_KEY" https://weather-warden.vercel.app/api/v1/city/singapore
```

- A key looks like `ww_live_` and 43 characters. It is shown once, when it is made; the database holds only its SHA-256 hash.
- An unknown or revoked key, or one whose owner is no longer in researcher mode, answers 401 `{"error":"bad-api-key"}`.
- A working key is remembered for 60 seconds by each server instance. A revoke reaches other instances within that time.
- Sign-in mails (`POST /auth/email`): 3 a minute per IP address, 5 an hour per mailbox, 30 an hour in total. A 429 has `Retry-After`.
- Keyed answers are `Cache-Control: private, no-store`.
- Keep keys on a server. Never put one in a web page or an app you ship.

## Getting and managing keys

Signed in, in researcher mode: `GET /api/account/keys`, `POST /api/account/keys` with `{"name":"..."}` (at most 5 active keys), `DELETE /api/account/keys/<id>`.

The role is set by the owner of the Supabase project, in the SQL editor:

```sql
insert into public.entitlements (user_id, role)
select id, 'researcher' from auth.users where email = 'person@example.com'
on conflict (user_id) do update set role = 'researcher';
```
