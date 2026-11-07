begin;
-- Retire the old personal-SIM gateway, keeping existing accounts intact.
drop function if exists public.reserve_textbee_challenge(text,text,uuid,text);
drop table if exists public.sms_gateway_budget;
drop trigger if exists clear_sms_transport on public.sms_challenges;
drop function if exists public.clear_sms_transport();
alter table public.sms_challenges drop column if exists otp_hash;
alter table public.sms_challenges add column if not exists sms_provider text not null default 'twilio';
alter table public.sms_challenges drop constraint if exists sms_challenges_sms_provider_check;
update public.sms_challenges set consumed=true,sms_provider='twilio',token_hash=null
  where sms_provider not in ('twilio','demo');
alter table public.sms_challenges add constraint sms_challenges_sms_provider_check check(sms_provider in ('twilio','demo'));

create function public.clear_sms_transport() returns trigger language plpgsql set search_path='' as $$
begin
  if new.id<>old.id then new.sms_provider:='twilio'; end if;
  return new;
end $$;
revoke all on function public.clear_sms_transport() from public,anon,authenticated;
create trigger clear_sms_transport before update of id on public.sms_challenges
  for each row execute function public.clear_sms_transport();

-- Demo signup is separate from paid SMS budgets and never enables password recovery.
create function public.reserve_demo_signup_challenge(p_phone text) returns uuid
language plpgsql security definer set search_path='' as $$
declare previous public.sms_challenges; result uuid;
begin
  if p_phone is null or p_phone !~ '^\+91[6-9][0-9]{9}$' then raise exception 'Enter a valid Indian mobile number.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_phone,0));
  select * into previous from public.sms_challenges where phone=p_phone and purpose='signup' for update;
  if previous.sms_provider='demo' and previous.sent_at>now()-interval '30 seconds' then
    raise exception 'Wait 30 seconds before requesting another code.';
  end if;
  insert into public.sms_challenges(phone,purpose,provider_sid,sms_provider)
    values(p_phone,'signup','demo','demo')
    on conflict(phone,purpose) do update set id=gen_random_uuid(),provider_sid='demo',
      sent_at=now(),expires_at=now()+interval '5 minutes',attempts=0,token_hash=null,consumed=false
    returning id into result;
  -- The rotation trigger intentionally clears transport state; select this mode explicitly.
  update public.sms_challenges set sms_provider='demo' where id=result;
  delete from public.sms_challenges where expires_at<now()-interval '1 day';
  return result;
end $$;
revoke all on function public.reserve_demo_signup_challenge(text) from public,anon,authenticated;
grant execute on function public.reserve_demo_signup_challenge(text) to service_role;

create or replace function public.require_student_sms_proof() returns trigger
language plpgsql security definer set search_path='' as $$
declare m jsonb:=coalesce(new.raw_user_meta_data,'{}'::jsonb); transport text;
begin
  if new.email not like '%@students.campusconnect.invalid' then return new; end if;
  if coalesce(m->>'_sms_challenge_id','') !~ '^[0-9a-fA-F-]{36}$' or length(coalesce(m->>'_sms_token',''))<>72 then
    raise exception 'Complete the code step before creating an account.';
  end if;
  update public.sms_challenges set consumed=true
    where id=(m->>'_sms_challenge_id')::uuid and purpose='signup' and not consumed
      and expires_at>now() and provider_sid is not null and phone='+91'||(m->>'phone')
      and token_hash=encode(sha256(convert_to(m->>'_sms_token','UTF8')),'hex')
    returning sms_provider into transport;
  if transport is null then raise exception 'This verification expired or was already used. Request a new code.'; end if;
  new.raw_user_meta_data := (m-'_sms_challenge_id'-'_sms_token') ||
    jsonb_build_object('phone_verified',transport='twilio','demo_signup',transport='demo');
  return new;
end $$;
revoke all on function public.require_student_sms_proof() from public,anon,authenticated;
notify pgrst,'reload schema';
commit;
