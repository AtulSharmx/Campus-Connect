-- 0002: helper functions, signup trigger, public views, RPCs.
-- All SECURITY DEFINER functions pin search_path to '' and fully qualify names.

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create function public.heads_club(p_club uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.club_admins ca
    join public.profiles p on p.id = ca.user_id
    where ca.user_id = auth.uid() and ca.club_id = p_club and p.role in ('club_head', 'admin')
  );
$$;

create function public.show_samples() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select show_sample_data from public.app_settings), false);
$$;

-- Creates the profile from signup metadata. Role is always 'student' here; it can only
-- be raised by an admin. The synthetic email must match the reg number, so nobody can
-- claim someone else's registration number with a different email.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_reg text := upper(regexp_replace(coalesce(m ->> 'reg_no', ''), '\s', '', 'g'));
begin
  if new.email is distinct from lower(replace(v_reg, '/', '_')) || '@students.campusconnect.invalid' then
    raise exception 'registration number does not match account email';
  end if;

  insert into public.profiles (id, full_name, reg_no, course, year, block_place_id, phone)
  values (
    new.id,
    trim(m ->> 'full_name'),
    v_reg,
    m ->> 'course',
    (m ->> 'year')::smallint,
    (select id from public.places where id = nullif(m ->> 'block_place_id', '')::uuid and is_published),
    m ->> 'phone'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Student-facing club view. Runs with the caller's rights (RLS applies).
-- Recruitment auto-closes once the last date has passed (India time).
create view public.clubs_public with (security_invoker = true) as
select
  c.id, c.name, c.category, c.short_description, c.what_you_do, c.time_commitment,
  c.eligibility, c.selection_process,
  case
    when c.recruitment_last_date < (now() at time zone 'Asia/Kolkata')::date
      and c.recruitment_status in ('recruiting_now', 'opens_soon', 'open_all_year')
    then 'closed'::public.recruitment_status
    else c.recruitment_status
  end as recruitment_status,
  c.recruitment_note, c.recruitment_last_date, c.instagram_url, c.register_url,
  c.place_id, c.data_label, c.data_checked_at, c.logo_url,
  cc.president_name, cc.faculty_coordinator
from public.clubs c
left join public.club_contacts cc on cc.club_id = c.id
where c.is_published;

-- Admin: list users without phone or registration number.
create function public.admin_list_users()
returns table (id uuid, full_name text, course text, year smallint, role public.user_role)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return query select p.id, p.full_name, p.course, p.year, p.role from public.profiles p order by p.full_name;
end;
$$;

create function public.admin_set_role(p_user uuid, p_role public.user_role) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if p_user = auth.uid() then raise exception 'you cannot change your own role'; end if;
  update public.profiles set role = p_role where id = p_user;
  if p_role <> 'club_head' then delete from public.club_admins where user_id = p_user; end if;
end;
$$;

-- Admin links a club head by registration number. Returns only the student's name.
create function public.admin_link_club_head(p_club uuid, p_reg_no text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_name text;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  select id, full_name into v_id, v_name from public.profiles
  where reg_no = upper(regexp_replace(p_reg_no, '\s', '', 'g'));
  if v_id is null then raise exception 'no account with that registration number'; end if;

  update public.profiles set role = 'club_head' where id = v_id and role = 'student';
  delete from public.club_admins where user_id = v_id;
  insert into public.club_admins (club_id, user_id) values (p_club, v_id);
  return v_name;
end;
$$;

-- Ask Me "Tell us this question". Scrubs again server-side; never stores the asker.
create function public.report_unanswered(p_text text) returns void
language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  v := lower(left(coalesce(p_text, ''), 300));
  v := regexp_replace(v, '[^\s@]+@[^\s@]+', '[removed]', 'g');            -- emails
  v := regexp_replace(v, '\+?\d[\d\s-]{8,}\d', '[removed]', 'g');         -- phone-like
  v := regexp_replace(v, '\m(?=[a-z/-]*\d)[a-z0-9/-]{6,}\M', '[removed]', 'g'); -- reg-no-like
  v := trim(regexp_replace(v, '\s+', ' ', 'g'));
  if length(v) < 3 then return; end if;

  insert into public.unanswered_questions (text_scrubbed) values (v)
  on conflict (text_scrubbed) do update
    set times_asked = public.unanswered_questions.times_asked + 1, last_seen = now();
end;
$$;
