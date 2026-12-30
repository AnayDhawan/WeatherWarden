-- Developer API keys (W2-26). Run after 0001. Only a SHA-256 hash of each key is stored.

create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  key_hash text not null unique,
  key_prefix text not null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);

alter table public.api_keys enable row level security;

revoke all on public.api_keys from anon, authenticated;
grant select on public.api_keys to authenticated;
grant update (revoked_at) on public.api_keys to authenticated;
grant all on public.api_keys to service_role;

create policy "own keys" on public.api_keys for select to authenticated
  using (auth.uid() = user_id);

-- Revoke only: the new row must still be revoked, so a key can never be brought back. Keys are created by the server.
create policy "revoke own keys" on public.api_keys for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id and revoked_at is not null);
