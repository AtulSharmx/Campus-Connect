import { unwrap } from '@/lib/db';
import { supabase } from '@/lib/supabase';
const NOTICE_COLUMNS = 'id, scope, club_id, title, body, image_url, place_id, event_date, is_pinned, created_at';

/** Keep existing student feeds available while migration 0018 is being rolled out.
 * Only a missing publish_at column retries the old schema; RLS still protects reads.
 * New posting never falls back to the old approval workflow.
 */
export async function publishedNotices<T>(run: (query: ReturnType<typeof base>) => PromiseLike<{ data: T | null; error: { code?: string; message: string } | null }>): Promise<T> {
  let result = await run(base().lte('publish_at', new Date().toISOString()));
  if (result.error?.code === '42703' && result.error.message.includes('publish_at')) result = await run(base());
  return unwrap(result);
}
const base = () => supabase.from('announcements').select(NOTICE_COLUMNS).eq('status', 'approved');
