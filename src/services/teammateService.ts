import { supabase } from '@/lib/supabase';
import type { TeammatePost } from '@/types/database';

function result<T>(r: { data: T | null; error: { message: string; code?: string } | null }): T {
  if (r.error) throw new Error(r.error.code === 'P0001' ? r.error.message : 'Could not complete this action. Check your connection and try again.');
  return r.data as T;
}
export const loadTeammates = async (mine = false) => supabase.rpc('list_teammate_posts', { p_mine: mine }).then(result);
export const loadTeammate = async (id: string): Promise<TeammatePost | null> => supabase.rpc('get_teammate_post', { p_id: id }).then(result<TeammatePost | null>);
export const loadTeammateRequests = async (post?: string) => supabase.rpc('my_teammate_requests', { p_post: post ?? null }).then(result);
export const loadTeammateNotifications = async () => supabase.rpc('my_teammate_notifications').then(result);
export type TeammateDraft = Pick<TeammatePost, 'kind' | 'title' | 'details' | 'setting' | 'location' | 'skills' | 'slots' | 'event_date'>;
export const saveTeammate = async (d: TeammateDraft, id: string | null = null) => supabase.rpc('save_teammate_post', {
  p_id: id, p_kind: d.kind, p_title: d.title.trim(), p_details: d.details.trim(), p_setting: d.setting,
  p_location: d.location.trim(), p_skills: d.skills.trim(), p_slots: d.slots, p_date: d.event_date,
}).then(result);
export const requestTeammate = async (post: string, message: string, contact: string, consent: boolean) =>
  supabase.rpc('request_teammate', { p_post: post, p_message: message.trim(), p_contact: contact.trim(), p_consent: consent }).then(result);
export const respondTeammate = async (id: string, accept: boolean, contact = '', consent = false) =>
  supabase.rpc('respond_teammate', { p_request: id, p_accept: accept, p_contact: contact.trim() || null, p_consent: consent }).then(result);
export const withdrawTeammate = async (id: string) => supabase.rpc('withdraw_teammate', { p_request: id }).then(result);
export const manageTeammate = async (id: string, action: 'close' | 'reopen' | 'delete') => supabase.rpc('manage_teammate_post', { p_post: id, p_action: action }).then(result);
export const reportTeammate = async (id: string, reason: string) => supabase.rpc('report_teammate_post', { p_post: id, p_reason: reason.trim() }).then(result);
export const loadAdminTeammates = async () => supabase.rpc('admin_teammate_posts').then(result);
export const moderateTeammate = async (id: string, action: 'hide' | 'show' | 'dismiss') => supabase.rpc('admin_moderate_teammate', { p_post: id, p_action: action }).then(result);
