import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ErrorState } from '@/components/ErrorState';
import { InlineNotice } from '@/components/InlineNotice';
import {
  AdminButton, AdminPage, Badge, Cell, EmptyState, LoadingRows, Panel, Row, SearchBox, Table, Tabs, Toolbar,
  type Column, type Tone,
} from '@/features/admin/AdminUI';
import { shortDate } from '@/lib/dates';
import { friendlyError, useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { deleteNotice, loadAllNotices, setPinned, type QueueNotice } from '@/services/adminService';
import type { ReviewStatus } from '@/types/database';
import { colors, space } from '@/theme';

const STATUS: Record<ReviewStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Waiting', tone: 'warning' },
  approved: { label: 'Live', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
};

type Filter = 'all' | ReviewStatus;

const COLS: Record<'title' | 'source' | 'date' | 'status' | 'pinned' | 'actions', Column> = {
  title: { label: 'Title', flex: 3 },
  source: { label: 'Source', flex: 1.4 },
  date: { label: 'Date', width: 110 },
  status: { label: 'Status', width: 110 },
  pinned: { label: 'Pinned', width: 90 },
  actions: { label: '', width: 92, align: 'right' },
};

export default function AdminNoticesScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadAllNotices);
  const [deleting, setDeleting] = useState<QueueNotice | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  useReloadOnFocus(reload);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      await reload();
    } catch (e) {
      setActionError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const all = data ?? [];
  const count = (s: ReviewStatus) => all.filter((n) => n.status === s).length;
  const q = query.trim().toLowerCase();
  const rows = all.filter(
    (n) => (filter === 'all' || n.status === filter) && (!q || n.title.toLowerCase().includes(q) || n.source.toLowerCase().includes(q)),
  );

  return (
    <AdminPage
      title="Notices"
      description="Every notice from clubs and the university."
      refreshing={refreshing}
      onRefresh={refresh}
      actions={<AdminButton variant="primary" icon="plus" label="New university notice" onPress={() => router.push('/admin/notice-new' as Href)} />}>
      {!!actionError && <InlineNotice tone="error" text={actionError} />}
      {error && !loading ? (
        <ErrorState message={error} onRetry={retry} />
      ) : (
        <Panel flush>
          <View style={styles.toolbar}>
            <Toolbar>
              <SearchBox value={query} onChange={setQuery} placeholder="Search by title or source" />
              <Tabs<Filter>
                value={filter}
                onChange={setFilter}
                items={[
                  { key: 'all', label: 'All', count: data ? all.length : undefined },
                  { key: 'pending', label: 'Waiting', count: data ? count('pending') : undefined },
                  { key: 'approved', label: 'Published / scheduled', count: data ? count('approved') : undefined },
                  { key: 'rejected', label: 'Rejected', count: data ? count('rejected') : undefined },
                ]}
              />
            </Toolbar>
          </View>
          {loading ? (
            <LoadingRows count={5} />
          ) : (
            <Table
              columns={Object.values(COLS)}
              empty={
                all.length ? (
                  <EmptyState icon="search" title="No matching notices" text="Try a different search or filter." />
                ) : (
                  <EmptyState icon="bell" title="No notices yet" text="Notices from clubs and the university will show here." />
                )
              }>
              {rows.map((n) => {
                const s = n.status === 'approved' && n.publish_at > new Date().toISOString() ? { label: 'Scheduled', tone: 'warning' as const } : STATUS[n.status];
                return (
                  <Row key={n.id}>
                    <Cell {...COLS.title}>
                      <Pressable onPress={() => router.push({ pathname: '/admin/notice/[id]', params: { id: n.id } })} accessibilityRole="link" accessibilityLabel={`Preview and edit ${n.title}`} style={styles.titleLink}>
                        <AppText variant="smallMedium" color={colors.blueText} numberOfLines={2}>{n.title}</AppText>
                        <AppText variant="caption" color={colors.textMuted}>Preview and edit</AppText>
                      </Pressable>
                    </Cell>
                    <Cell {...COLS.source}>
                      <AppText variant="small" color={colors.textMuted} numberOfLines={1}>{n.source}</AppText>
                    </Cell>
                    <Cell {...COLS.date}>
                      <AppText variant="small" color={colors.textMuted}>{shortDate(n.created_at)}</AppText>
                    </Cell>
                    <Cell {...COLS.status}>
                      <Badge label={s.label} tone={s.tone} dot />
                    </Cell>
                    <Cell {...COLS.pinned}>
                      {n.is_pinned ? <Badge label="Pinned" tone="info" /> : <AppText variant="small" color={colors.textFaint}>-</AppText>}
                    </Cell>
                    <Cell {...COLS.actions}>
                      <View style={styles.actions}>
                        {n.status === 'approved' && (
                          <AdminButton
                            iconOnly
                            variant="ghost"
                            icon="bookmark"
                            label={n.is_pinned ? `Unpin ${n.title}` : `Pin ${n.title}`}
                            disabled={busy}
                            onPress={() => run(() => setPinned(n.id, !n.is_pinned))}
                          />
                        )}
                        <AdminButton iconOnly variant="danger" icon="trash-2" label={`Delete ${n.title}`} onPress={() => setDeleting(n)} />
                      </View>
                    </Cell>
                  </Row>
                );
              })}
            </Table>
          )}
        </Panel>
      )}
      <ConfirmDialog
        visible={!!deleting}
        title="Delete this notice?"
        message={`"${deleting?.title ?? ''}" will be removed for everyone. This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        busy={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && run(async () => { await deleteNotice(deleting.id); setDeleting(null); })}
      />
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  titleLink: { paddingVertical: space.sm, gap: 2 },
  toolbar: { paddingHorizontal: space.lg - 4, paddingVertical: space.sm + 4 },
  actions: { flexDirection: 'row', gap: space.xs },
});
