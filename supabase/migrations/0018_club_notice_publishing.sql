-- Club heads publish independently after a server-enforced 60-second correction window.
begin;
alter table public.announcements add column publish_at timestamptz not null default now();
update public.announcements set status = 'approved', publish_at = now() + interval '60 seconds',
  reject_reason = null where scope = 'club' and status = 'pending';
create index announcements_publish_at_idx on public.announcements (publish_at) where status = 'approved';

drop policy announcements_read on public.announcements;
create policy announcements_read on public.announcements for select to authenticated using (
  (status = 'approved' and publish_at <= now() and (expires_at is null or expires_at > now())
    and (scope = 'university' or exists (select 1 from public.clubs c where c.id = club_id and c.is_published)))
  or public.is_admin() or (scope = 'club' and public.heads_club(club_id))
);
drop policy announcements_insert on public.announcements;
create policy announcements_insert on public.announcements for insert to authenticated with check (public.is_admin());

create function public.create_club_notice(p_club uuid, p_title text, p_body text,
  p_image text default null, p_date date default null, p_place uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare result uuid;
begin
  if auth.uid() is null or not public.heads_club(p_club) then raise exception 'You can only post for your own club.'; end if;
  if nullif(btrim(p_body), '') is null then raise exception 'Write the notice details.'; end if;
  insert into public.announcements (scope, club_id, title, body, image_url, event_date, place_id, status, created_by, publish_at)
  values ('club', p_club, btrim(p_title), btrim(p_body), p_image, p_date, p_place, 'approved', auth.uid(), now() + interval '60 seconds')
  returning id into result;
  return result;
end $$;

create function public.edit_club_notice(p_notice uuid, p_title text, p_body text,
  p_image text default null, p_date date default null, p_place uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if nullif(btrim(p_body), '') is null then raise exception 'Write the notice details.'; end if;
  update public.announcements set title = btrim(p_title), body = btrim(p_body), image_url = p_image,
    event_date = p_date, place_id = p_place
  where id = p_notice and scope = 'club' and public.heads_club(club_id);
  if not found then raise exception 'This notice is unavailable or belongs to another club.'; end if;
end $$;

create function public.delete_club_notice(p_notice uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.announcements where id = p_notice and scope = 'club' and public.heads_club(club_id);
  if not found then raise exception 'This notice is unavailable or belongs to another club.'; end if;
end $$;

revoke all on function public.create_club_notice(uuid,text,text,text,date,uuid),
  public.edit_club_notice(uuid,text,text,text,date,uuid), public.delete_club_notice(uuid) from public, anon;
grant execute on function public.create_club_notice(uuid,text,text,text,date,uuid),
  public.edit_club_notice(uuid,text,text,text,date,uuid), public.delete_club_notice(uuid) to authenticated;
-- RSVP endpoints are security-definer too: scheduled/hidden posts must stay private.
create or replace function public.event_going_info(p_notice uuid) returns table (going int, mine boolean)
language sql stable security definer set search_path = '' as $$
  select (select count(*)::int from public.event_going where notice_id = p_notice),
         exists (select 1 from public.event_going where notice_id = p_notice and user_id = auth.uid())
  where exists (select 1 from public.announcements a where a.id = p_notice and a.status = 'approved'
    and a.publish_at <= now() and (a.expires_at is null or a.expires_at > now())
    and (a.scope = 'university' or exists (select 1 from public.clubs c where c.id = a.club_id and c.is_published)));
$$;
create or replace function public.set_event_going(p_notice uuid, p_going boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not allowed'; end if;
  if not exists (select 1 from public.announcements a where a.id = p_notice and a.status = 'approved'
    and a.event_date is not null and a.publish_at <= now() and (a.expires_at is null or a.expires_at > now())
    and (a.scope = 'university' or exists (select 1 from public.clubs c where c.id = a.club_id and c.is_published))) then
    raise exception 'This event is unavailable.';
  end if;
  if p_going then
    insert into public.event_going (notice_id, user_id) values (p_notice, auth.uid()) on conflict do nothing;
  else
    delete from public.event_going where notice_id = p_notice and user_id = auth.uid();
  end if;
end $$;
commit;
