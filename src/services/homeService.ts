import { addDays, todayIST } from '@/lib/dates';
import { unwrap } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import type { Announcement, ClubPublic } from '@/types/database';
import { loadMostAsked } from './askService';

export const NOTICE_FIELDS = 'id, scope, club_id, title, body, image_url, place_id, event_date, is_pinned, created_at';

export type NoticeItem = Pick<
  Announcement,
  'id' | 'scope' | 'club_id' | 'title' | 'body' | 'image_url' | 'place_id' | 'event_date' | 'is_pinned' | 'created_at'
> & { source: string; followed: boolean };

export type HomeData = {
  events: NoticeItem[];
  pinned: NoticeItem[];
  recruiting: ClubPublic[];
  latest: NoticeItem[];
  /** Most asked Ask Me questions, shown as chips. */
  asked: string[];
  following: Set<string>;
};

// Events and pinned notices show as swipeable cards on Home, so they can hold more.
const LIMITS = { events: 10, pinned: 10, recruiting: 6, latest: 3 } as const;
const OPEN_FOR_JOINING = ['recruiting_now', 'open_all_year'] as const;

export async function loadHome(): Promise<HomeData> {
  const today = todayIST();
  const approved = () => supabase.from('announcements').select(NOTICE_FIELDS).eq('status', 'approved');

  const [clubs, follows, events, pinned, recent, asked] = await Promise.all([
    supabase.from('clubs_public').select('*').then(unwrap),
    supabase.from('club_follows').select('club_id').then(unwrap),
    approved().gte('event_date', today).lte('event_date', addDays(today, 7)).order('event_date').limit(LIMITS.events).then(unwrap),
    approved().eq('is_pinned', true).order('created_at', { ascending: false }).limit(LIMITS.pinned).then(unwrap),
    // Fetch a few extra so notices from followed clubs can move to the top.
    approved().order('created_at', { ascending: false }).limit(15).then(unwrap),
    loadMostAsked(),
  ]);

  const clubName = new Map(clubs.map((c) => [c.id, c.name]));
  const followed = new Set(follows.map((f) => f.club_id));
  const withSource = (rows: typeof recent): NoticeItem[] =>
    rows.map((n) => ({
      ...n,
      source: n.scope === 'university' ? 'University' : (n.club_id && clubName.get(n.club_id)) || 'Club',
      followed: !!n.club_id && followed.has(n.club_id),
    }));

  const recruiting = clubs
    .filter((c) => (OPEN_FOR_JOINING as readonly string[]).includes(c.recruitment_status))
    .sort((a, b) => {
      // Actively recruiting first, then by closing date (soonest first), open-all-year last.
      if (a.recruitment_status !== b.recruitment_status) return a.recruitment_status === 'recruiting_now' ? -1 : 1;
      return (a.recruitment_last_date ?? '9999').localeCompare(b.recruitment_last_date ?? '9999');
    })
    .slice(0, LIMITS.recruiting);

  const latest = withSource(recent)
    .sort((a, b) => Number(b.followed) - Number(a.followed)) // stable: keeps newest-first within each group
    .slice(0, LIMITS.latest);

  return { events: withSource(events), pinned: withSource(pinned), recruiting, latest, asked, following: followed };
}
