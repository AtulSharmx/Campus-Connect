-- 0004: names of a club's events this year (from club presidents' form answers).
alter table public.clubs
  add column events text[] check (events is null or cardinality(events) <= 6);

-- Same view as 0002, with events added at the end.
create or replace view public.clubs_public with (security_invoker = true) as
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
  cc.president_name, cc.faculty_coordinator,
  c.events
from public.clubs c
left join public.club_contacts cc on cc.club_id = c.id
where c.is_published;
