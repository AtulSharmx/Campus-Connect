-- Student teammate discovery. Contacts are isolated from public post/request projections.
begin;
create table public.teammate_posts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('find_team','find_members')),
  title text not null check (length(btrim(title)) between 3 and 100),
  details text not null check (length(btrim(details)) between 10 and 1000),
  setting text not null check (setting in ('campus','external','online')),
  location text not null check (length(btrim(location)) between 2 and 120),
  skills text not null check (length(btrim(skills)) between 2 and 120),
  slots smallint not null check (slots between 1 and 10),
  event_date date,
  state text not null default 'open' check (state in ('open','complete')),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now()+interval '7 days'
);
create index teammate_posts_owner on public.teammate_posts(owner_id);
create index teammate_posts_open on public.teammate_posts(created_at desc) where not is_hidden and state='open';
create table public.teammate_requests (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.teammate_posts(id) on delete cascade,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  message text not null check (length(btrim(message)) between 5 and 300),
  status text not null default 'pending' check (status in ('pending','accepted','declined','withdrawn','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(post_id,requester_id)
);
create index teammate_requests_user on public.teammate_requests(requester_id);
create table public.teammate_contacts (
  request_id uuid primary key references public.teammate_requests(id) on delete cascade,
  requester_contact text not null check (length(btrim(requester_contact)) between 3 and 100),
  owner_contact text check (length(btrim(owner_contact)) between 3 and 100)
);
create table public.teammate_reports (
  post_id uuid not null references public.teammate_posts(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (length(btrim(reason)) between 5 and 300),
  created_at timestamptz not null default now(),
  primary key(post_id,reporter_id)
);
grant all on public.teammate_posts,public.teammate_requests,public.teammate_contacts,public.teammate_reports to service_role;
alter table public.teammate_posts enable row level security;
alter table public.teammate_requests enable row level security;
alter table public.teammate_contacts enable row level security;
alter table public.teammate_reports enable row level security;
revoke all on public.teammate_posts,public.teammate_requests,public.teammate_contacts,public.teammate_reports from anon,authenticated;

-- Every public-facing text field is validated here, never copied from signup contacts.
create function public.teammate_check_text(p_text text) returns void
language plpgsql security definer set search_path='' as $$
declare reg text;
begin
  select reg_no into reg from public.profiles where id=auth.uid();
  if reg is null then raise exception 'Please log in to continue.'; end if;
  if p_text ~ '[^[:space:]@]+@[^[:space:]@]+\.[[:alpha:]]{2,}'
    or p_text ~ '[0-9][0-9 ()+.-]{7,}[0-9]'
    or position(lower(reg) in lower(p_text)) > 0 then
    raise exception 'Keep contact details and registration numbers out of posts and messages. Use the private contact field.';
  end if;
end $$;

create function public.save_teammate_post(p_id uuid,p_kind text,p_title text,p_details text,p_setting text,
  p_location text,p_skills text,p_slots integer,p_date date default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare v public.teammate_posts; result uuid; accepted integer;
begin
  perform 1 from public.profiles where id=auth.uid() for update;
  if not found then raise exception 'Please log in to continue.'; end if;
  perform public.teammate_check_text(concat_ws(' ',p_title,p_details,p_location,p_skills));
  if p_kind is null or p_kind not in ('find_team','find_members') or p_setting is null or p_setting not in ('campus','external','online')
    or p_slots is null or p_slots not between 1 and 10 or coalesce(length(btrim(p_title)),0) not between 3 and 100
    or coalesce(length(btrim(p_details)),0) not between 10 and 1000 or coalesce(length(btrim(p_location)),0) not between 2 and 120
    or coalesce(length(btrim(p_skills)),0) not between 2 and 120 then raise exception 'Please complete the event, location, skills and people needed fields.'; end if;
  if p_date < (now() at time zone 'Asia/Kolkata')::date then raise exception 'Choose today or a future event date.'; end if;
  if p_id is null then
    if (select count(*) from public.teammate_posts where owner_id=auth.uid() and state='open' and expires_at>now()) >= 2 then
      raise exception 'You can have two active posts. Complete or delete one first.';
    end if;
    insert into public.teammate_posts(owner_id,kind,title,details,setting,location,skills,slots,event_date,expires_at)
    values(auth.uid(),p_kind,btrim(p_title),btrim(p_details),p_setting,btrim(p_location),btrim(p_skills),p_slots,p_date,
      least(now()+interval '7 days',coalesce((p_date+1)::timestamp at time zone 'Asia/Kolkata',now()+interval '7 days')))
    returning id into result;
  else
    select * into v from public.teammate_posts where id=p_id for update;
    if not found or v.owner_id<>auth.uid() then raise exception 'You can only edit your own post.'; end if;
    select count(*) into accepted from public.teammate_requests where post_id=p_id and status='accepted';
    if p_slots<accepted then raise exception 'People needed cannot be less than the accepted members.'; end if;
    update public.teammate_posts set kind=p_kind,title=btrim(p_title),details=btrim(p_details),setting=p_setting,
      location=btrim(p_location),skills=btrim(p_skills),slots=p_slots,event_date=p_date,
      expires_at=least(v.expires_at,coalesce((p_date+1)::timestamp at time zone 'Asia/Kolkata',v.expires_at)) where id=p_id;
    result:=p_id;
  end if;
  return result;
end $$;

-- A single projection is reused by list/detail. It never contains account IDs or contacts.
create function public.teammate_post_json(p_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('id',p.id,'kind',p.kind,'title',p.title,'details',p.details,'setting',p.setting,
    'location',p.location,'skills',p.skills,'slots',p.slots,'event_date',p.event_date,'state',p.state,
    'is_hidden',p.is_hidden,'created_at',p.created_at,'expires_at',p.expires_at,'is_mine',p.owner_id=auth.uid(),
    'author_name',split_part(u.full_name,' ',1),'course',u.course,'year',u.year,
    'accepted',(select count(*) from public.teammate_requests r where r.post_id=p.id and r.status='accepted'),
    'my_request',(select r.status from public.teammate_requests r where r.post_id=p.id and r.requester_id=auth.uid()))
  from public.teammate_posts p join public.profiles u on u.id=p.owner_id
  where auth.uid() is not null and p.id=p_id and (not p.is_hidden or p.owner_id=auth.uid() or public.is_admin());
$$;
create function public.list_teammate_posts(p_mine boolean default false) returns setof jsonb
language sql stable security definer set search_path='' as $$
  select public.teammate_post_json(p.id) from public.teammate_posts p where auth.uid() is not null
    and (case when p_mine then p.owner_id=auth.uid() else not p.is_hidden and p.state='open' and p.expires_at>now()
      and (select count(*) from public.teammate_requests r where r.post_id=p.id and r.status='accepted')<p.slots end)
  order by p.created_at desc limit 200;
$$;
create function public.get_teammate_post(p_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$ select public.teammate_post_json(p_id) $$;

create function public.request_teammate(p_post uuid,p_message text,p_contact text,p_consent boolean) returns uuid
language plpgsql security definer set search_path='' as $$
declare v public.teammate_posts; result uuid;
begin
  perform 1 from public.profiles where id=auth.uid() for update;
  if not found then raise exception 'Please log in to continue.'; end if;
  select * into v from public.teammate_posts where id=p_post for update;
  if not found or v.is_hidden or v.state<>'open' or v.expires_at<=now() then raise exception 'This post is closed or unavailable.'; end if;
  if v.owner_id=auth.uid() then raise exception 'You cannot request your own post.'; end if;
  if p_consent is distinct from true or coalesce(length(btrim(p_contact)),0) not between 3 and 100 then
    raise exception 'Choose a private contact and agree to share it only if accepted.';
  end if;
  if coalesce(length(btrim(p_message)),0) not between 5 and 300 then raise exception 'Write a short interest message between 5 and 300 characters.'; end if;
  perform public.teammate_check_text(p_message);
  if exists(select 1 from public.teammate_requests where post_id=p_post and requester_id=auth.uid()) then raise exception 'You have already sent a request for this post.'; end if;
  if (select count(*) from public.teammate_requests r join public.teammate_posts p on p.id=r.post_id
    where r.requester_id=auth.uid() and r.status='pending' and p.state='open' and p.expires_at>now())>=10 then
    raise exception 'You have ten pending requests. Withdraw one before sending another.';
  end if;
  if (select count(*) from public.teammate_requests where post_id=p_post and status='accepted')>=v.slots then raise exception 'This team is full.'; end if;
  insert into public.teammate_requests(post_id,requester_id,message) values(p_post,auth.uid(),btrim(p_message)) returning id into result;
  insert into public.teammate_contacts(request_id,requester_contact) values(result,btrim(p_contact));
  return result;
end $$;

create function public.respond_teammate(p_request uuid,p_accept boolean,p_contact text default null,p_consent boolean default false) returns void
language plpgsql security definer set search_path='' as $$
declare v public.teammate_posts; r public.teammate_requests; post uuid;
begin
  select post_id into post from public.teammate_requests where id=p_request;
  select * into v from public.teammate_posts where id=post for update;
  if not found or v.owner_id is distinct from auth.uid() then raise exception 'Only the post owner can respond.'; end if;
  select * into r from public.teammate_requests where id=p_request for update;
  if r.status<>'pending' then raise exception 'This request has already been handled.'; end if;
  if v.is_hidden or v.state<>'open' or v.expires_at<=now() then raise exception 'This post is closed or unavailable.'; end if;
  if p_accept is null then raise exception 'Choose accept or decline.'; end if;
  if p_accept then
    if p_consent is distinct from true or coalesce(length(btrim(p_contact)),0) not between 3 and 100 then
      raise exception 'Choose your contact and agree to share it with this student.';
    end if;
    if (select count(*) from public.teammate_requests where post_id=post and status='accepted')>=v.slots then raise exception 'This team is full.'; end if;
    update public.teammate_contacts set owner_contact=btrim(p_contact) where request_id=p_request;
  else delete from public.teammate_contacts where request_id=p_request;
  end if;
  update public.teammate_requests set status=case when p_accept then 'accepted' else 'declined' end,updated_at=now() where id=p_request;
  if p_accept and (select count(*) from public.teammate_requests where post_id=post and status='accepted')>=v.slots then
    update public.teammate_posts set state='complete' where id=post;
    update public.teammate_requests set status='closed',updated_at=now() where post_id=post and status='pending';
    delete from public.teammate_contacts c using public.teammate_requests q where c.request_id=q.id and q.post_id=post and q.status='closed';
  end if;
end $$;

create function public.withdraw_teammate(p_request uuid) returns void
language plpgsql security definer set search_path='' as $$
declare v uuid;
begin
  select post_id into v from public.teammate_requests where id=p_request;
  perform 1 from public.teammate_posts where id=v for update;
  update public.teammate_requests set status='withdrawn',updated_at=now()
    where id=p_request and requester_id=auth.uid() and status in ('pending','accepted');
  if not found then raise exception 'You can only withdraw your own active request.'; end if;
  delete from public.teammate_contacts where request_id=p_request;
end $$;

create function public.manage_teammate_post(p_post uuid,p_action text) returns void
language plpgsql security definer set search_path='' as $$
declare v public.teammate_posts;
begin
  perform 1 from public.profiles where id=auth.uid() for update;
  select * into v from public.teammate_posts where id=p_post for update;
  if not found or v.owner_id is distinct from auth.uid() then raise exception 'You can only manage your own post.'; end if;
  if p_action='delete' then delete from public.teammate_posts where id=p_post; return;
  elsif p_action='close' then
    update public.teammate_posts set state='complete' where id=p_post;
    update public.teammate_requests set status='closed',updated_at=now() where post_id=p_post and status='pending';
    delete from public.teammate_contacts c using public.teammate_requests r where c.request_id=r.id and r.post_id=p_post and r.status='closed';
  elsif p_action='reopen' then
    if v.is_hidden or v.expires_at<=now() then raise exception 'An expired or hidden post cannot be reopened.'; end if;
    if (select count(*) from public.teammate_posts where owner_id=auth.uid() and id<>p_post and state='open' and expires_at>now())>=2 then raise exception 'You can have two active posts. Complete or delete one first.'; end if;
    if (select count(*) from public.teammate_requests where post_id=p_post and status='accepted')>=v.slots then raise exception 'This team is full. Increase people needed first.'; end if;
    update public.teammate_posts set state='open' where id=p_post;
  else raise exception 'Choose complete, reopen or delete.';
  end if;
end $$;

create function public.my_teammate_requests(p_post uuid default null) returns setof jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('id',r.id,'post_id',r.post_id,'post_title',p.title,'message',r.message,'status',case when r.status='pending' and (p.state<>'open' or p.expires_at<=now()) then 'closed' else r.status end,
    'created_at',r.created_at,'updated_at',r.updated_at,'incoming',p.owner_id=auth.uid(),
    'requester_name',split_part(u.full_name,' ',1),'course',u.course,'year',u.year,
    'owner_name',split_part(o.full_name,' ',1),'post_hidden',p.is_hidden,
    'post_open',not p.is_hidden and p.state='open' and p.expires_at>now(),
    'contact',case when r.status='accepted' and not p.is_hidden then
      case when p.owner_id=auth.uid() then c.requester_contact else c.owner_contact end else null end)
  from public.teammate_requests r join public.teammate_posts p on p.id=r.post_id
    join public.profiles u on u.id=r.requester_id join public.profiles o on o.id=p.owner_id
    left join public.teammate_contacts c on c.request_id=r.id
  where auth.uid() is not null and (p.owner_id=auth.uid() or r.requester_id=auth.uid()) and (p_post is null or p.id=p_post)
  order by r.updated_at desc limit 200;
$$;
create function public.my_teammate_notifications() returns setof jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('id',r.id,'post_id',p.id,'created_at',r.updated_at,'title',
    case when p.owner_id=auth.uid() then split_part(u.full_name,' ',1)||case when r.status='withdrawn' then ' withdrew a request: ' else ' is interested: ' end||p.title
      else case r.status when 'accepted' then 'Request accepted: ' when 'declined' then 'Request declined: ' else 'Post closed: ' end||p.title end)
  from public.teammate_requests r join public.teammate_posts p on p.id=r.post_id join public.profiles u on u.id=r.requester_id
  where not p.is_hidden and r.updated_at>now()-interval '14 days' and
    ((p.owner_id=auth.uid() and r.status in ('pending','withdrawn')) or (r.requester_id=auth.uid() and r.status in ('accepted','declined','closed')))
  order by r.updated_at desc limit 30;
$$;
create function public.report_teammate_post(p_post uuid,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null then raise exception 'Please log in to continue.'; end if;
  if coalesce(length(btrim(p_reason)),0) not between 5 and 300 then raise exception 'Write a short report reason between 5 and 300 characters.'; end if;
  if not exists(select 1 from public.teammate_posts where id=p_post and owner_id<>auth.uid() and not is_hidden) then raise exception 'This post is unavailable.'; end if;
  insert into public.teammate_reports(post_id,reporter_id,reason) values(p_post,auth.uid(),btrim(p_reason)) on conflict do nothing;
end $$;
create function public.admin_teammate_posts() returns setof jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not public.is_admin() then raise exception 'Not allowed.'; end if;
  return query select public.teammate_post_json(p.id)||jsonb_build_object('reports',
    (select count(*) from public.teammate_reports r where r.post_id=p.id),'reasons',
    coalesce((select jsonb_agg(r.reason order by r.created_at desc) from public.teammate_reports r where r.post_id=p.id),'[]'::jsonb))
  from public.teammate_posts p order by (select count(*) from public.teammate_reports r where r.post_id=p.id) desc,p.created_at desc limit 200;
end $$;
create function public.admin_moderate_teammate(p_post uuid,p_action text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.is_admin() then raise exception 'Not allowed.'; end if;
  if p_action in ('hide','show') then update public.teammate_posts set is_hidden=(p_action='hide') where id=p_post;
  elsif p_action='dismiss' then delete from public.teammate_reports where post_id=p_post;
  else raise exception 'Choose hide, show or dismiss.'; end if;
end $$;

-- Helpers stay private, including the low-level JSON projection.
revoke all on function public.teammate_check_text(text),public.teammate_post_json(uuid) from public,anon,authenticated;
do $$ declare f text; begin
  foreach f in array array[
    'save_teammate_post(uuid,text,text,text,text,text,text,integer,date)', 'list_teammate_posts(boolean)', 'get_teammate_post(uuid)',
    'request_teammate(uuid,text,text,boolean)', 'respond_teammate(uuid,boolean,text,boolean)', 'withdraw_teammate(uuid)',
    'manage_teammate_post(uuid,text)', 'my_teammate_requests(uuid)', 'my_teammate_notifications()',
    'report_teammate_post(uuid,text)', 'admin_teammate_posts()', 'admin_moderate_teammate(uuid,text)'
  ] loop execute format('revoke all on function public.%s from public,anon',f);
    execute format('grant execute on function public.%s to authenticated',f);
  end loop;
end $$;
commit;
