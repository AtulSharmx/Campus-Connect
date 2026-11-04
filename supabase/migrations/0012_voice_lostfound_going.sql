-- 0012: Campus Voice (private feedback to the team), Lost & Found, and "I'm going" for events.
-- As with polls, students never read these tables directly; functions decide what each person sees.

-- ---------- Campus Voice: only the team reads it, and the team never sees who sent it.
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles (id) on delete cascade,
  category text not null check (category in ('facilities', 'canteen', 'events', 'academics', 'safety', 'app', 'other')),
  body text not null check (length(trim(body)) between 5 and 1000),
  status text not null default 'received' check (status in ('received', 'seen', 'forwarded', 'done', 'hidden')),
  team_reply text check (length(team_reply) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index feedback_by on public.feedback (created_by, created_at desc);

-- ---------- Lost & Found
create table public.lost_found (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('lost', 'found')),
  category text not null check (category in ('id_card', 'wallet', 'phone', 'earphones', 'bottle', 'keys', 'bag', 'books', 'other')),
  title text not null check (length(trim(title)) between 3 and 80),
  details text check (length(details) <= 500),
  place_text text check (length(place_text) <= 120),
  happened_on date not null default ((now() at time zone 'Asia/Kolkata')::date),
  -- Photos of ID cards and wallets would show names, numbers and faces, so they are not allowed.
  photo_url text check (photo_url is null or category not in ('id_card', 'wallet')),
  status text not null default 'open' check (status in ('open', 'resolved', 'hidden')),
  created_at timestamptz not null default now()
);
create index lost_found_open on public.lost_found (created_at desc) where status = 'open';

create table public.lost_found_claims (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.lost_found (id) on delete cascade,
  claimant_id uuid not null references public.profiles (id) on delete cascade,
  message text check (length(message) <= 200),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  unique (item_id, claimant_id)
);

