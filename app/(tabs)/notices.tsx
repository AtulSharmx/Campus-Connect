import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, SectionList, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { ErrorState } from '@/components/ErrorState';
import { NoticeCard, NoticeCardSkeleton } from '@/features/notices/NoticeCard';
import { addDays, todayIST } from '@/lib/dates';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import type { NoticeItem } from '@/services/homeService';
import { loadNotices } from '@/services/noticeService';
import { colors, layout, radius, space, type as typeScale } from '@/theme';

type Filter = 'all' | 'university' | 'clubs' | 'events' | 'following';
const FILTERS: { key: Filter; label: string; test: (n: NoticeItem) => boolean }[] = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'university', label: 'University', test: (n) => n.scope === 'university' },
  { key: 'clubs', label: 'Clubs', test: (n) => n.scope === 'club' },
  { key: 'events', label: 'Events', test: (n) => !!n.event_date },
  { key: 'following', label: 'Following', test: (n) => n.followed },
];
const EMPTY: Record<Filter, string> = {
  all: 'No notices yet. University and club announcements appear here as soon as they are approved.',
  university: 'No university notices yet.',
  clubs: 'No club notices yet.',
  events: 'No events have been announced yet.',
  following: 'Nothing from clubs you follow yet. Follow a club from its page to see its notices here first.',
};

/** Important first, then upcoming events, then the rest by when they were posted (India dates). */
function group(items: NoticeItem[]) {
  const today = todayIST();
  const weekAgo = addDays(today, -6);
  const buckets: [string, NoticeItem[]][] = [['Important', []], ['Upcoming events', []], ['Today', []], ['This week', []], ['Earlier', []]];
  const put = (i: number, n: NoticeItem) => buckets[i][1].push(n);
  for (const n of items) {
    const posted = todayIST(new Date(n.created_at));
    if (n.is_pinned) put(0, n);
    else if (n.event_date && n.event_date >= today) put(1, n);
    else if (posted === today) put(2, n);
    else if (posted >= weekAgo) put(3, n);
    else put(4, n);
  }
  buckets[1][1].sort((a, b) => a.event_date!.localeCompare(b.event_date!));
  return buckets.filter(([, d]) => d.length).map(([title, data]) => ({ title, data }));
}

export default function NoticesScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadNotices);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  useReloadOnFocus(reload);

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const test = FILTERS.find((f) => f.key === filter)!.test;
    return group((data ?? []).filter((n) => test(n) && (!q || `${n.title} ${n.body} ${n.source}`.toLowerCase().includes(q))));
  }, [data, filter, query]);

  const header = (
    <View style={styles.header}>
      <AppText variant="largeTitle" accessibilityRole="header" style={styles.title}>Notices</AppText>
      <View style={styles.search}>
        <Feather name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search notices"
          placeholderTextColor={colors.textFaint}
          accessibilityLabel="Search notices"
          autoCorrect={false}
          style={styles.searchInput}
        />
        {!!query && (
          <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={10}>
            <Feather name="x-circle" size={18} color={colors.textFaint} />
          </Pressable>
        )}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips} accessibilityRole="tablist">
        {FILTERS.map((f) => {
          const on = f.key === filter;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              hitSlop={{ top: 4, bottom: 4 }}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={[styles.chip, on && styles.chipOn]}>
              <AppText variant="smallMedium" color={on ? colors.onPrimary : colors.text}>{f.label}</AppText>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      {loading ? (
        <View style={styles.list}>{header}{[0, 1, 2, 3].map((i) => <NoticeCardSkeleton key={i} />)}</View>
      ) : error && !data ? (
        <View style={styles.list}>{header}<ErrorState message={error} onRetry={retry} /></View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(n) => n.id}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <AppText variant="caption" color={colors.textMuted} style={styles.sectionTitle}>{section.title.toUpperCase()}</AppText>
          )}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.duration(240).delay(Math.min(index, 6) * 35)}>
              <NoticeCard notice={item} onPress={() => router.push({ pathname: '/notice/[id]', params: { id: item.id } })} />
            </Animated.View>
          )}
          ItemSeparatorComponent={() => <View style={styles.gap} />}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <AppText color={colors.textMuted} style={styles.empty}>
              {query ? `No notices match "${query.trim()}".` : EMPTY[filter]}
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
  list: { paddingHorizontal: layout.screenPadding, paddingBottom: space.xl, gap: space.sm + 2 },
  header: { gap: space.md - 4, paddingTop: space.sm, paddingBottom: space.xs },
  title: { textAlign: 'center' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    minHeight: 48,
    paddingHorizontal: space.md - 2,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, ...typeScale.body, color: colors.text, paddingVertical: space.sm },
  bleed: { marginHorizontal: -layout.screenPadding },
  chips: { gap: space.sm, paddingHorizontal: layout.screenPadding },
  chip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: space.md, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  sectionTitle: { marginTop: space.md, marginBottom: space.sm, letterSpacing: 0.6 },
  gap: { height: space.sm + 2 },
  empty: { paddingVertical: space.xl, textAlign: 'center' },
});
