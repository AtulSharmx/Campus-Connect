-- Club notices publish immediately; heads retain edit/delete permissions.
begin;
create or replace function public.create_club_notice(p_club uuid, p_title text, p_body text,
  p_image text default null, p_date date default null, p_place uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare result uuid;
begin
  if auth.uid() is null or not public.heads_club(p_club) then raise exception 'You can only post for your own club.'; end if;
  if nullif(btrim(p_body), '') is null then raise exception 'Write the notice details.'; end if;
  insert into public.announcements (scope, club_id, title, body, image_url, event_date, place_id, status, created_by, publish_at)
  values ('club', p_club, btrim(p_title), btrim(p_body), p_image, p_date, p_place, 'approved', auth.uid(), now())
  returning id into result;
  return result;
end $$;

update public.announcements set publish_at = now()
where scope = 'club' and status = 'approved' and publish_at > now();
commit;
