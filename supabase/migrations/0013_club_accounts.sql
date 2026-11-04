-- 0013: one login per club, handed to the president by the team (access sheet, not the admin site).
-- scripts/club-accounts.ts (service key, never in the app) first adds a club_logins row, then creates
-- the auth user <slug>@clubs.campusconnect.invalid and stores its id. Logging in as ALANKAR@CLUB the
-- first time finds no profile, so the app asks for the president's details: setup_club_account()
-- then creates the profile as club_head and links the club. A club email that is not in club_logins
-- cannot sign up, and a squatter who wins the race gets no club (user_id is the script's user).

create table public.club_logins (
  club_id uuid primary key references public.clubs (id) on delete cascade,
  email text not null unique check (email like '%@clubs.campusconnect.invalid'),
  user_id uuid unique references auth.users (id) on delete set null
);
alter table public.club_logins enable row level security;
revoke all on public.club_logins from anon, authenticated;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_reg text := upper(regexp_replace(coalesce(m ->> 'reg_no', ''), '\s', '', 'g'));
begin
  if new.email = 'team@admin.campusconnect.invalid' then
    return new;
  end if;

  if new.email like '%@clubs.campusconnect.invalid' then
    if not exists (select 1 from public.club_logins where email = new.email) then
      raise exception 'club accounts are created by the team';
    end if;
    return new; -- profile comes from setup_club_account()
  end if;

  -- CLUB-... registration numbers are reserved for club accounts.
  if v_reg like 'CLUB-%' then
    raise exception 'registration number not allowed';
  end if;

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

-- First login of a club account: the president's details become the profile. Runs once per account
-- (the team resets an account for a new president by recreating it with the script).
create function public.setup_club_account(p_full_name text, p_course text, p_year integer, p_phone text)
returns void
language plpgsql security definer set search_path = '' as $$
declare v_club uuid;
begin
  select club_id into v_club from public.club_logins where user_id = auth.uid();
  if v_club is null then raise exception 'not a club account'; end if;
  if exists (select 1 from public.profiles where id = auth.uid()) then raise exception 'already set up'; end if;

  insert into public.profiles (id, full_name, reg_no, course, year, phone, role)
  values (auth.uid(), trim(p_full_name), 'CLUB-' || upper(left(replace(v_club::text, '-', ''), 12)),
          p_course, p_year, p_phone, 'club_head');
  insert into public.club_admins (club_id, user_id) values (v_club, auth.uid());
  insert into public.club_contacts (club_id, president_name) values (v_club, trim(p_full_name))
  on conflict (club_id) do update set president_name = excluded.president_name;
end;
$$;

revoke execute on function public.setup_club_account(text, text, integer, text) from public, anon;
grant execute on function public.setup_club_account(text, text, integer, text) to authenticated;
