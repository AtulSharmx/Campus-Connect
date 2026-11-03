import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { ErrorState } from '@/components/ErrorState';
import { NoticeCard, NoticeCardSkeleton } from '@/features/notices/NoticeCard';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import type { NoticeItem } from '@/services/homeService';
import { loadNotices } from '@/services/noticeService';
import { colors, layout, radius, space } from '@/theme';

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
  following: "Nothing from clubs you follow yet. Follow a club from its page to see its notices here first.",
};

export default function NoticesScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadNotices);
  const [filter, setFilter] = useState<Filter>('all');
  useReloadOnFocus(reload);

  const shown = useMemo(() => (data ?? []).filter(FILTERS.find((f) => f.key === filter)!.test), [data, filter]);

  const header = (
    <View style={styles.header}>
      <AppText variant="largeTitle" accessibilityRole="header">Notices</AppText>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.bleed}
        contentContainerStyle={styles.chips}
        accessibilityRole="tablist">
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
        <FlatList
          data={shown}
          keyExtractor={(n) => n.id}
          renderItem={({ item }) => (
            <NoticeCard notice={item} onPress={() => router.push({ pathname: '/notice/[id]', params: { id: item.id } })} />
          )}
          ListHeaderComponent={header}
          ListEmptyComponent={<AppText color={colors.textMuted} style={styles.empty}>{EMPTY[filter]}</AppText>}
          contentContainerStyle={styles.list}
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
  bleed: { marginHorizontal: -layout.screenPadding },
  chips: { gap: space.sm, paddingHorizontal: layout.screenPadding },
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  empty: { paddingVertical: space.xl, textAlign: 'center' },
});
