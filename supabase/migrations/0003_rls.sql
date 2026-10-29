-- 0003: privileges + row level security on every table.
-- Start from zero: Supabase grants everything to anon/authenticated by default.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

alter table public.app_settings enable row level security;
alter table public.places enable row level security;
alter table public.profiles enable row level security;
alter table public.clubs enable row level security;
alter table public.club_contacts enable row level security;
alter table public.club_admins enable row level security;
alter table public.club_follows enable row level security;
alter table public.announcements enable row level security;
alter table public.club_edits enable row level security;
alter table public.club_suggestions enable row level security;
alter table public.faq_cards enable row level security;
alter table public.faq_aliases enable row level security;
alter table public.unanswered_questions enable row level security;

-- Functions callable by signed-in users (each checks its own permissions).
grant execute on function public.is_admin(), public.heads_club(uuid), public.show_samples() to authenticated;
grant execute on function public.show_samples(), public.is_admin() to anon; -- used inside the places policy
grant execute on function public.admin_list_users(), public.admin_set_role(uuid, public.user_role),
  public.admin_link_club_head(uuid, text), public.report_unanswered(text) to authenticated;

-- app_settings
grant select, update on public.app_settings to authenticated;
create policy app_settings_read on public.app_settings for select to authenticated using (true);
create policy app_settings_admin on public.app_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- places: published places are public campus info (anon can read them for the signup block picker)
grant select on public.places to anon;
grant select, insert, update, delete on public.places to authenticated;
create policy places_read on public.places for select to anon, authenticated
  using (is_published or (is_sample and public.show_samples()) or public.is_admin());
create policy places_admin_insert on public.places for insert to authenticated with check (public.is_admin());
create policy places_admin_update on public.places for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy places_admin_delete on public.places for delete to authenticated using (public.is_admin());

-- profiles: a user sees and edits only their own row. reg_no, phone and role are not
-- updatable by the user (column grants). Admins use admin_* RPCs, which never return phone/reg_no.
grant select on public.profiles to authenticated;
grant update (full_name, course, year, block_place_id) on public.profiles to authenticated;
create policy profiles_own_read on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_own_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- clubs: club heads do not write here directly; their edits go to club_edits.
grant select, insert, update, delete on public.clubs to authenticated;
create policy clubs_read on public.clubs for select to authenticated
  using (is_published or public.is_admin() or public.heads_club(id));
create policy clubs_admin_insert on public.clubs for insert to authenticated with check (public.is_admin());
create policy clubs_admin_update on public.clubs for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy clubs_admin_delete on public.clubs for delete to authenticated using (public.is_admin());

grant select on public.clubs_public to authenticated;

-- club_contacts: visible to students only when the club opts in.
grant select, insert, update, delete on public.club_contacts to authenticated;
create policy club_contacts_read on public.club_contacts for select to authenticated
  using (
    public.is_admin() or public.heads_club(club_id)
    or exists (select 1 from public.clubs c where c.id = club_id and c.is_published and c.show_president)
  );
create policy club_contacts_admin_insert on public.club_contacts for insert to authenticated with check (public.is_admin());
create policy club_contacts_admin_update on public.club_contacts for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy club_contacts_admin_delete on public.club_contacts for delete to authenticated using (public.is_admin());

-- club_admins: written only through admin_link_club_head / admin_set_role.
grant select on public.club_admins to authenticated;
create policy club_admins_read on public.club_admins for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- club_follows: own rows only
grant select, insert, delete on public.club_follows to authenticated;
create policy follows_read on public.club_follows for select to authenticated using (user_id = auth.uid());
create policy follows_insert on public.club_follows for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.clubs c where c.id = club_id and c.is_published));
create policy follows_delete on public.club_follows for delete to authenticated using (user_id = auth.uid());

-- announcements
grant select, insert, update, delete on public.announcements to authenticated;
create policy announcements_read on public.announcements for select to authenticated
  using (
    (
      status = 'approved'
      and (expires_at is null or expires_at > now())
      and (scope = 'university' or exists (select 1 from public.clubs c where c.id = club_id and c.is_published))
    )
    or created_by = auth.uid()
    or public.is_admin()
  );
-- club_head: own club only, always pending, never pinned or pre-approved.
create policy announcements_insert on public.announcements for insert to authenticated
  with check (
    public.is_admin()
    or (
      scope = 'club' and public.heads_club(club_id) and status = 'pending'
      and created_by = auth.uid() and not is_pinned and approved_by is null and reject_reason is null
    )
  );
create policy announcements_admin_update on public.announcements for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy announcements_admin_delete on public.announcements for delete to authenticated using (public.is_admin());

-- club_edits
grant select, insert, update on public.club_edits to authenticated;
create policy club_edits_read on public.club_edits for select to authenticated
  using (submitted_by = auth.uid() or public.is_admin());
create policy club_edits_insert on public.club_edits for insert to authenticated
  with check (
    public.heads_club(club_id) and status = 'pending' and submitted_by = auth.uid()
    and reviewed_by is null and reject_reason is null
  );
create policy club_edits_admin_update on public.club_edits for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- club_suggestions: anyone signed in can add; only admin reads
grant select, insert, update, delete on public.club_suggestions to authenticated;
create policy club_suggestions_insert on public.club_suggestions for insert to authenticated with check (status = 'new');
create policy club_suggestions_admin_read on public.club_suggestions for select to authenticated using (public.is_admin());
create policy club_suggestions_admin_update on public.club_suggestions for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy club_suggestions_admin_delete on public.club_suggestions for delete to authenticated using (public.is_admin());

-- faq_cards / faq_aliases
grant select, insert, update, delete on public.faq_cards, public.faq_aliases to authenticated;
create policy faq_read on public.faq_cards for select to authenticated
  using (is_published or (is_sample and public.show_samples()) or public.is_admin());
create policy faq_admin_insert on public.faq_cards for insert to authenticated with check (public.is_admin());
create policy faq_admin_update on public.faq_cards for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy faq_admin_delete on public.faq_cards for delete to authenticated using (public.is_admin());

-- An alias is visible when its card is visible (the subquery is itself filtered by faq_read).
create policy faq_alias_read on public.faq_aliases for select to authenticated
  using (exists (select 1 from public.faq_cards f where f.id = faq_id));
create policy faq_alias_admin_insert on public.faq_aliases for insert to authenticated with check (public.is_admin());
create policy faq_alias_admin_update on public.faq_aliases for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy faq_alias_admin_delete on public.faq_aliases for delete to authenticated using (public.is_admin());

-- unanswered_questions: inserted only via report_unanswered(); admin reviews
grant select, update, delete on public.unanswered_questions to authenticated;
create policy unanswered_admin_read on public.unanswered_questions for select to authenticated using (public.is_admin());
create policy unanswered_admin_update on public.unanswered_questions for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy unanswered_admin_delete on public.unanswered_questions for delete to authenticated using (public.is_admin());
