-- 0016: tighten 0015.
-- One student calling ai_take_quota in a loop must not use up the daily total for everyone:
-- each student counts for at most 40, and the counter stops growing once they are over.
create or replace function public.ai_take_quota() returns boolean
language plpgsql security definer set search_path = '' as $$
declare v int; v_day date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if auth.uid() is null then return false; end if;
  if (select coalesce(sum(least(count, 40)), 0) from public.ai_usage where day = v_day) >= 1500 then return false; end if;
  insert into public.ai_usage (user_id, day, count)
  values (auth.uid(), v_day, 1)
  on conflict (user_id, day) do update set count = least(public.ai_usage.count + 1, 41)
  returning count into v;
  return v <= 40;
end;
$$;

-- Photos only from this project's storage (any *.supabase.co would allow another project's files).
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
     and p_photo !~ ('^https://ubrabvsbvtkwktegbvhd\.supabase\.co/storage/v1/object/public/lost-found/' || auth.uid()::text || '/[A-Za-z0-9_-]+\.jpg$') then
    raise exception 'photo not allowed';
  end if;
  insert into public.lost_found (created_by, kind, category, title, details, place_text, happened_on, photo_url)
  values (auth.uid(), p_kind, p_category, trim(p_title), nullif(trim(coalesce(p_details, '')), ''),
          nullif(trim(coalesce(p_place, '')), ''), coalesce(p_date, (now() at time zone 'Asia/Kolkata')::date), p_photo)
  returning id into v;
  return v;
end;
$$;

alter table public.announcements drop constraint announcements_image_ours;
alter table public.announcements add constraint announcements_image_ours
  check (image_url is null or image_url ~ '^https://ubrabvsbvtkwktegbvhd\.supabase\.co/storage/v1/object/public/notice-images/([A-Za-z0-9_-]+/)*[A-Za-z0-9_-]+\.jpg$');
