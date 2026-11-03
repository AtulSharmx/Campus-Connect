import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ErrorState } from '@/components/ErrorState';
import { InlineNotice } from '@/components/InlineNotice';
import {
  AdminButton, AdminPage, Badge, Cell, EmptyState, LoadingRows, Panel, Row, SearchBox, Table, Tabs, Toolbar, type Column,
} from '@/features/admin/AdminUI';
import { closesLabel, percent, REPORT_REASONS } from '@/features/polls/pollRules';
import { shortDate } from '@/lib/dates';
import { friendlyError, useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadAdminPolls, moderatePoll } from '@/services/pollService';
import type { AdminPoll, PollAction } from '@/types/database';
import { colors, radius, space } from '@/theme';

const PAUSE_DAYS = 7;
const reasonLabel = (r: string) => REPORT_REASONS.find((x) => x.value === r)?.label ?? r;

type Pending = { poll: AdminPoll; action: 'delete' | 'pause_author' };
type TabKey = 'reported' | 'all';

const COLS = {
  poll: { label: 'Poll', flex: 3 },
  results: { label: 'Results', flex: 2.4 },
  status: { label: 'Status', flex: 1.4 },
  actions: { label: 'Actions', width: 172, align: 'right' },
} satisfies Record<string, Column>;
const COLUMNS: Column[] = [COLS.poll, COLS.results, COLS.status, COLS.actions];

