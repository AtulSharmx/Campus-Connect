-- 0007: campus polls.
-- Students never read these tables directly: every read and write goes through the functions
-- below, so the creator of a poll and who voted for what are never sent to other students.

create table public.polls (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles (id) on delete cascade,
  question text not null check (length(trim(question)) between 5 and 200),
  description text check (length(description) <= 500),
  show_name boolean not null default false,
  closes_at timestamptz not null,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index polls_created_at on public.polls (created_at desc);
create index polls_created_by on public.polls (created_by, created_at desc);

create table public.poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls (id) on delete cascade,
  position smallint not null check (position between 1 and 4),
  label text not null check (length(trim(label)) between 1 and 80),
  unique (poll_id, position),
  unique (id, poll_id)
);
create unique index poll_options_no_duplicates on public.poll_options (poll_id, lower(trim(label)));

-- One vote per student per poll (primary key). The option must belong to the same poll.
create table public.poll_votes (
  poll_id uuid not null references public.polls (id) on delete cascade,
  option_id uuid not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (poll_id, user_id),
  foreign key (option_id, poll_id) references public.poll_options (id, poll_id) on delete cascade
);
create index poll_votes_option on public.poll_votes (option_id);

create table public.poll_reports (
  poll_id uuid not null references public.polls (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (reason in ('harassment', 'abusive', 'personal_info', 'hate', 'spam', 'other')),
  reviewed boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (poll_id, reporter_id)
);

-- Students the team has stopped from creating polls, until a date.
create table public.poll_bans (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  until timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.polls enable row level security;
alter table public.poll_options enable row level security;
alter table public.poll_votes enable row level security;
alter table public.poll_reports enable row level security;
alter table public.poll_bans enable row level security;
revoke all on public.polls, public.poll_options, public.poll_votes, public.poll_reports, public.poll_bans
  from anon, authenticated;

-- Polls for the feed. Vote counts are shown only after you vote or once the poll has closed.
-- Hidden polls are left out, except your own (so you can see the team hid it).
create function public.list_polls(p_mine boolean default false)
returns table (
  id uuid, question text, description text, author_name text, created_at timestamptz,
  closes_at timestamptz, is_closed boolean, is_hidden boolean, is_mine boolean,
  total_votes int, my_option uuid, options jsonb
)
language sql stable security definer set search_path = '' as $$
  select
    p.id, p.question, p.description,
    case when p.show_name then pr.full_name end,
    p.created_at, p.closes_at, p.closes_at <= now(), p.is_hidden, p.created_by = auth.uid(),
    (select count(*)::int from public.poll_votes v where v.poll_id = p.id),
    mv.option_id,
    (select jsonb_agg(jsonb_build_object(
        'id', o.id, 'label', o.label,
        'votes', case when mv.option_id is not null or p.closes_at <= now()
                   then (select count(*) from public.poll_votes v where v.option_id = o.id) end
      ) order by o.position)
     from public.poll_options o where o.poll_id = p.id)
  from public.polls p
  join public.profiles pr on pr.id = p.created_by
  left join public.poll_votes mv on mv.poll_id = p.id and mv.user_id = auth.uid()
  where auth.uid() is not null
    and (not p.is_hidden or p.created_by = auth.uid())
    and (not p_mine or p.created_by = auth.uid())
  order by (p.closes_at > now()) desc, p.created_at desc
  limit 100;
$$;

create function public.create_poll(
  p_question text, p_description text, p_options text[], p_hours int, p_show_name boolean
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_opts text[];
begin
  if auth.uid() is null then raise exception 'not allowed'; end if;
  if exists (select 1 from public.poll_bans where user_id = auth.uid() and until > now()) then
    raise exception 'You cannot create polls right now. The team has paused this for your account.';
  end if;
  -- ponytail: fixed limit of 3 polls a day; make it a setting if the team needs to tune it.
  if (select count(*) from public.polls where created_by = auth.uid() and created_at > now() - interval '1 day') >= 3 then
    raise exception 'You can create up to 3 polls a day. Try again tomorrow.';
  end if;
  if p_hours not in (24, 72, 168) then raise exception 'Choose 24 hours, 3 days or 7 days.'; end if;

  select array_agg(trim(o) order by n) into v_opts
  from unnest(p_options) with ordinality as t (o, n) where length(trim(o)) > 0;
  if coalesce(array_length(v_opts, 1), 0) not between 2 and 4 then raise exception 'Add 2 to 4 answers.'; end if;
  if (select count(distinct lower(o)) from unnest(v_opts) o) <> array_length(v_opts, 1) then
    raise exception 'Two answers are the same.';
  end if;

  insert into public.polls (created_by, question, description, show_name, closes_at)
  values (auth.uid(), trim(p_question), nullif(trim(p_description), ''), coalesce(p_show_name, false),
          now() + make_interval(hours => p_hours))
  returning id into v_id;
  insert into public.poll_options (poll_id, position, label)
  select v_id, n, o from unnest(v_opts) with ordinality as t (o, n);
  return v_id;
end;
$$;

-- Votes are final. Closing time is checked here, on the server.
create function public.vote_poll(p_poll uuid, p_option uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not allowed'; end if;
  if not exists (select 1 from public.polls where id = p_poll and not is_hidden and closes_at > now()) then
    raise exception 'This poll has closed.';
  end if;
  insert into public.poll_votes (poll_id, option_id, user_id) values (p_poll, p_option, auth.uid());
exception
  when unique_violation then raise exception 'You have already voted in this poll.';
  when foreign_key_violation then raise exception 'That answer is not part of this poll.';
end;
$$;

-- A poll reported by 3 different students is hidden until the team reviews it.
create function public.report_poll(p_poll uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not allowed'; end if;
  insert into public.poll_reports (poll_id, reporter_id, reason) values (p_poll, auth.uid(), p_reason)
  on conflict do nothing;
  update public.polls set is_hidden = true
  where id = p_poll and (select count(*) from public.poll_reports where poll_id = p_poll and not reviewed) >= 3;
end;
$$;

-- You can delete your own poll.
create function public.delete_my_poll(p_poll uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.polls where id = p_poll and created_by = auth.uid();
$$;

-- Admin: every poll with results and open reports. The creator's name is shown only if they chose
-- to show it; restricting a creator works from the poll, so the team never needs the identity.
create function public.admin_list_polls()
returns table (
  id uuid, question text, description text, author_name text, created_at timestamptz,
  closes_at timestamptz, is_hidden boolean, total_votes int, options jsonb,
  open_reports int, reasons text[], author_paused_until timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return query
  select p.id, p.question, p.description, case when p.show_name then pr.full_name end, p.created_at,
    p.closes_at, p.is_hidden,
    (select count(*)::int from public.poll_votes v where v.poll_id = p.id),
    (select jsonb_agg(jsonb_build_object('id', o.id, 'label', o.label,
        'votes', (select count(*) from public.poll_votes v where v.option_id = o.id)) order by o.position)
     from public.poll_options o where o.poll_id = p.id),
    (select count(*)::int from public.poll_reports r where r.poll_id = p.id and not r.reviewed),
    (select array_agg(distinct r.reason) from public.poll_reports r where r.poll_id = p.id and not r.reviewed),
    (select b.until from public.poll_bans b where b.user_id = p.created_by and b.until > now())
  from public.polls p
  join public.profiles pr on pr.id = p.created_by
  order by 10 desc, p.created_at desc
  limit 300;
end;
$$;

-- hide / show / delete / dismiss reports / pause the creator for some days
create function public.admin_moderate_poll(p_poll uuid, p_action text, p_days int default 7) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  case p_action
    when 'hide' then update public.polls set is_hidden = true where id = p_poll;
    when 'show' then
      update public.polls set is_hidden = false where id = p_poll;
      update public.poll_reports set reviewed = true where poll_id = p_poll;
    when 'dismiss' then update public.poll_reports set reviewed = true where poll_id = p_poll;
    when 'delete' then delete from public.polls where id = p_poll;
    when 'pause_author' then
      if p_days not between 1 and 365 then raise exception 'Choose 1 to 365 days.'; end if;
      insert into public.poll_bans (user_id, until)
      select created_by, now() + make_interval(days => p_days) from public.polls where id = p_poll
      on conflict (user_id) do update set until = excluded.until;
    else raise exception 'unknown action';
  end case;
end;
$$;

revoke all on function public.list_polls(boolean), public.create_poll(text, text, text[], int, boolean),
  public.vote_poll(uuid, uuid), public.report_poll(uuid, text), public.delete_my_poll(uuid),
  public.admin_list_polls(), public.admin_moderate_poll(uuid, text, int)
  from public, anon;
grant execute on function public.list_polls(boolean), public.create_poll(text, text, text[], int, boolean),
  public.vote_poll(uuid, uuid), public.report_poll(uuid, text), public.delete_my_poll(uuid),
  public.admin_list_polls(), public.admin_moderate_poll(uuid, text, int)
  to authenticated;
