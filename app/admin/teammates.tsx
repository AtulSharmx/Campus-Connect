import { useRef, useState } from 'react';
import { AppText } from '@/components/AppText';
import { ErrorState } from '@/components/ErrorState';
import { InlineNotice } from '@/components/InlineNotice';
import { AdminButton, AdminPage, Badge, EmptyState, LoadingRows, Panel, Tabs, Toolbar } from '@/features/admin/AdminUI';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadAdminTeammates, moderateTeammate } from '@/services/teammateService';
import { colors } from '@/theme';

export default function AdminTeammatesScreen() {
  const { data, loading, error, refreshing, refresh, retry, reload } = useLoader(loadAdminTeammates);
  useReloadOnFocus(reload);
  const [filter, setFilter] = useState<'reported' | 'hidden' | 'all'>('reported');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const lock = useRef(false);
  const act = async (id: string, action: 'hide' | 'show' | 'dismiss') => {
    if (lock.current) return;
    lock.current = true; setBusyId(id); setActionError(null);
    try { await moderateTeammate(id, action); await reload(); }
    catch (err) { setActionError(err instanceof Error ? err.message : 'Could not update.'); }
    finally { lock.current = false; setBusyId(null); }
  };
  const rows = (data ?? []).filter(p => filter === 'all' || (filter === 'reported' ? p.reports > 0 : p.is_hidden));
  return <AdminPage title="Find teammates" description="Student posts publish directly. Review reports here; private shared contacts are not shown." refreshing={refreshing} onRefresh={refresh}>
    {!!actionError && <InlineNotice tone="error" text={actionError} />}
    <Toolbar><Tabs value={filter} onChange={setFilter} items={[{ key: 'reported', label: 'Reported' }, { key: 'hidden', label: 'Hidden' }, { key: 'all', label: 'All' }]} /></Toolbar>
    {loading ? <Panel><LoadingRows /></Panel> : error ? <ErrorState message={error} onRetry={retry} /> : !rows.length ? <Panel><EmptyState icon="users" title="Nothing to review" text="Reported teammate posts will appear here." /></Panel> : rows.map(p => <Panel key={p.id} title={p.title} description={`${p.author_name} · ${p.course}, year ${p.year}`} actions={<Badge label={p.is_hidden ? 'Hidden' : `${p.reports} reports`} tone={p.is_hidden ? 'danger' : p.reports ? 'warning' : 'neutral'} />}>
      <AppText>{p.details}</AppText>
      <AppText variant="small" color={colors.textMuted}>{p.skills} · {p.location}</AppText>
      {p.reasons.map((reason, i) => <AppText key={`${i}-${reason}`} variant="small">Report: {reason}</AppText>)}
      <AdminButton label={p.is_hidden ? 'Show post' : 'Hide post'} variant={p.is_hidden ? 'secondary' : 'danger'} disabled={!!busyId} onPress={() => act(p.id, p.is_hidden ? 'show' : 'hide')} />
      {!!p.reports && <AdminButton label="Dismiss reports" disabled={!!busyId} onPress={() => act(p.id, 'dismiss')} />}
    </Panel>)}
  </AdminPage>;
}
