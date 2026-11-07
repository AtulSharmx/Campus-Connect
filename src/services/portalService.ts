// Club portal (club heads) and shared notice creation. RLS keeps club heads to their own club,
// and publish immediately without approval.
import { unwrap } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import type { Announcement, Club, ReviewStatus } from '@/types/database';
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
  /** Admins and club heads publish straight away. */
  publish: boolean;
};

export async function createNotice(d: NoticeDraft) {
  const uid = await myId();
  const image_url = d.imageUri ? await uploadNoticeImage(d.imageUri) : null;
  if (d.scope === 'club') {
    if (!d.clubId) throw new Error('Choose your club first.');
    const { error } = await supabase.rpc('create_club_notice', {
      p_club: d.clubId, p_title: d.title.trim(), p_body: d.body.trim(),
      p_image: image_url, p_date: d.eventDate, p_place: d.placeId,
    });
    if (error) throw new Error(error.message);
    return;
  }
  const { error } = await supabase.from('announcements').insert({
    scope: d.scope,
    club_id: null,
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
  publish_at?: string;
  club_id?: string | null;
};

export async function loadMySubmissions(): Promise<Submission[]> {
  const uid = await myId();
  const club = await loadMyClub();
  const [notices, edits] = await Promise.all([
    club ? supabase.from('announcements').select('id, title, status, reject_reason, created_at, publish_at, club_id').eq('club_id', club.id).eq('scope', 'club').then(unwrap) : Promise.resolve([]),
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

export async function loadMyClubNotice(id: string): Promise<Announcement | null> {
  const club = await loadMyClub();
  if (!club) return null;
  return supabase.from('announcements').select('*').eq('id', id).eq('club_id', club.id).eq('scope', 'club').maybeSingle().then(unwrap);
}

export async function editClubNotice(id: string, d: Pick<NoticeDraft, 'title' | 'body' | 'imageUri' | 'eventDate' | 'placeId'>, previousImage: string | null) {
  const image = d.imageUri && d.imageUri !== previousImage ? await uploadNoticeImage(d.imageUri) : d.imageUri;
  const { error } = await supabase.rpc('edit_club_notice', { p_notice: id, p_title: d.title.trim(), p_body: d.body.trim(), p_image: image, p_date: d.eventDate, p_place: d.placeId });
  if (error) throw new Error(error.message);
}

export async function deleteClubNotice(id: string) {
  const { error } = await supabase.rpc('delete_club_notice', { p_notice: id });
  if (error) throw new Error(error.message);
}
