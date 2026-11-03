-- 0008: daily limit for Ask Me AI answers. Only the count is stored, never the question.
create table public.ai_usage (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  count int not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;

-- Counts one AI answer for the caller (India date). False once today's limit is used up.
create function public.ai_take_quota() returns boolean
language plpgsql security definer set search_path = '' as $$
declare v int;
begin
  if auth.uid() is null then return false; end if;
  -- ponytail: fixed 40 a day per student; raise it here if real use needs more.
  insert into public.ai_usage (user_id, day, count)
  values (auth.uid(), (now() at time zone 'Asia/Kolkata')::date, 1)
  on conflict (user_id, day) do update set count = public.ai_usage.count + 1
  returning count into v;
  return v <= 40;
end;
$$;
revoke all on function public.ai_take_quota() from public, anon;
grant execute on function public.ai_take_quota() to authenticated;