create table public.lost_found_reports (
  item_id uuid not null references public.lost_found (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (item_id, reporter_id)
);

-- ---------- I'm going
create table public.event_going (
  notice_id uuid not null references public.announcements (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (notice_id, user_id)
);

alter table public.feedback enable row level security;
alter table public.lost_found enable row level security;
alter table public.lost_found_claims enable row level security;
alter table public.lost_found_reports enable row level security;
alter table public.event_going enable row level security;
revoke all on public.feedback, public.lost_found, public.lost_found_claims, public.lost_found_reports, public.event_going
  from anon, authenticated;

-- First name only, for Lost & Found handovers.
create function public.first_name(p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select split_part(trim(full_name), ' ', 1) from public.profiles where id = p_user;
$$;
revoke all on function public.first_name(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------- Campus Voice functions
create function public.send_feedback(p_category text, p_body text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if auth.uid() is null then raise exception 'not allowed'; end if;
  -- ponytail: fixed 5 a day per student; raise it if real use needs more.
  if (select count(*) from public.feedback where created_by = auth.uid() and created_at > now() - interval '1 day') >= 5 then
    raise exception 'You can send up to 5 messages a day. Try again tomorrow.';
  end if;
  insert into public.feedback (created_by, category, body) values (auth.uid(), p_category, trim(p_body)) returning id into v;
  return v;
end;
$$;

create function public.my_feedback()
returns table (id uuid, category text, body text, status text, team_reply text, created_at timestamptz, updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select f.id, f.category, f.body, case when f.status = 'hidden' then 'received' else f.status end, f.team_reply, f.created_at, f.updated_at
  from public.feedback f where f.created_by = auth.uid() order by f.created_at desc limit 50;
$$;

-- The team sees the message, never the sender.
create function public.admin_list_feedback()
returns table (id uuid, category text, body text, status text, team_reply text, created_at timestamptz, updated_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return query select f.id, f.category, f.body, f.status, f.team_reply, f.created_at, f.updated_at
    from public.feedback f order by (f.status = 'received') desc, f.created_at desc limit 300;
end;
$$;

create function public.admin_update_feedback(p_id uuid, p_status text, p_reply text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.feedback set status = p_status, team_reply = nullif(trim(coalesce(p_reply, '')), ''), updated_at = now() where id = p_id;
end;
$$;

-- ---------------------------------------------------------------- Lost & Found functions
-- Open posts from the last 30 days (plus your own). Posters show by first name only.
create function public.list_lost_found()
returns table (
  id uuid, kind text, category text, title text, details text, place_text text, happened_on date, photo_url text,
  status text, created_at timestamptz, poster text, is_mine boolean, my_claim text, pending_claims int
)
language sql stable security definer set search_path = '' as $$
  select i.id, i.kind, i.category, i.title, i.details, i.place_text, i.happened_on, i.photo_url, i.status, i.created_at,
    public.first_name(i.created_by), i.created_by = auth.uid(),
    (select c.status from public.lost_found_claims c where c.item_id = i.id and c.claimant_id = auth.uid()),
    case when i.created_by = auth.uid() then (select count(*)::int from public.lost_found_claims c where c.item_id = i.id and c.status = 'pending') else 0 end
  from public.lost_found i
  where auth.uid() is not null
    and (i.created_by = auth.uid() or (i.status = 'open' and i.created_at > now() - interval '30 days'))
  order by i.created_at desc
  limit 200;
$$;

create function public.post_lost_found(
  p_kind text, p_category text, p_title text, p_details text, p_place text, p_date date, p_photo text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if auth.uid() is null then raise exception 'not allowed'; end if;
  if (select count(*) from public.lost_found where created_by = auth.uid() and created_at > now() - interval '1 day') >= 5 then
    raise exception 'You can post up to 5 items a day.';
  end if;
  if p_photo is not null and p_category in ('id_card', 'wallet') then
    raise exception 'Photos of ID cards and wallets are not allowed, because they show personal details.';
  end if;
  insert into public.lost_found (created_by, kind, category, title, details, place_text, happened_on, photo_url)
  values (auth.uid(), p_kind, p_category, trim(p_title), nullif(trim(coalesce(p_details, '')), ''),
          nullif(trim(coalesce(p_place, '')), ''), coalesce(p_date, (now() at time zone 'Asia/Kolkata')::date), p_photo)
  returning id into v;
  return v;
end;
$$;

-- "This is mine" on a found item, or "I found it" on a lost one.
create function public.claim_lost_found(p_item uuid, p_message text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not allowed'; end if;
  if not exists (select 1 from public.lost_found where id = p_item and status = 'open' and created_by <> auth.uid()) then
    raise exception 'This item is no longer open.';
  end if;
  insert into public.lost_found_claims (item_id, claimant_id, message)
  values (p_item, auth.uid(), nullif(trim(coalesce(p_message, '')), ''))
  on conflict (item_id, claimant_id) do nothing;
end;
$$;

-- For the poster: who responded (first name only) and what they wrote.
create function public.lost_found_claims_for(p_item uuid)
returns table (id uuid, name text, message text, status text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.id, public.first_name(c.claimant_id), c.message, c.status, c.created_at
  from public.lost_found_claims c join public.lost_found i on i.id = c.item_id
  where c.item_id = p_item and i.created_by = auth.uid()
  order by c.created_at;
$$;

-- For the claimant once accepted: the poster's first name, to meet and hand over.
create function public.lost_found_my_match(p_item uuid) returns text
language sql stable security definer set search_path = '' as $$
  select public.first_name(i.created_by) from public.lost_found i
  join public.lost_found_claims c on c.item_id = i.id
  where i.id = p_item and c.claimant_id = auth.uid() and c.status = 'accepted';
$$;

create function public.respond_lost_found_claim(p_claim uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.lost_found_claims c set status = case when p_accept then 'accepted' else 'declined' end
  where c.id = p_claim and exists (select 1 from public.lost_found i where i.id = c.item_id and i.created_by = auth.uid());
  if not found then raise exception 'not allowed'; end if;
end;
$$;

create function public.close_lost_found(p_item uuid) returns void
language sql security definer set search_path = '' as $$
  update public.lost_found set status = 'resolved' where id = p_item and created_by = auth.uid();
$$;

-- Three reports from different students hide a post until the team looks.
create function public.report_lost_found(p_item uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not allowed'; end if;
  insert into public.lost_found_reports (item_id, reporter_id) values (p_item, auth.uid()) on conflict do nothing;
  update public.lost_found set status = 'hidden'
  where id = p_item and status = 'open' and (select count(*) from public.lost_found_reports where item_id = p_item) >= 3;
end;
$$;

create function public.admin_list_lost_found()
returns table (id uuid, kind text, category text, title text, details text, place_text text, happened_on date, photo_url text,
  status text, created_at timestamptz, reports int, claims int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return query select i.id, i.kind, i.category, i.title, i.details, i.place_text, i.happened_on, i.photo_url, i.status, i.created_at,
    (select count(*)::int from public.lost_found_reports r where r.item_id = i.id),
    (select count(*)::int from public.lost_found_claims c where c.item_id = i.id)
  from public.lost_found i order by 11 desc, i.created_at desc limit 300;
end;
$$;

create function public.admin_set_lost_found_status(p_item uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if p_status not in ('open', 'resolved', 'hidden') then raise exception 'unknown status'; end if;
  update public.lost_found set status = p_status where id = p_item;
  if p_status = 'open' then delete from public.lost_found_reports where item_id = p_item; end if;
end;
$$;

-- ---------------------------------------------------------------- I'm going
create function public.event_going_info(p_notice uuid) returns table (going int, mine boolean)
language sql stable security definer set search_path = '' as $$
  select (select count(*)::int from public.event_going where notice_id = p_notice),
         exists (select 1 from public.event_going where notice_id = p_notice and user_id = auth.uid());
$$;

create function public.set_event_going(p_notice uuid, p_going boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not allowed'; end if;
  if not exists (select 1 from public.announcements where id = p_notice and status = 'approved' and event_date is not null) then
    raise exception 'This is not an event.';
  end if;
  if p_going then
    insert into public.event_going (notice_id, user_id) values (p_notice, auth.uid()) on conflict do nothing;
  else
    delete from public.event_going where notice_id = p_notice and user_id = auth.uid();
  end if;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'send_feedback(text, text)', 'my_feedback()', 'admin_list_feedback()', 'admin_update_feedback(uuid, text, text)',
    'list_lost_found()', 'post_lost_found(text, text, text, text, text, date, text)', 'claim_lost_found(uuid, text)',
    'lost_found_claims_for(uuid)', 'lost_found_my_match(uuid)', 'respond_lost_found_claim(uuid, boolean)',
    'close_lost_found(uuid)', 'report_lost_found(uuid)', 'admin_list_lost_found()', 'admin_set_lost_found_status(uuid, text)',
    'event_going_info(uuid)', 'set_event_going(uuid, boolean)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;

-- Lost & Found photos: public to read, 1 MB, images only; students upload into their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lost-found', 'lost-found', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
create policy lost_found_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'lost-found' and (storage.foldername(name))[1] = auth.uid()::text);
create policy lost_found_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'lost-found' and public.is_admin());
