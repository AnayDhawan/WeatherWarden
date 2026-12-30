-- Accounts (W2-17). Run once in the Supabase SQL editor.

create table public.user_settings (
  user_id uuid primary key references auth.users on delete cascade,
  settings jsonb not null,
  schema_version int not null,
  updated_at timestamptz not null default now()
);

create table public.entitlements (
  user_id uuid primary key references auth.users on delete cascade,
  role text not null default 'user' check (role in ('user', 'researcher', 'developer'))
);

alter table public.user_settings enable row level security;
alter table public.entitlements enable row level security;

revoke all on public.user_settings, public.entitlements from anon, authenticated;
grant select, insert, update, delete on public.user_settings to authenticated;
grant select on public.entitlements to authenticated;
grant all on public.user_settings, public.entitlements to service_role;

create policy "own settings" on public.user_settings for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Read only: a user can never give themselves a role. Only the service role writes here.
create policy "own entitlement" on public.entitlements for select to authenticated
  using (auth.uid() = user_id);
