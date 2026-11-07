-- Server-only Twilio challenges. A client-side OTP check cannot bypass signup.
begin;
create table public.sms_budgets (
  phone text primary key check (phone ~ '^\+91[6-9][0-9]{9}$'),
  sent_at timestamptz not null,
  hour_start timestamptz not null,
  hour_sends integer not null,
  day_start timestamptz not null,
  day_sends integer not null
);
create table public.sms_challenges (
  id uuid primary key default gen_random_uuid(),
  phone text not null check (phone ~ '^\+91[6-9][0-9]{9}$'),
  purpose text not null check (purpose in ('signup','recovery')),
  user_id uuid references auth.users(id) on delete cascade,
  reg_no text,
  provider_sid text,
  sent_at timestamptz not null default now(),
  expires_at timestamptz not null default now()+interval '5 minutes',
  attempts integer not null default 0,
  token_hash text,
  consumed boolean not null default false,
  unique(phone,purpose)
);
alter table public.sms_budgets enable row level security;
alter table public.sms_challenges enable row level security;
revoke all on public.sms_budgets, public.sms_challenges from public, anon, authenticated;
grant all on public.sms_budgets, public.sms_challenges to service_role;

create function public.reserve_sms_challenge(p_phone text, p_purpose text, p_user uuid default null, p_reg text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare b public.sms_budgets; result uuid;
begin
  if p_phone !~ '^\+91[6-9][0-9]{9}$' or p_purpose not in ('signup','recovery') then raise exception 'Invalid SMS request.'; end if;
  -- The budget lock serializes requests across both signup and recovery.
  insert into public.sms_budgets values (p_phone,now()-interval '1 hour',now(),0,now(),0) on conflict do nothing;
  select * into b from public.sms_budgets where phone=p_phone for update;
  if b.sent_at > now()-interval '30 seconds' then raise exception 'Wait 30 seconds before requesting another code.'; end if;
  if b.hour_start > now()-interval '1 hour' and b.hour_sends >= 3 then raise exception 'Too many codes. Try again in an hour.'; end if;
  if b.day_start > now()-interval '24 hours' and b.day_sends >= 5 then raise exception 'Daily SMS test limit reached. Try again tomorrow.'; end if;
  update public.sms_budgets set sent_at=now(),
    hour_sends=case when b.hour_start <= now()-interval '1 hour' then 1 else b.hour_sends+1 end,
    hour_start=case when b.hour_start <= now()-interval '1 hour' then now() else b.hour_start end,
    day_sends=case when b.day_start <= now()-interval '24 hours' then 1 else b.day_sends+1 end,
    day_start=case when b.day_start <= now()-interval '24 hours' then now() else b.day_start end
    where phone=p_phone;
  insert into public.sms_challenges(phone,purpose,user_id,reg_no)
    values(p_phone,p_purpose,p_user,p_reg)
    on conflict(phone,purpose) do update set id=gen_random_uuid(), user_id=p_user, reg_no=p_reg,
      provider_sid=null, sent_at=now(), expires_at=now()+interval '5 minutes', attempts=0, token_hash=null, consumed=false
    returning id into result;
  delete from public.sms_challenges where expires_at < now()-interval '1 day';
  delete from public.sms_budgets where sent_at < now()-interval '2 days';
  return result;
end $$;
revoke all on function public.reserve_sms_challenge(text,text,uuid,text) from public, anon, authenticated;
grant execute on function public.reserve_sms_challenge(text,text,uuid,text) to service_role;

create function public.require_student_sms_proof() returns trigger
language plpgsql security definer set search_path='' as $$
declare m jsonb:=coalesce(new.raw_user_meta_data,'{}'::jsonb); proof uuid;
begin
  -- Club provisioning and the team account keep their existing path.
  if new.email not like '%@students.campusconnect.invalid' then return new; end if;
  if coalesce(m->>'_sms_challenge_id','') !~ '^[0-9a-fA-F-]{36}$' or length(coalesce(m->>'_sms_token','')) <> 72 then
    raise exception 'Verify your mobile number before creating an account.';
  end if;
  update public.sms_challenges set consumed=true
    where id=(m->>'_sms_challenge_id')::uuid and purpose='signup' and not consumed
      and expires_at>now() and provider_sid is not null
      and phone='+91'||(m->>'phone')
      and token_hash=encode(sha256(convert_to(m->>'_sms_token','UTF8')),'hex')
    returning id into proof;
  if proof is null then raise exception 'This verification expired or was already used. Request a new code.'; end if;
  -- Auth creation and consumption are one transaction. Do not retain the bearer proof.
  new.raw_user_meta_data := (m-'_sms_challenge_id'-'_sms_token') || jsonb_build_object('phone_verified',true);
  return new;
end $$;
revoke all on function public.require_student_sms_proof() from public, anon, authenticated;
create trigger require_student_sms_proof before insert on auth.users
  for each row execute function public.require_student_sms_proof();
commit;
