import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ErrorState } from '@/components/ErrorState';
import { ClubRow, ClubRowSkeleton } from '@/features/clubs/ClubRow';
import { SuggestClubSheet } from '@/features/clubs/SuggestClubSheet';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadClubs } from '@/services/clubService';
import type { ClubPublic } from '@/types/database';
import { colors, layout, radius, space, type as typeScale } from '@/theme';

type Filter = 'all' | 'open' | 'following';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open now' },
  { key: 'following', label: 'Following' },
];
const isOpen = (c: ClubPublic) => c.recruitment_status === 'recruiting_now' || c.recruitment_status === 'open_all_year';

export default function ClubsScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadClubs);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [suggesting, setSuggesting] = useState(false);

  // Coming back from a club page: pick up a new follow without a spinner.
  useReloadOnFocus(reload);

  const shown = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.clubs
      .filter((c) => (filter === 'open' ? isOpen(c) : filter === 'following' ? data.following.has(c.id) : true))
      .filter((c) => !q || `${c.name} ${c.short_description ?? ''} ${c.category ?? ''}`.toLowerCase().includes(q));
  }, [data, query, filter]);

  const header = (
    <View style={styles.header}>
      <View style={styles.titleBlock}>
        <AppText variant="largeTitle" accessibilityRole="header">Clubs</AppText>
        {data && <AppText variant="small" color={colors.textMuted}>{data.clubs.length} listed</AppText>}
      </View>
      <View style={styles.search}>
        <Feather name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search clubs"
          placeholderTextColor={colors.textFaint}
          accessibilityLabel="Search clubs"
          returnKeyType="search"
          autoCorrect={false}
          style={styles.searchInput}
        />
        {!!query && (
          <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={10}>
            <Feather name="x-circle" size={18} color={colors.textFaint} />
          </Pressable>
        )}
      </View>
      <View style={styles.segmented} accessibilityRole="tablist">
        {FILTERS.map((f) => {
          const on = f.key === filter;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={[styles.segment, on && styles.segmentOn]}>
              <AppText variant="smallMedium" color={on ? colors.text : colors.textMuted}>{f.label}</AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  const emptyText =
    query ? `No clubs match "${query.trim()}".`
    : filter === 'following' ? "You aren't following any clubs yet. Open a club and tap Follow to see its news first."
    : filter === 'open' ? 'No clubs are taking members right now. Check back soon, or follow a club to hear first.'
    : 'No clubs are listed yet.';

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      {loading ? (
        <View style={styles.list}>
          {header}
          {[0, 1, 2, 3, 4].map((i) => <ClubRowSkeleton key={i} />)}
        </View>
      ) : error && !data ? (
        <View style={styles.list}>{header}<ErrorState message={error} onRetry={retry} /></View>
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(c) => c.id}
          renderItem={({ item }) => (
            <ClubRow
              club={item}
              following={!!data?.following.has(item.id)}
              onPress={() => router.push({ pathname: '/club/[id]', params: { id: item.id } })}
            />
          )}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name={filter === 'following' ? 'bookmark' : 'users'} size={28} color={colors.navy} />
              <AppText variant="heading">{query ? 'No matching clubs' : filter === 'following' ? 'Follow your first club' : 'No clubs here yet'}</AppText>
              <AppText color={colors.textMuted} style={styles.emptyText}>{emptyText}</AppText>
              {filter !== 'all' && <Button variant="secondary" label="Explore all clubs" onPress={() => { setFilter('all'); setQuery(''); }} />}
            </View>
          }
          ListFooterComponent={
            <View style={styles.footer}>
              <Pressable onPress={() => setSuggesting(true)} accessibilityRole="button" hitSlop={8} style={styles.footerLink}>
                <AppText variant="smallMedium" color={colors.blueText}>Know a club that is missing? Tell us</AppText>
              </Pressable>
            </View>
          }
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.navy} colors={[colors.navy]} />}
        />
      )}
      <SuggestClubSheet visible={suggesting} onClose={() => setSuggesting(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  list: { paddingHorizontal: layout.screenPadding, paddingBottom: space.xl, gap: space.sm + 2 },
  header: { gap: space.md - 4, paddingTop: space.sm, paddingBottom: space.xs },
  titleBlock: { alignItems: 'center', gap: 2 },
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
  segmented: { flexDirection: 'row', padding: 3, borderRadius: radius.md - 2, backgroundColor: colors.surfaceMuted },
  segment: { flex: 1, minHeight: layout.minTouch, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm + 2 },
  segmentOn: {
    backgroundColor: colors.surface,
    shadowColor: colors.text,
    shadowOpacity: 0.08,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  empty: { paddingVertical: space.xl, alignItems: 'center', gap: space.md - 4 },
  emptyText: { textAlign: 'center', maxWidth: 320 },
  footer: { alignItems: 'center', gap: 2, paddingTop: space.lg },
  footerLink: { minHeight: layout.minTouch, justifyContent: 'center' },
});
