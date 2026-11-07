begin;
create table public.push_devices (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
  token text not null unique, platform text not null check(platform in ('android','ios')),
  enabled boolean not null default true, updated_at timestamptz not null default now()
);
create table public.push_outbox (
  id uuid primary key default gen_random_uuid(), device_id uuid not null references public.push_devices(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  event_key text not null, kind text not null check(kind in ('notice','teammates')), reference_id uuid not null,
  title text not null, body text not null,
  status text not null default 'queued' check(status in ('queued','sending','ticketed','provider_accepted','failed','discarded')),
  attempts integer not null default 0, available_at timestamptz not null default now(),
  ticket_id text, receipt_at timestamptz, last_error text, created_at timestamptz not null default now(),
  unique(device_id,event_key)
);
create index push_outbox_pending on public.push_outbox(status,available_at);
alter table public.push_devices enable row level security;
alter table public.push_outbox enable row level security;
revoke all on public.push_devices,public.push_outbox from public,anon,authenticated;
grant all on public.push_devices,public.push_outbox to service_role;

create function public.register_push_device(p_token text,p_platform text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from public.profiles where id=auth.uid()) then raise exception 'Please log in first.'; end if;
  if p_token is null or p_token !~ '^(ExponentPushToken|ExpoPushToken)\[[A-Za-z0-9_-]{10,200}\]$'
    or p_platform is null or p_platform not in ('android','ios') then raise exception 'Invalid notification device.'; end if;
  -- A shared phone's token belongs only to the most recently signed-in account.
  insert into public.push_devices(user_id,token,platform) values(auth.uid(),p_token,p_platform)
    on conflict(token) do update set user_id=auth.uid(),platform=excluded.platform,enabled=true,updated_at=now();
end $$;
create function public.unregister_push_device(p_token text) returns void
language plpgsql security definer set search_path='' as $$
begin
  update public.push_devices set enabled=false where user_id=auth.uid() and token=p_token;
end $$;
revoke all on function public.register_push_device(text,text),public.unregister_push_device(text) from public,anon;
grant execute on function public.register_push_device(text,text),public.unregister_push_device(text) to authenticated;

create function public.enqueue_notice_push() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.status<>'approved' or (new.expires_at is not null and new.expires_at<=now()) then return new; end if;
  if tg_op='UPDATE' and old.status='approved' then return new; end if;
  if new.scope='club' and not exists(select 1 from public.clubs where id=new.club_id and is_published) then return new; end if;
  insert into public.push_outbox(device_id,user_id,event_key,kind,reference_id,title,body,available_at)
  select d.id,d.user_id,'notice:'||new.id,'notice',new.id,
    case when new.scope='university' then 'New university notice' else 'New club notice' end,
    left(new.title,140),greatest(now(),new.publish_at)
  from public.push_devices d where d.enabled and d.updated_at>now()-interval '90 days'
    and d.user_id is distinct from new.created_by and (new.scope='university' or exists(
      select 1 from public.club_follows f where f.club_id=new.club_id and f.user_id=d.user_id))
  on conflict do nothing;
  return new;
end $$;
create trigger announcement_push after insert or update of status on public.announcements
  for each row execute function public.enqueue_notice_push();

create function public.enqueue_teammate_push() returns trigger language plpgsql security definer set search_path='' as $$
declare post public.teammate_posts; recipient uuid; label text;
begin
  if tg_op='UPDATE' and old.status=new.status then return new; end if;
  select * into post from public.teammate_posts where id=new.post_id and not is_hidden;
  if not found then return new; end if;
  if new.status in ('pending','withdrawn') then recipient:=post.owner_id;
    label:=case when new.status='pending' then 'New team interest request' else 'Team request withdrawn' end;
  else recipient:=new.requester_id;
    label:=case new.status when 'accepted' then 'Your team request was accepted' when 'declined' then 'Your team request was declined' else 'Team post closed' end;
  end if;
  insert into public.push_outbox(device_id,user_id,event_key,kind,reference_id,title,body)
  select d.id,d.user_id,'team:'||new.id||':'||new.status||':'||new.updated_at,'teammates',new.post_id,
    label,'Open Campus Connect to view the update.' from public.push_devices d
  where d.enabled and d.user_id=recipient and d.updated_at>now()-interval '90 days' on conflict do nothing;
  return new;
end $$;
create trigger teammate_push after insert or update of status on public.teammate_requests
  for each row execute function public.enqueue_teammate_push();

-- Fast dispatch after commit through pg_net. Without hosted extensions it is a no-op.
-- A cron backup retries queued jobs and checks Expo receipts if a webhook is missed.
create function public.wake_push_worker() returns trigger language plpgsql security definer set search_path='' as $$
declare endpoint text; secret text;
begin
  if to_regnamespace('net') is null or to_regnamespace('vault') is null then return null; end if;
  execute 'select decrypted_secret from vault.decrypted_secrets where name=''push_worker_url'' limit 1' into endpoint;
  execute 'select decrypted_secret from vault.decrypted_secrets where name=''push_worker_key'' limit 1' into secret;
  if endpoint is not null and secret is not null then
    execute 'select net.http_post(url:=$1,headers:=$2,body:=''{}''::jsonb,timeout_milliseconds:=5000)'
      using endpoint,jsonb_build_object('Content-Type','application/json','x-push-key',secret);
  end if;
  return null;
exception when others then return null; -- A network outage must never break posting.
end $$;
create trigger push_outbox_wakeup after insert on public.push_outbox for each statement execute function public.wake_push_worker();

create function public.claim_push_jobs() returns setof jsonb language plpgsql security definer set search_path='' as $$
begin
  delete from public.push_outbox where created_at<now()-interval '7 days' and status not in ('queued','sending');
  update public.push_outbox q set status='discarded' where status in ('queued','sending') and (
    available_at<now()-interval '1 day' or attempts>=5 or not exists(
      select 1 from public.push_devices d where d.id=q.device_id and d.user_id=q.user_id and d.enabled and d.updated_at>now()-interval '90 days'));
  -- Re-check visibility and following at delivery time, including account switching.
  return query with picked as (
    select q.id from public.push_outbox q join public.push_devices d on d.id=q.device_id and d.user_id=q.user_id and d.enabled
    where q.status in ('queued','sending') and q.available_at<=now() and q.attempts<5 and (
      (q.kind='notice' and exists(select 1 from public.announcements n where n.id=q.reference_id and n.status='approved'
        and n.publish_at<=now() and (n.expires_at is null or n.expires_at>now()) and (n.scope='university' or exists(
          select 1 from public.clubs c join public.club_follows f on f.club_id=c.id where c.id=n.club_id and c.is_published and f.user_id=q.user_id))))
      or (q.kind='teammates' and exists(select 1 from public.teammate_posts p where p.id=q.reference_id and not p.is_hidden and (
        p.owner_id=q.user_id or exists(select 1 from public.teammate_requests r where r.post_id=p.id and r.requester_id=q.user_id)))))
    order by q.created_at limit 100 for update of q skip locked
  ), claimed as (
    update public.push_outbox q set status='sending',attempts=q.attempts+1,available_at=now()+interval '2 minutes'
      where q.id in(select id from picked) returning q.*
  ) select to_jsonb(c)||jsonb_build_object('token',d.token) from claimed c join public.push_devices d on d.id=c.device_id;
end $$;
revoke all on function public.enqueue_notice_push(),public.enqueue_teammate_push(),public.wake_push_worker(),public.claim_push_jobs() from public,anon,authenticated;
grant execute on function public.claim_push_jobs() to service_role;
commit;
