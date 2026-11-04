-- 0014: logins are tied to their email (registration number, club ID or the team). With "Confirm
-- email" off, auth.updateUser({ email }) would apply at once, letting a student park their account
-- on a club or another student's email. The app never changes emails, so nobody can.
create function public.block_email_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email is distinct from old.email then
    raise exception 'email cannot be changed';
  end if;
  return new;
end;
$$;

create trigger on_auth_user_email_change
  before update of email on auth.users
  for each row execute function public.block_email_change();
