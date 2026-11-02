// Club portal (club heads) and shared notice creation. RLS keeps club heads to their own club,
// always 'pending', never pinned; admins can publish directly.
import { unwrap } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import type { Club, ReviewStatus } from '@/types/database';
import { uploadNoticeImage } from './storageService';

async function myId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error('Your session has ended. Please log in again.');
  return id;
}

export async function loadMyClub(): Promise<Club | null> {
  const uid = await myId();
  const link = await supabase.from('club_admins').select('club_id').eq('user_id', uid).maybeSingle().then(unwrap);
  if (!link) return null;
  return supabase.from('clubs').select('*').eq('id', link.club_id).maybeSingle().then(unwrap);
}

/** Fields a club head may change. Everything goes to an admin for approval first. */
export type ClubChanges = Partial<
  Pick<Club, 'recruitment_status' | 'what_you_do' | 'time_commitment' | 'eligibility' | 'selection_process'
    | 'recruitment_note' | 'recruitment_last_date' | 'instagram_url' | 'register_url' | 'place_id'>
>;

export async function submitClubEdit(clubId: string, changes: ClubChanges) {
  const uid = await myId();
  const { error } = await supabase.from('club_edits').insert({ club_id: clubId, changes, submitted_by: uid });
  if (error) throw new Error(error.message);
}

export type NoticeDraft = {
  scope: 'club' | 'university';
  clubId: string | null;
  title: string;
  body: string;
  imageUri: string | null; // local file; uploaded here
  eventDate: string | null;
  placeId: string | null;
  pinned?: boolean;
  /** Admins publish straight away; club heads always send for approval. */
  publish: boolean;
};

export async function createNotice(d: NoticeDraft) {
  const uid = await myId();
  const image_url = d.imageUri ? await uploadNoticeImage(d.imageUri) : null;
  const { error } = await supabase.from('announcements').insert({
    scope: d.scope,
    club_id: d.scope === 'club' ? d.clubId : null,
    title: d.title.trim(),
    body: d.body.trim(),
    image_url,
    event_date: d.eventDate,
    place_id: d.placeId,
    is_pinned: d.publish && !!d.pinned,
    status: d.publish ? 'approved' : 'pending',
    approved_by: d.publish ? uid : null,
    created_by: uid,
  });
  if (error) throw new Error(error.message);
}

export type Submission = {
  id: string;
  kind: 'notice' | 'club_edit';
  title: string;
  status: ReviewStatus;
  reject_reason: string | null;
  created_at: string;
};

export async function loadMySubmissions(): Promise<Submission[]> {
  const uid = await myId();
  const [notices, edits] = await Promise.all([
    supabase.from('announcements').select('id, title, status, reject_reason, created_at').eq('created_by', uid).then(unwrap),
    supabase.from('club_edits').select('id, status, reject_reason, created_at').eq('submitted_by', uid).then(unwrap),
  ]);
  return [
    ...notices.map((n) => ({ ...n, kind: 'notice' as const })),
    ...edits.map((e) => ({ ...e, kind: 'club_edit' as const, title: 'Club details update' })),
  ].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** Places for pickers (published, plus samples while the sample switch is on). */
export async function loadPlaceOptions() {
  return supabase.from('places').select('id, name, block').order('name').then(unwrap);
}
