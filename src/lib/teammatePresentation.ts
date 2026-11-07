import type { TeammatePost } from '@/types/database';

type PostState = Pick<TeammatePost, 'is_hidden' | 'expires_at' | 'state' | 'accepted' | 'slots'>;

export const postStatus = (p: PostState, now: number) => p.is_hidden ? 'Removed by team' : Date.parse(p.expires_at) <= now ? 'Expired' : p.state === 'complete' || p.accepted >= p.slots ? 'Team complete' : 'Open';
export const isOpen = (p: PostState, now: number) => postStatus(p, now) === 'Open';

// A manually completed post can still have unfilled slots in storage. It is
// closed to applicants, so never describe those slots as available.
export function postAvailability(p: PostState, now: number): string {
  const status = postStatus(p, now);
  if (status === 'Removed by team') return 'This post is unavailable';
  if (status === 'Expired') return 'Requests closed';
  if (status === 'Team complete') return 'No longer taking requests';
  const remaining = Math.max(0, p.slots - p.accepted);
  return `${remaining} ${remaining === 1 ? 'spot' : 'spots'} available`;
}
