import Feather from '@expo/vector-icons/Feather';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ErrorState } from '@/components/ErrorState';
import { Monogram } from '@/components/Monogram';
import { StatusPill, statusLabel } from '@/components/StatusDot';
import {
  AdminButton, AdminPage, Badge, Cell, EmptyState, LoadingRows, Panel, Row, SearchBox, Table, Tabs, Toolbar,
  type Column, type Tone,
} from '@/features/admin/AdminUI';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadAdminClubs } from '@/services/adminService';
import type { DataLabel } from '@/types/database';
import { colors, space } from '@/theme';

const openClub = (id: string) => router.push(`/admin/club/${id}` as Href);

const DATA_LABEL: Record<DataLabel, { label: string; tone: Tone }> = {
  confirmed_by_president: { label: 'Confirmed', tone: 'success' },
  university_list: { label: 'University list', tone: 'neutral' },
  info_coming: { label: 'Info coming', tone: 'neutral' },
};

const COLS = {
  name: { label: 'Club', flex: 3 },
  category: { label: 'Category', flex: 1.5 },
  recruitment: { label: 'Recruitment', width: 150 },
  visibility: { label: 'Visibility', width: 110 },
  data: { label: 'Details', width: 130 },
  go: { label: '', width: 28, align: 'right' },
} satisfies Record<string, Column>;

type Filter = 'all' | 'published' | 'hidden';

export default function AdminClubsScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadAdminClubs);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  useReloadOnFocus(reload);

  const published = data?.filter((c) => c.is_published).length ?? 0;
  const q = query.trim().toLowerCase();
  const rows = (data ?? []).filter(
    (c) =>
      (filter === 'all' || (filter === 'published') === c.is_published) &&
      (!q || c.name.toLowerCase().includes(q) || (c.category ?? '').toLowerCase().includes(q)),
  );

  return (
    <AdminPage
      title="Clubs"
      description={data ? `${data.length} clubs, ${published} published` : undefined}
      refreshing={refreshing}
      onRefresh={refresh}
      actions={<AdminButton variant="primary" icon="plus" label="Add a club" onPress={() => openClub('new')} />}>
      <Panel flush>
        <View style={styles.toolbar}>
          <Toolbar>
            <SearchBox value={query} onChange={setQuery} placeholder="Search clubs by name or category" />
            <Tabs<Filter>
              value={filter}
              onChange={setFilter}
              items={[
                { key: 'all', label: 'All', count: data?.length },
                { key: 'published', label: 'Published', count: data ? published : undefined },
                { key: 'hidden', label: 'Hidden', count: data ? data.length - published : undefined },
              ]}
            />
          </Toolbar>
        </View>
        {loading ? (
          <LoadingRows />
        ) : error ? (
          <View style={styles.error}><ErrorState message={error} onRetry={retry} /></View>
        ) : (
          <Table
            columns={Object.values(COLS)}
            empty={
              data?.length ? (
                <EmptyState icon="search" title="No clubs match" text="Try another name or filter." />
              ) : (
                <EmptyState
                  icon="users"
                  title="No clubs yet"
                  text="Add the first club so students can find it."
                  action={<AdminButton variant="primary" icon="plus" label="Add a club" onPress={() => openClub('new')} />}
                />
              )
            }>
            {rows.map((c) => {
              const label = DATA_LABEL[c.data_label];
              return (
                <Row
                  key={c.id}
                  onPress={() => openClub(c.id)}
                  accessibilityLabel={`${c.name}, ${c.is_published ? 'published' : 'hidden'}, ${statusLabel[c.recruitment_status]}`}>
                  <Cell {...COLS.name}>
                    <View style={[styles.name, !c.is_published && styles.muted]}>
                      <Monogram name={c.name} size={32} />
                      <AppText variant="smallMedium" numberOfLines={1} style={styles.flex}>{c.name}</AppText>
                    </View>
                  </Cell>
                  <Cell {...COLS.category}>
                    <AppText variant="small" color={c.category ? colors.textMuted : colors.textFaint} numberOfLines={1}>
                      {c.category ?? 'Not set'}
                    </AppText>
                  </Cell>
                  <Cell {...COLS.recruitment}><StatusPill status={c.recruitment_status} /></Cell>
                  <Cell {...COLS.visibility}>
                    <Badge label={c.is_published ? 'Published' : 'Hidden'} tone={c.is_published ? 'success' : 'neutral'} dot />
                  </Cell>
                  <Cell {...COLS.data}><Badge label={label.label} tone={label.tone} /></Cell>
                  <Cell {...COLS.go}><Feather name="chevron-right" size={16} color={colors.textFaint} /></Cell>
                </Row>
              );
            })}
          </Table>
        )}
      </Panel>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  toolbar: { padding: space.md - 4, borderBottomWidth: 1, borderBottomColor: colors.border },
  error: { padding: space.lg - 4 },
  name: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2 },
  muted: { opacity: 0.6 },
});
