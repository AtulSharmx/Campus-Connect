import { unwrap } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import type { ReportReason } from '@/features/polls/pollRules';
import type { PollAction } from '@/types/database';

// Every poll call goes through a database function, so creators and voters stay private.

export const loadPolls = async () => supabase.rpc('list_polls').then(unwrap);

export type NewPoll = { question: string; description: string; options: string[]; hours: number; showName: boolean };

export async function createPoll(p: NewPoll): Promise<string> {
  return supabase
    .rpc('create_poll', {
      p_question: p.question.trim(),
      p_description: p.description.trim(),
      p_options: p.options.map((o) => o.trim()).filter(Boolean),
      p_hours: p.hours,
      p_show_name: p.showName,
    })
    .then(unwrap);
}

export async function votePoll(pollId: string, optionId: string) {
  await supabase.rpc('vote_poll', { p_poll: pollId, p_option: optionId }).then(unwrap);
}

export async function reportPoll(pollId: string, reason: ReportReason) {
  await supabase.rpc('report_poll', { p_poll: pollId, p_reason: reason }).then(unwrap);
}

export async function deleteMyPoll(pollId: string) {
  await supabase.rpc('delete_my_poll', { p_poll: pollId }).then(unwrap);
}

export const loadAdminPolls = async () => supabase.rpc('admin_list_polls').then(unwrap);

export async function moderatePoll(pollId: string, action: PollAction, days?: number) {
  await supabase.rpc('admin_moderate_poll', { p_poll: pollId, p_action: action, p_days: days }).then(unwrap);
}

/** Messages raised by the database functions are written for students; show them as they are. */
export function pollError(e: unknown, fallback: string): string {
  const msg = e instanceof Error ? e.message : '';
  return /^(You |This poll|Two answers|Add 2|Choose|That answer)/.test(msg) ? msg : fallback;
}
