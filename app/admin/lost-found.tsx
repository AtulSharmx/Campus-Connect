import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ErrorState } from '@/components/ErrorState';
import { InlineNotice } from '@/components/InlineNotice';
import {
  AdminButton, AdminPage, Badge, Cell, EmptyState, LoadingRows, Panel, Row, Table, Tabs, Toolbar, type Column,
} from '@/features/admin/AdminUI';
import { shortDate } from '@/lib/dates';
import { friendlyError, useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { lfCategory, loadAdminLostFound, setLostFoundStatus } from '@/services/communityService';
import type { AdminLfItem } from '@/types/database';
import { colors, radius, space } from '@/theme';

const COLS = {
  item: { label: 'Item', flex: 3 },
  where: { label: 'Where and when', flex: 2 },
  activity: { label: 'Replies / reports', width: 140 },
  status: { label: 'Status', width: 110 },
  act: { label: '', width: 120, align: 'right' },
} satisfies Record<string, Column>;

type Filter = 'reported' | 'open' | 'closed' | 'all';
const TESTS: Record<Filter, (i: AdminLfItem) => boolean> = {
  reported: (i) => i.reports > 0 && i.status !== 'resolved',
  open: (i) => i.status === 'open',
  closed: (i) => i.status !== 'open',
  all: () => true,
};

export default function AdminLostFoundScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadAdminLostFound);
  const [filter, setFilter] = useState<Filter>('reported');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  useReloadOnFocus(reload);

  const set = async (id: string, status: 'open' | 'hidden') => {
    setBusyId(id);
    setActionError(null);
    try {
      await setLostFoundStatus(id, status);
      await reload();
    } catch (e) {
      setActionError(friendlyError(e));
    } finally {
      setBusyId(null);
    }
  };
  const rows = (data ?? []).filter(TESTS[filter]);
  const count = (k: Filter) => data?.filter(TESTS[k]).length;

  return (
    <AdminPage
      title="Lost & Found"
      description="Posts by students. A post reported by 3 students is hidden until you look. Posters show by first name only."
      refreshing={refreshing}
      onRefresh={refresh}>
      {!!actionError && <InlineNotice tone="error" text={actionError} />}
      <Panel flush>
        <View style={styles.toolbar}>
          <Toolbar>
            <Tabs<Filter>
              value={filter}
              onChange={setFilter}
              items={[
                { key: 'reported', label: 'Reported', count: count('reported') },
                { key: 'open', label: 'Open', count: count('open') },
                { key: 'closed', label: 'Closed or hidden', count: count('closed') },
                { key: 'all', label: 'All', count: count('all') },
              ]}
            />
          </Toolbar>
        </View>
        {loading ? (
          <LoadingRows />
        ) : error ? (
          <View style={styles.pad}><ErrorState message={error} onRetry={retry} /></View>
        ) : (
          <Table columns={Object.values(COLS)} empty={<EmptyState icon="search" title="Nothing here" text={filter === 'reported' ? 'No reported posts. Good.' : 'No posts yet.'} />}>
            {rows.map((i) => (
              <Row key={i.id} accessibilityLabel={`${i.kind}: ${i.title}`}>
                <Cell {...COLS.item}>
                  <View style={styles.item}>
                    {i.photo_url ? <Image source={i.photo_url} style={styles.thumb} contentFit="cover" /> : <View style={[styles.thumb, styles.noPhoto]} />}
                    <View style={styles.flex}>
                      <AppText variant="smallMedium" numberOfLines={1}>{i.title}</AppText>
                      <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>{i.kind === 'lost' ? 'Lost' : 'Found'} · {lfCategory(i.category).label}{i.details ? ` · ${i.details}` : ''}</AppText>
                    </View>
                  </View>
                </Cell>
                <Cell {...COLS.where}><AppText variant="small" color={colors.textMuted} numberOfLines={2}>{[i.place_text, shortDate(i.happened_on)].filter(Boolean).join(', ')}</AppText></Cell>
                <Cell {...COLS.activity}>
                  <AppText variant="small" color={i.reports ? colors.danger : colors.textMuted}>{i.claims} / {i.reports}</AppText>
                </Cell>
                <Cell {...COLS.status}>
                  <Badge label={i.status === 'open' ? 'Open' : i.status === 'resolved' ? 'Closed' : 'Hidden'} tone={i.status === 'open' ? 'success' : i.status === 'hidden' ? 'danger' : 'neutral'} dot />
                </Cell>
                <Cell {...COLS.act}>
                  {i.status === 'hidden' ? (
                    <AdminButton label="Show again" disabled={busyId === i.id} onPress={() => set(i.id, 'open')} />
                  ) : i.status === 'open' ? (
                    <AdminButton label="Hide" variant="danger" disabled={busyId === i.id} onPress={() => set(i.id, 'hidden')} />
                  ) : null}
                </Cell>
              </Row>
            ))}
          </Table>
        )}
      </Panel>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  toolbar: { padding: space.md - 4, borderBottomWidth: 1, borderBottomColor: colors.border },
  pad: { padding: space.lg - 4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2 },
  thumb: { width: 36, height: 36, borderRadius: radius.sm, backgroundColor: colors.skeleton },
  noPhoto: { backgroundColor: colors.surfaceMuted },
});
