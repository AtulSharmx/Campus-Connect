// Admin panel data. Every write here is allowed only for admins by RLS or by the admin_* functions.
import { unwrap } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import type { Announcement, Club, ClubContact, ClubEdit, FaqCard, Place, QuestionStatus, UserRole } from '@/types/database';
import { uploadNoticeImage } from './storageService';

const fail = (error: { message: string } | null) => {
  if (error) throw new Error(error.message);
};

async function clubNames() {
  const rows = await supabase.from('clubs').select('id, name').then(unwrap);
  return new Map(rows.map((r) => [r.id, r.name]));
}

/* ---------- dashboard ---------- */
export async function loadAdminHome() {
  const count = async (q: PromiseLike<{ count: number | null; error: { message: string } | null }>) => {
    const r = await q;
    fail(r.error);
    return r.count ?? 0;
  };
  const head = { count: 'exact' as const, head: true };
  const [notices, edits, questions, suggestions, settings, polls, clubs, places, faqs, live, users, feedback, lostFound] = await Promise.all([
    count(supabase.from('announcements').select('id', head).eq('status', 'pending')),
    count(supabase.from('club_edits').select('id', head).eq('status', 'pending')),
    count(supabase.from('unanswered_questions').select('id', head).eq('status', 'new')),
    count(supabase.from('club_suggestions').select('id', head).eq('status', 'new')),
    supabase.from('app_settings').select('show_sample_data').maybeSingle().then(unwrap),
    supabase.rpc('admin_list_polls').then(unwrap),
    count(supabase.from('clubs').select('id', head).eq('is_published', true)),
    count(supabase.from('places').select('id', head).eq('is_published', true).eq('is_sample', false)),
    count(supabase.from('faq_cards').select('id', head).eq('is_published', true).eq('is_sample', false)),
    count(supabase.from('announcements').select('id', head).eq('status', 'approved')),
    supabase.rpc('admin_list_users').then(unwrap),
    supabase.rpc('admin_list_feedback').then(unwrap),
    supabase.rpc('admin_list_lost_found').then(unwrap),
  ]);
  return {
    pending: notices + edits,
    inbox: questions + suggestions,
    reportedPolls: polls.filter((p) => p.open_reports > 0).length,
    showSamples: !!settings?.show_sample_data,
    clubs,
    places,
    answers: faqs,
    liveNotices: live,
    users: users.filter((u) => u.role === 'student').length,
    clubHeads: users.filter((u) => u.role === 'club_head').length,
    activePolls: polls.filter((p) => !p.is_hidden && new Date(p.closes_at) > new Date()).length,
    newFeedback: feedback.filter((f) => f.status === 'received').length,
    reportedLostFound: lostFound.filter((i) => i.reports > 0 && i.status !== 'resolved').length,
  };
}

export async function setShowSamples(on: boolean) {
  fail((await supabase.from('app_settings').update({ show_sample_data: on }).eq('id', true)).error);
}

/* ---------- approval queue ---------- */
export type QueueNotice = Announcement & { source: string };
export type QueueEdit = ClubEdit & { clubName: string; current: Club | null };

export async function loadQueue(): Promise<{ notices: QueueNotice[]; edits: QueueEdit[] }> {
  const [names, notices, edits] = await Promise.all([
    clubNames(),
    supabase.from('announcements').select('*').eq('status', 'pending').order('created_at').then(unwrap),
    supabase.from('club_edits').select('*').eq('status', 'pending').order('created_at').then(unwrap),
  ]);
  const clubIds = [...new Set(edits.map((e) => e.club_id))];
  const clubs = clubIds.length ? await supabase.from('clubs').select('*').in('id', clubIds).then(unwrap) : [];
  return {
    notices: notices.map((n) => ({ ...n, source: n.club_id ? names.get(n.club_id) ?? 'Club' : 'University' })),
    edits: edits.map((e) => ({ ...e, clubName: names.get(e.club_id) ?? 'Club', current: clubs.find((c) => c.id === e.club_id) ?? null })),
  };
}

async function myId() {
  return (await supabase.auth.getSession()).data.session?.user.id ?? null;
}

export async function reviewNotice(id: string, approve: boolean, reason?: string) {
  const patch = approve
    ? { status: 'approved' as const, approved_by: await myId(), reject_reason: null }
    : { status: 'rejected' as const, reject_reason: reason?.trim() || null };
  fail((await supabase.from('announcements').update(patch).eq('id', id)).error);
}

export async function reviewClubEdit(id: string, approve: boolean, reason?: string) {
  if (approve) {
    fail((await supabase.rpc('admin_apply_club_edit', { p_edit: id })).error);
    return;
  }
  fail((await supabase.from('club_edits').update({
    status: 'rejected', reject_reason: reason?.trim() || null, reviewed_by: await myId(), reviewed_at: new Date().toISOString(),
  }).eq('id', id)).error);
}

/* ---------- notices ---------- */
export async function loadAllNotices(): Promise<QueueNotice[]> {
  const [names, rows] = await Promise.all([
    clubNames(),
    supabase.from('announcements').select('*').order('created_at', { ascending: false }).limit(200).then(unwrap),
  ]);
  return rows.map((n) => ({ ...n, source: n.club_id ? names.get(n.club_id) ?? 'Club' : 'University' }));
}

export async function setPinned(id: string, pinned: boolean) {
  fail((await supabase.from('announcements').update({ is_pinned: pinned }).eq('id', id)).error);
}

export async function loadAdminNotice(id: string): Promise<Announcement | null> {
  return supabase.from('announcements').select('*').eq('id', id).maybeSingle().then(unwrap);
}

