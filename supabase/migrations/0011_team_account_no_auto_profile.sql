-- 0011: the team email gets NO profile on signup. With "Confirm email" off, anyone could call the
-- public signup API with this email first; without a profile that account can do nothing.
-- The real team account is created in the dashboard, then its profile is added by hand for that
-- exact user id after the team confirms it is theirs (see README "Team account").
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_reg text := upper(regexp_replace(coalesce(m ->> 'reg_no', ''), '\s', '', 'g'));
begin
  if new.email = 'team@admin.campusconnect.invalid' then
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