export default function AdminPollsScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadAdminPolls);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Pending | null>(null);
  const [tab, setTab] = useState<TabKey>('reported');
  const [query, setQuery] = useState('');
  useReloadOnFocus(reload);

  const run = async (poll: AdminPoll, action: PollAction) => {
    setBusyId(poll.id);
    setActionError(null);
    try {
      await moderatePoll(poll.id, action, action === 'pause_author' ? PAUSE_DAYS : undefined);
      await reload();
    } catch (e) {
      setActionError(friendlyError(e));
    } finally {
      setBusyId(null);
      setConfirm(null);
    }
  };

  const reported = data?.filter((p) => p.open_reports > 0) ?? [];
  const all = [...reported, ...(data?.filter((p) => p.open_reports === 0) ?? [])]; // reported first
  const q = query.trim().toLowerCase();
  const shown = (tab === 'reported' ? reported : all).filter(
    (p) => !q || p.question.toLowerCase().includes(q) || (p.description ?? '').toLowerCase().includes(q),
  );

  const row = (p: AdminPoll) => {
    const busy = busyId === p.id;
    return (
      <Row key={p.id}>
        <Cell {...COLS.poll}>
          <View style={styles.stack}>
            <AppText variant="smallMedium" numberOfLines={2}>{p.question}</AppText>
            {!!p.description && <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>{p.description}</AppText>}
            <AppText variant="caption" color={colors.textFaint} numberOfLines={1}>
              {p.author_name ?? 'Anonymous student'} · {shortDate(p.created_at)}
            </AppText>
            {p.open_reports > 0 && (
              <AppText variant="caption" color={colors.danger} numberOfLines={2}>
                Reported by {p.open_reports} {p.open_reports === 1 ? 'student' : 'students'}: {(p.reasons ?? []).map(reasonLabel).join(', ')}
              </AppText>
            )}
          </View>
        </Cell>
        <Cell {...COLS.results}>
          <View style={styles.stack}>
            {p.options.map((o) => {
              const pct = percent(o.votes, p.total_votes);
              return (
                <View key={o.id} style={styles.option}>
                  <AppText variant="caption" numberOfLines={1} style={styles.optionLabel}>{o.label}</AppText>
                  <View style={styles.track}><View style={[styles.fill, { width: `${pct}%` }]} /></View>
                  <AppText variant="caption" color={colors.textMuted} style={styles.pct}>{o.votes} · {pct}%</AppText>
                </View>
              );
            })}
            <AppText variant="caption" color={colors.textFaint}>{p.total_votes} votes in total</AppText>
          </View>
        </Cell>
        <Cell {...COLS.status}>
          <View style={styles.stack}>
            {p.open_reports > 0 && <Badge label={`${p.open_reports} ${p.open_reports === 1 ? 'report' : 'reports'}`} tone="danger" dot />}
            {p.is_hidden ? <Badge label="Hidden" tone="warning" dot /> : <Badge label="Visible" tone="success" dot />}
            {!!p.author_paused_until && <Badge label={`Creator paused to ${shortDate(p.author_paused_until)}`} />}
            <AppText variant="caption" color={colors.textMuted}>{closesLabel(p.closes_at)}</AppText>
          </View>
        </Cell>
        <Cell {...COLS.actions}>
          <View style={styles.actions}>
            <AdminButton
              iconOnly
              icon={p.is_hidden ? 'eye' : 'eye-off'}
              label={p.is_hidden ? 'Show again' : 'Hide'}
              disabled={busy}
              onPress={() => run(p, p.is_hidden ? 'show' : 'hide')}
            />
            {p.open_reports > 0 && !p.is_hidden && (
              <AdminButton iconOnly icon="check" label="Reports are fine" disabled={busy} onPress={() => run(p, 'dismiss')} />
            )}
            <AdminButton iconOnly icon="pause" label={`Pause creator ${PAUSE_DAYS} days`} disabled={busy} onPress={() => setConfirm({ poll: p, action: 'pause_author' })} />
            <AdminButton iconOnly variant="danger" icon="trash-2" label="Delete" disabled={busy} onPress={() => setConfirm({ poll: p, action: 'delete' })} />
          </View>
        </Cell>
      </Row>
    );
  };

  return (
    <AdminPage
      title="Polls"
      description="Reported polls come first. A poll reported by 3 students is hidden until you review it."
      refreshing={refreshing}
      onRefresh={refresh}>
      {!!actionError && <InlineNotice tone="error" text={actionError} />}
      <Panel flush>
        <View style={styles.toolbar}>
          <Toolbar>
            <SearchBox value={query} onChange={setQuery} placeholder="Search polls" />
            <Tabs<TabKey>
              items={[
                { key: 'reported', label: 'Reported', count: data ? reported.length : undefined },
                { key: 'all', label: 'All', count: data ? all.length : undefined },
              ]}
              value={tab}
              onChange={setTab}
            />
          </Toolbar>
        </View>
        {loading ? (
          <LoadingRows />
        ) : error ? (
          <View style={styles.pad}><ErrorState message={error} onRetry={retry} /></View>
        ) : (
          <Table
            columns={COLUMNS}
            empty={
              q ? (
                <EmptyState icon="search" title="No polls match" text="Try a different search." />
              ) : tab === 'reported' ? (
                <EmptyState icon="check-circle" title="No reports right now" text="Polls reported by students show up here." />
              ) : (
                <EmptyState icon="bar-chart-2" title="No polls yet" text="Polls students create show up here." />
              )
            }>
            {shown.map(row)}
          </Table>
        )}
      </Panel>
      <ConfirmDialog
        visible={!!confirm}
        title={confirm?.action === 'delete' ? 'Delete this poll?' : `Pause this creator for ${PAUSE_DAYS} days?`}
        message={
          confirm?.action === 'delete'
            ? 'The poll and all its votes are removed for good.'
            : 'They will not be able to create polls until then. Their name is not shown to you.'
        }
        confirmLabel={confirm?.action === 'delete' ? 'Delete poll' : 'Pause creator'}
        destructive
        busy={!!busyId}
        onCancel={() => setConfirm(null)}
        onConfirm={() => confirm && run(confirm.poll, confirm.action)}
      />
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  toolbar: { paddingHorizontal: space.lg - 4, paddingVertical: space.sm + 2, borderBottomWidth: 1, borderBottomColor: colors.border },
  pad: { padding: space.lg - 4 },
  stack: { gap: 4, paddingVertical: 2 },
  option: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  optionLabel: { width: 96 },
  track: { flex: 1, height: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceMuted, overflow: 'hidden' },
  fill: { height: 6, borderRadius: radius.pill, backgroundColor: colors.blue },
  pct: { width: 64, textAlign: 'right' },
  actions: { flexDirection: 'row', gap: space.xs + 2, justifyContent: 'flex-end' },
});