/** Editing content preserves the author, source and review status. RLS allows only admins. */
export async function updateNotice(id: string, fields: {
  title: string; body: string; imageUri: string | null; eventDate: string | null; placeId: string | null; pinned: boolean;
}, previousImage: string | null) {
  const imageUrl = fields.imageUri && fields.imageUri !== previousImage
    ? await uploadNoticeImage(fields.imageUri) : fields.imageUri;
  const result = await supabase.from('announcements').update({
    title: fields.title.trim(), body: fields.body.trim(), image_url: imageUrl,
    event_date: fields.eventDate, place_id: fields.placeId, is_pinned: fields.pinned,
  }).eq('id', id).select('id').single();
  fail(result.error);
}

export async function deleteNotice(id: string) {
  fail((await supabase.from('announcements').delete().eq('id', id)).error);
}

/* ---------- clubs ---------- */
export async function loadAdminClubs(): Promise<Club[]> {
  return supabase.from('clubs').select('*').order('name').then(unwrap);
}

export type AdminClub = { club: Club; contact: ClubContact | null; heads: string[] };

export async function loadAdminClub(id: string): Promise<AdminClub | null> {
  const [club, contact, links, users] = await Promise.all([
    supabase.from('clubs').select('*').eq('id', id).maybeSingle().then(unwrap),
    supabase.from('club_contacts').select('*').eq('club_id', id).maybeSingle().then(unwrap),
    supabase.from('club_admins').select('user_id').eq('club_id', id).then(unwrap),
    supabase.rpc('admin_list_users').then(unwrap),
  ]);
  if (!club) return null;
  const heads = links.map((l) => users.find((u) => u.id === l.user_id)?.full_name ?? 'Unknown user');
  return { club, contact, heads };
}

export type ClubForm = Omit<Club, 'id' | 'created_at'>;

export async function saveClub(id: string | null, fields: ClubForm, contact: Omit<ClubContact, 'club_id'>): Promise<string> {
  let clubId = id;
  if (clubId) {
    fail((await supabase.from('clubs').update(fields).eq('id', clubId)).error);
  } else {
    const row = await supabase.from('clubs').insert(fields).select('id').single().then(unwrap);
    clubId = row.id;
  }
  fail((await supabase.from('club_contacts').upsert({ club_id: clubId, ...contact })).error);
  return clubId;
}

/* ---------- places ---------- */
export async function loadAdminPlaces(): Promise<Place[]> {
  return supabase.from('places').select('*').order('category').order('name').then(unwrap);
}

export async function loadAdminPlace(id: string): Promise<Place | null> {
  return supabase.from('places').select('*').eq('id', id).maybeSingle().then(unwrap);
}

export type PlaceForm = Omit<Place, 'id' | 'created_at'>;

export async function savePlace(id: string | null, fields: PlaceForm) {
  fail((id ? await supabase.from('places').update(fields).eq('id', id) : await supabase.from('places').insert(fields)).error);
}

export async function deletePlace(id: string) {
  fail((await supabase.from('places').delete().eq('id', id)).error);
}

/* ---------- FAQ ---------- */
export async function loadFaqs(): Promise<FaqCard[]> {
  return supabase.from('faq_cards').select('*').order('category').order('question_en').then(unwrap);
}

export async function loadFaq(id: string): Promise<{ card: FaqCard; aliases: string[] } | null> {
  const [card, aliases] = await Promise.all([
    supabase.from('faq_cards').select('*').eq('id', id).maybeSingle().then(unwrap),
    supabase.from('faq_aliases').select('text').eq('faq_id', id).then(unwrap),
  ]);
  return card ? { card, aliases: aliases.map((a) => a.text) } : null;
}

export type FaqForm = Omit<FaqCard, 'id' | 'created_at'>;

/** Saves the card and replaces its aliases. If it came from an unanswered question, marks that answered. */
export async function saveFaq(id: string | null, fields: FaqForm, aliases: string[], fromQuestionId?: string) {
  let faqId = id;
  if (faqId) {
    fail((await supabase.from('faq_cards').update(fields).eq('id', faqId)).error);
    fail((await supabase.from('faq_aliases').delete().eq('faq_id', faqId)).error);
  } else {
    faqId = (await supabase.from('faq_cards').insert(fields).select('id').single().then(unwrap)).id;
  }
  const clean = [...new Set(aliases.map((a) => a.trim()).filter(Boolean))];
  if (clean.length) fail((await supabase.from('faq_aliases').insert(clean.map((text) => ({ faq_id: faqId!, text })))).error);
  if (fromQuestionId) await setQuestionStatus(fromQuestionId, 'answered');
}

export async function deleteFaq(id: string) {
  fail((await supabase.from('faq_cards').delete().eq('id', id)).error);
}

/* ---------- inbox ---------- */
export async function loadInbox() {
  const [questions, suggestions] = await Promise.all([
    supabase.from('unanswered_questions').select('*').eq('status', 'new').order('times_asked', { ascending: false }).then(unwrap),
    supabase.from('club_suggestions').select('*').eq('status', 'new').order('created_at', { ascending: false }).then(unwrap),
  ]);
  return { questions, suggestions };
}

export async function setQuestionStatus(id: string, status: QuestionStatus) {
  fail((await supabase.from('unanswered_questions').update({ status }).eq('id', id)).error);
}

export async function setSuggestionStatus(id: string, status: QuestionStatus) {
  fail((await supabase.from('club_suggestions').update({ status }).eq('id', id)).error);
}

/* ---------- users ---------- */
export async function loadUsers() {
  return supabase.rpc('admin_list_users').then(unwrap);
}

export async function setUserRole(userId: string, role: UserRole) {
  const { error } = await supabase.rpc('admin_set_role', { p_user: userId, p_role: role });
  if (error) throw new Error(/own role/i.test(error.message) ? 'You cannot change your own role.' : error.message);
}
