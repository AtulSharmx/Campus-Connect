import { router, type Href } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { InlineNotice } from '@/components/InlineNotice';
import { TeammateRequestCard } from '@/features/teammates/TeammateRequestCard';
import { Button } from '@/components/Button';
import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { MessageCard } from '@/components/MessageCard';
import { Skeleton } from '@/components/Skeleton';
import { TeamTabs, teamStyles } from '@/features/teammates/TeammateUI';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadTeammateRequests } from '@/services/teammateService';

const load = () => loadTeammateRequests();
export default function TeammateRequestsScreen() {
  const { data, loading, error, refreshing, refresh, retry, reload } = useLoader(load);
  useReloadOnFocus(reload);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const lock = useRef(false);
  const run = async (action: () => Promise<unknown>) => {
    if (lock.current) return false;
    lock.current = true; setBusy(true); setActionError(null);
    try { await action(); await reload(); return true; }
    catch (err) { setActionError(err instanceof Error ? err.message : 'Could not update.'); return false; }
    finally { lock.current = false; setBusy(false); }
  };
  const [tab, setTab] = useState<'incoming' | 'outgoing'>('incoming');
  const rows = (data ?? []).filter(r => r.incoming === (tab === 'incoming'));
  return <FormScreen title="My requests" subtitle="Keep track of people you want to team up with." back={{ label: 'Find teammates', fallback: '/teammates' as Href }} refreshing={refreshing} onRefresh={refresh}>
    {!!actionError && <InlineNotice tone="error" text={actionError} />}
    <TeamTabs value={tab} onChange={setTab} items={[{ value: 'incoming', label: `Received (${(data ?? []).filter(r => r.incoming && r.status === 'pending').length})` }, { value: 'outgoing', label: `Sent (${(data ?? []).filter(r => !r.incoming).length})` }]} />
    {loading ? <Skeleton height={170} /> : error ? <ErrorState message={error} onRetry={retry} /> : !rows.length ? <MessageCard title="No requests here yet" text={tab === 'incoming' ? 'Interest in your posts will show up here.' : 'Explore posts and send a short introduction to someone you want to join.'} /> : rows.map(r => <View key={r.id} style={teamStyles.section}>
      <TeammateRequestCard request={r} busy={busy} run={run} showPostTitle />
      <Button label={r.post_hidden ? 'Post unavailable' : 'Open post'} variant="secondary" disabled={r.post_hidden} onPress={() => router.push({ pathname: '/teammates/[id]', params: { id: r.post_id } })} />
    </View>)}
  </FormScreen>;
}
