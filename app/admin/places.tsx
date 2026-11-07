import Feather from '@expo/vector-icons/Feather';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ErrorState } from '@/components/ErrorState';
import {
  AdminButton, AdminPage, Badge, Cell, EmptyState, LoadingRows, Panel, Row, SearchBox, Table, Tabs, Toolbar, type Column,
} from '@/features/admin/AdminUI';
import { shortDate } from '@/lib/dates';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadAdminPlaces } from '@/services/adminService';
import { placeAddress, placeIcon } from '@/services/placeService';
import { colors, space } from '@/theme';

const openPlace = (id: string) => router.push(`/admin/place/${id}` as Href);

const COLS = {
  name: { label: 'Place', flex: 3 },
  where: { label: 'Block, floor, room', flex: 2 },
  checked: { label: 'Last checked', width: 120 },
  status: { label: 'Visibility', width: 120 },
  go: { label: '', width: 28, align: 'right' },
} satisfies Record<string, Column>;

export default function AdminPlacesScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadAdminPlaces);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  useReloadOnFocus(reload);

  const categories = [...new Set((data ?? []).map((p) => p.category))].sort();
  const q = query.trim().toLowerCase();
  const rows = (data ?? []).filter(
    (p) => (category === 'all' || p.category === category) && (!q || `${p.name} ${p.category} ${placeAddress(p)}`.toLowerCase().includes(q)),
  );

  return (
    <AdminPage
      title="Places"
      description="Add a place only after someone from the team has checked it in person."
      refreshing={refreshing}
      onRefresh={refresh}
      actions={<AdminButton variant="primary" icon="plus" label="Add a place" onPress={() => openPlace('new')} />}>
      <Panel flush>
        <View style={styles.toolbar}>
          <Toolbar>
            <SearchBox value={query} onChange={setQuery} placeholder="Search places, blocks or rooms" />
            {categories.length > 1 && (
              <ScrollView horizontal showsHorizontalScrollIndicator style={{ flexBasis: '100%', minWidth: 0 }}>
              <Tabs
                value={category}
                onChange={setCategory}
                items={[{ key: 'all', label: 'All', count: data?.length }, ...categories.map((c) => ({ key: c, label: c, count: data?.filter((p) => p.category === c).length }))]}
              />
              </ScrollView>
            )}
          </Toolbar>
        </View>
        {loading ? (
          <LoadingRows />
        ) : error ? (
          <View style={styles.pad}><ErrorState message={error} onRetry={retry} /></View>
        ) : (
          <Table
            columns={Object.values(COLS)}
            empty={
              data?.length
                ? <EmptyState icon="search" title="No places match" text="Try another search or category." />
                : <EmptyState icon="map-pin" title="No places yet" action={<AdminButton variant="primary" icon="plus" label="Add a place" onPress={() => openPlace('new')} />} />
            }>
            {rows.map((p) => (
              <Row key={p.id} onPress={() => openPlace(p.id)} accessibilityLabel={`${p.name}, ${p.category}`}>
                <Cell {...COLS.name}>
                  <View style={[styles.name, !p.is_published && styles.muted]}>
                    <View style={styles.icon}><Feather name={placeIcon(p.category)} size={15} color={colors.navy} /></View>
                    <View style={styles.flex}>
                      <AppText variant="smallMedium" numberOfLines={1}>{p.name}</AppText>
                      <AppText variant="caption" color={colors.textMuted}>{p.category}</AppText>
                    </View>
                  </View>
                </Cell>
                <Cell {...COLS.where}>
                  <AppText variant="small" color={placeAddress(p) ? colors.text : colors.textFaint} numberOfLines={2}>{placeAddress(p) || 'Not set'}</AppText>
                </Cell>
                <Cell {...COLS.checked}>
                  <AppText variant="small" color={colors.textMuted}>{p.data_checked_at ? shortDate(p.data_checked_at) : 'Never'}</AppText>
                </Cell>
                <Cell {...COLS.status}>
                  {p.is_sample ? <Badge label="Sample" tone="warning" /> : <Badge label={p.is_published ? 'Published' : 'Hidden'} tone={p.is_published ? 'success' : 'neutral'} dot />}
                </Cell>
                <Cell {...COLS.go}><Feather name="chevron-right" size={16} color={colors.textFaint} /></Cell>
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
  name: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2 },
  icon: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint },
  muted: { opacity: 0.6 },
});
