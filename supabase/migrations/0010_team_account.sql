-- 0010: one shared team account for the admin website (username SGT@CC on the login page).
-- It is created by hand in the Supabase dashboard (Authentication > Add user) with the email
-- below and a strong password. It starts as a normal student profile; the team then raises it
-- to admin with one SQL line (see README). Signing up with this email never grants admin.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_reg text := upper(regexp_replace(coalesce(m ->> 'reg_no', ''), '\s', '', 'g'));
begin
  if new.email = 'team@admin.campusconnect.invalid' then
    insert into public.profiles (id, full_name, reg_no, course, year, phone)
    values (new.id, 'Campus Connect team', 'SGTCC-TEAM', 'Campus Connect team', 1, '9000000000');
    return new;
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
