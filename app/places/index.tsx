import Feather from '@expo/vector-icons/Feather';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Pressable, RefreshControl, SectionList, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { BackBar } from '@/components/BackBar';
import { ErrorState } from '@/components/ErrorState';
import { PressableScale } from '@/components/PressableScale';
import { Skeleton } from '@/components/Skeleton';
import { useLoader } from '@/lib/useLoader';
import { loadPlaces, placeAddress, placeIcon } from '@/services/placeService';
import type { Place } from '@/types/database';
import { colors, layout, radius, space, type as typeScale } from '@/theme';

// Published by the university on sgtuniversity.ac.in.
const CAMPUS_MAP_URL = 'https://sgtuniversity.ac.in/assets/docs/SGT-University-Map.pdf';

export default function PlacesScreen() {
  const { category } = useLocalSearchParams<{ category?: string }>();
  const { data, error, loading, refreshing, refresh, retry } = useLoader(loadPlaces);
  const [query, setQuery] = useState('');
  const [only, setOnly] = useState<string | null>(category ?? null);

  const categories = useMemo(() => [...new Set((data ?? []).map((p) => p.category))], [data]);
  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const groups = new Map<string, Place[]>();
    for (const p of data ?? []) {
      if (only && p.category !== only) continue;
      if (q && !`${p.name} ${p.category} ${p.block ?? ''} ${p.room ?? ''}`.toLowerCase().includes(q)) continue;
      groups.set(p.category, [...(groups.get(p.category) ?? []), p]);
    }
    return [...groups].map(([title, items]) => ({ title, data: items }));
  }, [data, query, only]);

  const header = (
    <View style={styles.header}>
      <AppText variant="largeTitle" accessibilityRole="header" style={styles.title}>Find a place</AppText>
      <Pressable
        onPress={() => Linking.openURL(CAMPUS_MAP_URL)}
        accessibilityRole="link"
        accessibilityLabel="Open the official SGT campus map"
        style={({ pressed }) => [styles.map, pressed && styles.mapPressed]}>
        <View style={styles.icon}><Feather name="map" size={18} color={colors.navy} /></View>
        <View style={styles.flex}>
          <AppText variant="bodyMedium">Campus map</AppText>
          <AppText variant="small" color={colors.textMuted}>The official SGT map (PDF): every block, hostel and gate</AppText>
        </View>
        <Feather name="external-link" size={16} color={colors.textFaint} />
      </Pressable>
      <View style={styles.search}>
        <Feather name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Library, admin office, canteen"
          placeholderTextColor={colors.textFaint}
          accessibilityLabel="Search places"
          autoCorrect={false}
          style={styles.searchInput}
        />
        {!!query && (
          <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={10}>
            <Feather name="x-circle" size={18} color={colors.textFaint} />
          </Pressable>
        )}
      </View>
      {categories.length > 1 && (
        <View style={styles.chips}>
          {[null, ...categories].map((c) => {
            const on = c === only;
            return (
              <Pressable
                key={c ?? 'all'}
                onPress={() => setOnly(c)}
                hitSlop={{ top: 4, bottom: 4 }}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={[styles.chip, on && styles.chipOn]}>
                <AppText variant="smallMedium" color={on ? colors.onPrimary : colors.text}>{c ?? 'All'}</AppText>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      <BackBar label="Home" fallback="/" />
      {loading ? (
        <View style={styles.list}>
          {header}
          {[0, 1, 2].map((i) => <Skeleton key={i} height={68} round={radius.lg} />)}
        </View>
      ) : error && !data ? (
        <View style={styles.list}>{header}<ErrorState message={error} onRetry={retry} /></View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(p) => p.id}
          stickySectionHeadersEnabled={false}
          ListHeaderComponent={header}
          renderSectionHeader={({ section }) => (
            <AppText variant="caption" color={colors.textMuted} style={styles.sectionTitle}>{section.title}</AppText>
          )}
          renderItem={({ item }) => (
            <PressableScale
              onPress={() => router.push({ pathname: '/place/[id]', params: { id: item.id } })}
              accessibilityLabel={`${item.name}. ${placeAddress(item)}`}
              style={styles.row}>
              <View style={styles.icon}><Feather name={placeIcon(item.category)} size={18} color={colors.navy} /></View>
              <View style={styles.flex}>
                <AppText variant="bodyMedium">{item.name}</AppText>
                <AppText variant="small" color={colors.textMuted}>{placeAddress(item) || 'Location details coming'}</AppText>
              </View>
              <Feather name="chevron-right" size={18} color={colors.textFaint} />
            </PressableScale>
          )}
          ItemSeparatorComponent={() => <View style={styles.gap} />}
          ListEmptyComponent={
            <AppText color={colors.textMuted} style={styles.empty}>
              {query ? `No places match "${query.trim()}".` : 'Places are being checked by the team and will appear here soon.'}
            </AppText>
          }
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.navy} colors={[colors.navy]} />}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  list: { paddingHorizontal: layout.screenPadding, paddingBottom: space.xl, gap: space.sm + 2 },
  header: { gap: space.md - 4, paddingBottom: space.xs },
  title: { textAlign: 'center' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    minHeight: 48,
    paddingHorizontal: space.md - 2,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, ...typeScale.body, color: colors.text, paddingVertical: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: space.md, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  sectionTitle: { marginTop: space.md, marginBottom: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md - 4, padding: space.md - 4, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint },
  map: { flexDirection: 'row', alignItems: 'center', gap: space.md - 4, padding: space.md - 4, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
  mapPressed: { backgroundColor: colors.surfaceMuted },
  gap: { height: space.sm },
  empty: { paddingVertical: space.xl, textAlign: 'center' },
});
