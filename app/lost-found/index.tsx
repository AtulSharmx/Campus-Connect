import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { BackBar } from '@/components/BackBar';
import { Button } from '@/components/Button';
import { ErrorState } from '@/components/ErrorState';
import { PressableScale } from '@/components/PressableScale';
import { Skeleton } from '@/components/Skeleton';
import { shortDate } from '@/lib/dates';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { lfCategory, loadLostFound } from '@/services/communityService';
import type { LfItem } from '@/types/database';
import { colors, layout, radius, space } from '@/theme';

type Tab = 'all' | 'lost' | 'found' | 'mine';
const TABS: { key: Tab; label: string; test: (i: LfItem) => boolean }[] = [
  { key: 'all', label: 'All', test: (i) => i.status === 'open' },
  { key: 'lost', label: 'Lost', test: (i) => i.status === 'open' && i.kind === 'lost' },
  { key: 'found', label: 'Found', test: (i) => i.status === 'open' && i.kind === 'found' },
  { key: 'mine', label: 'My posts', test: (i) => i.is_mine },
];

export default function LostFoundScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadLostFound);
  const [tab, setTab] = useState<Tab>('all');
  useReloadOnFocus(reload);
  const shown = useMemo(() => (data ?? []).filter(TABS.find((t) => t.key === tab)!.test), [data, tab]);

  const header = (
    <View style={styles.header}>
      <AppText variant="largeTitle" accessibilityRole="header" style={styles.center}>Lost & Found</AppText>
      <AppText color={colors.textMuted} style={styles.center}>Lost something on campus, or found something? Post it here. Handovers happen in person.</AppText>
      <View style={styles.actions}>
        <View style={styles.flex}><Button label="I lost something" onPress={() => router.push('/lost-found/new?kind=lost' as Href)} /></View>
        <View style={styles.flex}><Button variant="secondary" label="I found something" onPress={() => router.push('/lost-found/new?kind=found' as Href)} /></View>
      </View>
      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map((t) => {
          const on = t.key === tab;
          return (
            <Pressable key={t.key} onPress={() => setTab(t.key)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[styles.tab, on && styles.tabOn]}>
              <AppText variant="smallMedium" color={on ? colors.onPrimary : colors.text}>{t.label}</AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      <BackBar label="Home" fallback="/" />
      {loading ? (
        <View style={styles.list}>{header}{[0, 1, 2].map((i) => <Skeleton key={i} height={84} round={radius.lg} />)}</View>
      ) : error && !data ? (
        <View style={styles.list}>{header}<ErrorState message={error} onRetry={retry} /></View>
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(i) => i.id}
          ListHeaderComponent={header}
          renderItem={({ item, index }) => <ItemRow item={item} index={index} />}
          ItemSeparatorComponent={() => <View style={styles.gap} />}
          ListEmptyComponent={
            <AppText color={colors.textMuted} style={styles.empty}>
              {tab === 'mine' ? "You haven't posted anything yet." : 'Nothing here right now. That is good news.'}
            </AppText>
          }
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.navy} colors={[colors.navy]} />}
        />
      )}
    </SafeAreaView>
  );
}

function ItemRow({ item, index }: { item: LfItem; index: number }) {
  const cat = lfCategory(item.category);
  const lost = item.kind === 'lost';
  return (
    <Animated.View entering={FadeInDown.duration(220).delay(Math.min(index, 6) * 30)}>
      <PressableScale
        onPress={() => router.push({ pathname: '/lost-found/[id]', params: { id: item.id } })}
        accessibilityLabel={`${lost ? 'Lost' : 'Found'}: ${item.title}${item.place_text ? `, ${item.place_text}` : ''}`}
        style={styles.card}>
        {item.photo_url ? (
          <Image source={item.photo_url} style={styles.thumb} contentFit="cover" transition={200} accessibilityIgnoresInvertColors />
        ) : (
          <View style={[styles.thumb, styles.icon]}><Feather name={cat.icon} size={22} color={colors.navy} /></View>
        )}
        <View style={styles.flex}>
          <View style={styles.row}>
            <View style={[styles.kind, lost ? styles.kindLost : styles.kindFound]}>
              <AppText variant="caption" color={lost ? colors.danger : colors.successText}>{lost ? 'Lost' : 'Found'}</AppText>
            </View>
            {item.status !== 'open' && <AppText variant="caption" color={colors.textMuted}>{item.status === 'resolved' ? 'Closed' : 'Hidden by the team'}</AppText>}
            {item.is_mine && item.pending_claims > 0 && (
              <AppText variant="caption" color={colors.blueText}>{item.pending_claims} new {item.pending_claims === 1 ? 'reply' : 'replies'}</AppText>
            )}
          </View>
          <AppText variant="bodyMedium" numberOfLines={1}>{item.title}</AppText>
          <AppText variant="small" color={colors.textMuted} numberOfLines={1}>
            {[item.place_text, shortDate(item.happened_on), item.is_mine ? 'You' : item.poster].filter(Boolean).join(' · ')}
          </AppText>
        </View>
        <Feather name="chevron-right" size={18} color={colors.textFaint} />
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1, gap: 2 },
  list: { paddingHorizontal: layout.screenPadding, paddingBottom: space.xl, gap: space.sm + 2 },
  header: { gap: space.md - 4, paddingBottom: space.xs },
  center: { textAlign: 'center' },
  actions: { flexDirection: 'row', gap: space.sm },
  tabs: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
  tab: { minHeight: 40, justifyContent: 'center', paddingHorizontal: space.md, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  tabOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  card: { flexDirection: 'row', alignItems: 'center', gap: space.md - 4, padding: space.md - 4, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  thumb: { width: 56, height: 56, borderRadius: radius.md, backgroundColor: colors.skeleton },
  icon: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  kind: { paddingHorizontal: space.sm, paddingVertical: 1, borderRadius: radius.pill },
  kindLost: { backgroundColor: colors.dangerTint },
  kindFound: { backgroundColor: colors.successTint },
  gap: { height: space.sm },
  empty: { paddingVertical: space.xl, textAlign: 'center' },
});
