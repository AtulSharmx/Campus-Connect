// Campus Voice, Lost & Found and "I'm going". Every call is a database function, so senders,
// posters and claimants stay private (first names only where a handover needs it).
import { unwrap } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import type { FeedbackCategory, FeedbackStatus, LfCategory } from '@/types/database';
import { uploadNoticeImage } from './storageService';

/* ---------- Campus Voice */
export const FEEDBACK_CATEGORIES: { value: FeedbackCategory; label: string }[] = [
  { value: 'facilities', label: 'Facilities and buildings' },
  { value: 'canteen', label: 'Canteen and food' },
  { value: 'events', label: 'Events and clubs' },
  { value: 'academics', label: 'Classes and academics' },
  { value: 'safety', label: 'Safety' },
  { value: 'app', label: 'This app' },
  { value: 'other', label: 'Something else' },
];
export const FEEDBACK_STATUS: Record<FeedbackStatus, { label: string; tone: 'neutral' | 'info' | 'success' | 'warning' }> = {
  received: { label: 'Received', tone: 'neutral' },
  seen: { label: 'Seen by the team', tone: 'info' },
  forwarded: { label: 'Passed to the university', tone: 'warning' },
  done: { label: 'Done', tone: 'success' },
  hidden: { label: 'Hidden', tone: 'neutral' },
};

export const loadMyFeedback = async () => supabase.rpc('my_feedback').then(unwrap);
export async function sendFeedback(category: FeedbackCategory, body: string) {
  await supabase.rpc('send_feedback', { p_category: category, p_body: body.trim() }).then(unwrap);
}
export const loadAdminFeedback = async () => supabase.rpc('admin_list_feedback').then(unwrap);
export async function updateFeedback(id: string, status: FeedbackStatus, reply: string) {
  await supabase.rpc('admin_update_feedback', { p_id: id, p_status: status, p_reply: reply }).then(unwrap);
}

/* ---------- Lost & Found */
export const LF_CATEGORIES: { value: LfCategory; label: string; icon: 'credit-card' | 'briefcase' | 'smartphone' | 'headphones' | 'droplet' | 'key' | 'shopping-bag' | 'book' | 'box' }[] = [
  { value: 'id_card', label: 'ID card', icon: 'credit-card' },
  { value: 'wallet', label: 'Wallet', icon: 'briefcase' },
  { value: 'phone', label: 'Phone', icon: 'smartphone' },
  { value: 'earphones', label: 'Earphones', icon: 'headphones' },
  { value: 'bottle', label: 'Bottle', icon: 'droplet' },
  { value: 'keys', label: 'Keys', icon: 'key' },
  { value: 'bag', label: 'Bag', icon: 'shopping-bag' },
  { value: 'books', label: 'Books and notes', icon: 'book' },
  { value: 'other', label: 'Something else', icon: 'box' },
];
export const lfCategory = (c: LfCategory) => LF_CATEGORIES.find((x) => x.value === c)!;
/** Photos of these would show names, numbers or faces. The database refuses them too. */
export const NO_PHOTO: LfCategory[] = ['id_card', 'wallet'];
/** Where students meet to hand an item over. */
export const HANDOVER_PLACE = 'the Student Section (E Block, room 201)';

export const loadLostFound = async () => supabase.rpc('list_lost_found').then(unwrap);

export type NewLfItem = { kind: 'lost' | 'found'; category: LfCategory; title: string; details: string; place: string; date: string | null; photoUri: string | null };
export async function postLostFound(item: NewLfItem, userId: string): Promise<string> {
  const photo = item.photoUri && !NO_PHOTO.includes(item.category) ? await uploadNoticeImage(item.photoUri, 'lost-found', userId) : null;
  return supabase
    .rpc('post_lost_found', {
      p_kind: item.kind, p_category: item.category, p_title: item.title.trim(), p_details: item.details.trim(),
      p_place: item.place.trim(), p_date: item.date, p_photo: photo,
    })
    .then(unwrap);
}
export async function claimLostFound(itemId: string, message: string) {
  await supabase.rpc('claim_lost_found', { p_item: itemId, p_message: message.trim() }).then(unwrap);
}
export const loadClaims = async (itemId: string) => supabase.rpc('lost_found_claims_for', { p_item: itemId }).then(unwrap);
export const loadMatch = async (itemId: string) => supabase.rpc('lost_found_my_match', { p_item: itemId }).then(unwrap);
export async function respondClaim(claimId: string, accept: boolean) {
  await supabase.rpc('respond_lost_found_claim', { p_claim: claimId, p_accept: accept }).then(unwrap);
}
export async function closeLostFound(itemId: string) {
  await supabase.rpc('close_lost_found', { p_item: itemId }).then(unwrap);
}
export async function reportLostFound(itemId: string) {
  await supabase.rpc('report_lost_found', { p_item: itemId }).then(unwrap);
}
export const loadAdminLostFound = async () => supabase.rpc('admin_list_lost_found').then(unwrap);
export async function setLostFoundStatus(itemId: string, status: 'open' | 'resolved' | 'hidden') {
  await supabase.rpc('admin_set_lost_found_status', { p_item: itemId, p_status: status }).then(unwrap);
}

/* ---------- I'm going */
export async function loadGoing(noticeId: string) {
  const rows = await supabase.rpc('event_going_info', { p_notice: noticeId }).then(unwrap);
  return rows[0] ?? { going: 0, mine: false };
}
export async function setGoing(noticeId: string, going: boolean) {
  await supabase.rpc('set_event_going', { p_notice: noticeId, p_going: going }).then(unwrap);
}

/** Messages written by the database for students are shown as they are. */
export function communityError(e: unknown, fallback: string): string {
  const msg = e instanceof Error ? e.message : '';
  return /^(You can|Photos of|This item|This is not)/.test(msg) ? msg : fallback;
}
