-- 0015: launch limits found in the pre-launch audit.

-- Lost & Found photos must be the poster's own upload in our bucket, not any link.
create or replace function public.post_lost_found(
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
  if p_photo is not null
     and p_photo !~ ('^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/lost-found/' || auth.uid()::text || '/[A-Za-z0-9._-]+$') then
    raise exception 'photo not allowed';
  end if;
  insert into public.lost_found (created_by, kind, category, title, details, place_text, happened_on, photo_url)
  values (auth.uid(), p_kind, p_category, trim(p_title), nullif(trim(coalesce(p_details, '')), ''),
          nullif(trim(coalesce(p_place, '')), ''), coalesce(p_date, (now() at time zone 'Asia/Kolkata')::date), p_photo)
  returning id into v;
  return v;
end;
$$;

-- At most 10 Lost & Found uploads a day per student, so nobody can fill the free 1 GB of storage.
-- Counted in a definer function: a subquery in the policy would only see rows the caller may read.
create function public.lost_found_uploads_today() returns bigint
language sql stable security definer set search_path = '' as $$
  select count(*) from storage.objects
  where bucket_id = 'lost-found' and owner = auth.uid() and created_at > now() - interval '1 day';
$$;
revoke all on function public.lost_found_uploads_today() from public, anon;
grant execute on function public.lost_found_uploads_today() to authenticated;

drop policy lost_found_upload on storage.objects;
create policy lost_found_upload on storage.objects for insert to authenticated
  with check (
    bucket_id = 'lost-found'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.lost_found_uploads_today() < 10
  );

-- Ask Me AI: besides 40 a day per student, stop at 1500 AI answers a day in total so the free AI
-- keys are not used up (or a flood of new accounts drains them). Search answers still work after.
-- ponytail: one global counter; raise it when the AI plans allow more.
create or replace function public.ai_take_quota() returns boolean
language plpgsql security definer set search_path = '' as $$
declare v int; v_day date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if auth.uid() is null then return false; end if;
  if (select coalesce(sum(count), 0) from public.ai_usage where day = v_day) >= 1500 then return false; end if;
  insert into public.ai_usage (user_id, day, count)
  values (auth.uid(), v_day, 1)
  on conflict (user_id, day) do update set count = public.ai_usage.count + 1
  returning count into v;
  return v <= 40;
end;
$$;
create index if not exists ai_usage_day on public.ai_usage (day);

-- Trigger-only function; nobody needs to call it through the API.
revoke execute on function public.block_email_change() from public, anon, authenticated;

create index if not exists lost_found_created_by on public.lost_found (created_by, created_at desc);
create index if not exists club_follows_club on public.club_follows (club_id);

-- Notice images must come from our own notice-images bucket (a club head could otherwise post any link).
alter table public.announcements add constraint announcements_image_ours
  check (image_url is null or image_url ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/notice-images/[A-Za-z0-9._/-]+$');
