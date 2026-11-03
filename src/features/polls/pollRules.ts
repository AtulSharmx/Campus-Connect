// Poll form rules. The database checks the same things again; these just give quick messages.

export const DURATIONS = [
  { value: 24, label: '24 hours' },
  { value: 72, label: '3 days' },
  { value: 168, label: '7 days' },
] as const;

export const REPORT_REASONS = [
  { value: 'harassment', label: 'Bullying or harassment' },
  { value: 'abusive', label: 'Abusive language' },
  { value: 'personal_info', label: 'Shares personal information' },
  { value: 'hate', label: 'Hate speech' },
  { value: 'spam', label: 'Spam' },
  { value: 'other', label: 'Something else' },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]['value'];

export const MAX_OPTIONS = 4;

export type PollErrors = { question?: string; options?: string };

export function validatePoll(question: string, options: string[]): PollErrors {
  const errors: PollErrors = {};
  const q = question.trim();
  if (q.length < 5) errors.question = 'Write a question of at least 5 characters.';
  else if (q.length > 200) errors.question = 'Keep the question under 200 characters.';

  const filled = options.map((o) => o.trim()).filter(Boolean);
  if (filled.length < 2) errors.options = 'Add at least 2 answers.';
  else if (filled.some((o) => o.length > 80)) errors.options = 'Keep each answer under 80 characters.';
  else if (new Set(filled.map((o) => o.toLowerCase())).size !== filled.length) errors.options = 'Two answers are the same.';
  return errors;
}

/** "Closes in 5 hours", "Closes in 2 days", or "Closed". */
export function closesLabel(closesAt: string, now = Date.now()): string {
  const ms = new Date(closesAt).getTime() - now;
  if (ms <= 0) return 'Closed';
  const hours = Math.ceil(ms / 3_600_000);
  if (hours < 1.5) return 'Closes within an hour';
  if (hours < 48) return `Closes in ${hours} hours`;
  return `Closes in ${Math.round(hours / 24)} days`;
}

export function percent(votes: number, total: number): number {
  return total ? Math.round((votes / total) * 100) : 0;
}
