-- Server-only test recovery challenges. No anonymous or authenticated access.
create table public.password_recovery_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  sent_at timestamptz not null,
  expires_at timestamptz not null,
  window_start timestamptz not null,
  sends integer not null default 1,
  attempts integer not null default 0,
  token_hash text,
  consumed boolean not null default false
);
alter table public.password_recovery_challenges enable row level security;
revoke all on public.password_recovery_challenges from anon, authenticated;
grant all on public.password_recovery_challenges to service_role;
