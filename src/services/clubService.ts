import { shortDate } from '@/lib/dates';
import { unwrap } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import type { ClubPublic, Place } from '@/types/database';
import { NOTICE_FIELDS, type NoticeItem } from './homeService';

export type ClubList = { clubs: ClubPublic[]; following: Set<string> };

export async function loadClubs(): Promise<ClubList> {
  const [clubs, follows] = await Promise.all([
    supabase.from('clubs_public').select('*').order('name').then(unwrap),
    supabase.from('club_follows').select('club_id').then(unwrap),
  ]);
  return { clubs, following: new Set(follows.map((f) => f.club_id)) };
}

export type ClubPlace = Pick<Place, 'id' | 'name' | 'block' | 'floor' | 'room'>;
export type ClubDetail = { club: ClubPublic; following: boolean; place: ClubPlace | null; notices: NoticeItem[] };

export async function loadClub(id: string): Promise<ClubDetail | null> {
  const [club, follow, notices] = await Promise.all([
    supabase.from('clubs_public').select('*').eq('id', id).maybeSingle().then(unwrap),
    supabase.from('club_follows').select('club_id').eq('club_id', id).maybeSingle().then(unwrap),
    supabase
      .from('announcements')
      .select(NOTICE_FIELDS)
      .eq('club_id', id)
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(10)
      .then(unwrap),
  ]);
  if (!club) return null;

  const place = club.place_id
    ? await supabase.from('places').select('id, name, block, floor, room').eq('id', club.place_id).maybeSingle().then(unwrap)
    : null;

  return {
    club,
    following: !!follow,
    place,
    notices: notices.map((n) => ({ ...n, source: club.name, followed: !!follow })),
  };
}

export async function setFollow(clubId: string, follow: boolean) {
  const res = follow
    ? await supabase.from('club_follows').insert({ club_id: clubId })
    : await supabase.from('club_follows').delete().eq('club_id', clubId);
  // Following twice (e.g. a double tap) is not an error.
  if (res.error && res.error.code !== '23505') throw new Error(res.error.message);
}

export async function suggestClub(text: string) {
  const { error } = await supabase.from('club_suggestions').insert({ text: text.trim() });
  if (error) throw new Error(error.message);
}

/** Almost nothing known yet: shown as a muted "Details coming soon" card. */
export const isSparse = (c: ClubPublic) => !c.short_description && !c.time_commitment && !c.selection_process;

export function sourceLabel(c: ClubPublic): { text: string; confirmed: boolean } {
  if (c.data_label === 'confirmed_by_president') {
    const when = c.data_checked_at ? ` on ${shortDate(c.data_checked_at)} ${c.data_checked_at.slice(0, 4)}` : '';
    return { text: `Confirmed by the club president${when}`, confirmed: true };
  }
  if (c.data_label === 'university_list') {
    return { text: "From the university's club list, not yet confirmed by the club", confirmed: false };
  }
  return { text: 'Info coming', confirmed: false };
}

export const placeLine = (p: ClubPlace) =>
  [p.block, p.floor, p.room && `Room ${p.room}`].filter(Boolean).join(', ') || p.name;
