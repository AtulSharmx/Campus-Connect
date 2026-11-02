-- 0006: admin and club-portal support.

-- Approving a club head's edit copies only the editable fields into the club. The club is then
-- marked as confirmed by its president, dated today (India time).
create function public.admin_apply_club_edit(p_edit uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.club_edits; c jsonb;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  select * into e from public.club_edits where id = p_edit and status = 'pending' for update;
  if e.id is null then raise exception 'this change was already reviewed'; end if;
  c := e.changes;

  update public.clubs set
    recruitment_status = coalesce((c ->> 'recruitment_status')::public.recruitment_status, recruitment_status),
    what_you_do = case when c ? 'what_you_do'
      then (select array_agg(x) from jsonb_array_elements_text(c -> 'what_you_do') as x where length(trim(x)) > 0)
      else what_you_do end,
    time_commitment = case when c ? 'time_commitment' then nullif(trim(c ->> 'time_commitment'), '') else time_commitment end,
    eligibility = case when c ? 'eligibility' then nullif(trim(c ->> 'eligibility'), '') else eligibility end,
    selection_process = case when c ? 'selection_process' then nullif(trim(c ->> 'selection_process'), '') else selection_process end,
    recruitment_note = case when c ? 'recruitment_note' then nullif(trim(c ->> 'recruitment_note'), '') else recruitment_note end,
    recruitment_last_date = case when c ? 'recruitment_last_date' then nullif(c ->> 'recruitment_last_date', '')::date else recruitment_last_date end,
    instagram_url = case when c ? 'instagram_url' then nullif(trim(c ->> 'instagram_url'), '') else instagram_url end,
    register_url = case when c ? 'register_url' then nullif(trim(c ->> 'register_url'), '') else register_url end,
    place_id = case when c ? 'place_id' then nullif(c ->> 'place_id', '')::uuid else place_id end,
    data_label = 'confirmed_by_president',
    data_checked_at = (now() at time zone 'Asia/Kolkata')::date
  where id = e.club_id;

  update public.club_edits
  set status = 'approved', reviewed_by = auth.uid(), reviewed_at = now(), reject_reason = null
  where id = p_edit;
end;
$$;

revoke all on function public.admin_apply_club_edit(uuid) from public, anon;
grant execute on function public.admin_apply_club_edit(uuid) to authenticated;

-- Notice images: public to read, max 1 MB, images only. Club heads and admins can upload.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('notice-images', 'notice-images', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy notice_images_upload on storage.objects for insert to authenticated
  with check (
    bucket_id = 'notice-images'
    and (public.is_admin() or exists (select 1 from public.club_admins where user_id = auth.uid()))
  );
create policy notice_images_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'notice-images' and public.is_admin());
