import { addDays, todayIST } from '@/lib/dates';
import { unwrap } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import type { Place } from '@/types/database';
import { NOTICE_FIELDS, type NoticeItem } from './homeService';

export type NoticePlace = Pick<Place, 'id' | 'name' | 'block' | 'floor' | 'room'>;

const FRESH_DAYS = 7; // a followed club's notice counts as "new" for this long

async function sourceMaps() {
  const [clubs, follows] = await Promise.all([
    supabase.from('clubs_public').select('id, name').then(unwrap),
    supabase.from('club_follows').select('club_id').then(unwrap),
  ]);
  return { clubName: new Map(clubs.map((c) => [c.id, c.name])), followed: new Set(follows.map((f) => f.club_id)) };
}

/** All approved notices. New notices from followed clubs come first, then everything newest first. */
export async function loadNotices(): Promise<NoticeItem[]> {
  const [rows, { clubName, followed }] = await Promise.all([
    supabase
      .from('announcements')
      .select(NOTICE_FIELDS)
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(100)
      .then(unwrap),
    sourceMaps(),
  ]);
  const freshSince = addDays(todayIST(), -FRESH_DAYS);
  const items = rows.map((n) => ({
    ...n,
    source: n.scope === 'university' ? 'University' : (n.club_id && clubName.get(n.club_id)) || 'Club',
    followed: !!n.club_id && followed.has(n.club_id),
  }));
  const boosted = (n: NoticeItem) => n.followed && n.created_at.slice(0, 10) >= freshSince;
  return items.sort((a, b) => Number(boosted(b)) - Number(boosted(a))); // stable: keeps newest first
}

export type NoticeDetail = NoticeItem & { place: NoticePlace | null };

export async function loadNotice(id: string): Promise<NoticeDetail | null> {
  const [row, { clubName, followed }] = await Promise.all([
    supabase.from('announcements').select(NOTICE_FIELDS).eq('id', id).eq('status', 'approved').maybeSingle().then(unwrap),
    sourceMaps(),
  ]);
  if (!row) return null;
  const place = row.place_id
    ? await supabase.from('places').select('id, name, block, floor, room').eq('id', row.place_id).maybeSingle().then(unwrap)
    : null;
  return {
    ...row,
    source: row.scope === 'university' ? 'University' : (row.club_id && clubName.get(row.club_id)) || 'Club',
    followed: !!row.club_id && followed.has(row.club_id),
    place,
  };
}
