import Feather from '@expo/vector-icons/Feather';
import { router, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { ErrorState } from '@/components/ErrorState';
import { PressableScale } from '@/components/PressableScale';
import { SectionHeader } from '@/components/SectionHeader';
import { useAuth } from '@/features/auth/AuthProvider';
import { firstName } from '@/features/auth/validation';
import { ClubTile, HomeSkeleton, NoticeRow, PinnedCard } from '@/features/home/HomeParts';
import { greeting } from '@/lib/dates';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadHome } from '@/services/homeService';
import { placeIcon } from '@/services/placeService';
import { colors, layout, radius, space } from '@/theme';

const openClubs = () => router.navigate('/clubs');
const openClub = (id: string) => router.push({ pathname: '/club/[id]', params: { id } });
const openNotices = () => router.navigate('/notices');
const openNotice = (id: string) => router.push({ pathname: '/notice/[id]', params: { id } });
const openPlaces = (category?: string) => router.push({ pathname: '/places', params: category ? { category } : {} });

// The four boxes under the search bar. Ask Me and Clubs are tabs too; these are shortcuts.
const QUICK: { title: string; hint: string; icon: ComponentProps<typeof Feather>['name']; tint: { bg: string; fg: string }; go: () => void; isNew?: boolean }[] = [
  { title: 'Ask Me', hint: 'Answers about campus', icon: 'message-circle', tint: colors.hues[3], go: () => router.navigate('/ask') },
  { title: 'Polls', hint: 'Vote on campus questions', icon: 'bar-chart-2', tint: colors.hues[1], go: () => router.push('/polls' as Href), isNew: true },
  { title: 'Find a place', hint: 'Library, canteen and more', icon: 'map-pin', tint: colors.hues[2], go: () => openPlaces() },
  { title: 'Clubs', hint: 'Find a club to join', icon: 'users', tint: colors.hues[0], go: openClubs },
];

export default function HomeScreen() {
  const { profile } = useAuth();
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadHome);
  useReloadOnFocus(reload); // e.g. after following a club
  const name = profile ? firstName(profile.full_name) : '';
  const empty = data && !data.events.length && !data.pinned.length && !data.recruiting.length && !data.latest.length && !data.placeCategories.length;

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.navy} colors={[colors.navy]} />
        }>
        <View style={styles.header}>
          <View style={styles.flex}>
            <AppText variant="small" color={colors.textMuted}>{greeting()}</AppText>
            <AppText variant="largeTitle" accessibilityRole="header" numberOfLines={1}>{name || 'Welcome'}</AppText>
          </View>
          <PressableScale onPress={() => router.navigate('/me')} accessibilityLabel="Your profile" style={styles.avatar}>
            <AppText variant="heading" color={colors.navy}>{(name[0] ?? '?').toUpperCase()}</AppText>
          </PressableScale>
        </View>

        <PressableScale
          onPress={() => router.navigate({ pathname: '/ask', params: { focus: '1' } })}
          accessibilityRole="search"
          accessibilityLabel="Ask anything about campus"
          style={styles.search}>
          <Feather name="search" size={18} color={colors.textMuted} />
          <AppText color={colors.textFaint}>Ask anything about campus</AppText>
        </PressableScale>

        <View style={styles.grid}>
          {QUICK.map((q) => (
            <PressableScale key={q.title} onPress={q.go} accessibilityLabel={`${q.title}. ${q.hint}`} containerStyle={styles.tileWrap} style={styles.quick}>
              <View style={[styles.quickIcon, { backgroundColor: q.tint.bg }]}>
                <Feather name={q.icon} size={20} color={q.tint.fg} />
              </View>
              <View style={styles.quickText}>
                <View style={styles.quickTitleRow}>
                  <AppText variant="bodyMedium" numberOfLines={1} style={styles.flexShrink}>{q.title}</AppText>
                  {q.isNew && (
                    <View style={styles.newTag}><AppText variant="caption" color={colors.blueText}>New</AppText></View>
                  )}
                </View>
                <AppText variant="small" color={colors.textMuted} numberOfLines={2}>{q.hint}</AppText>
              </View>
            </PressableScale>
          ))}
        </View>

        {loading && <HomeSkeleton />}
        {error && !loading && <ErrorState message={error} onRetry={retry} />}

        {data && !loading && (
          <>
            {data.events.length > 0 && (
              <View style={styles.section}>
                <SectionHeader title="Today and this week" />
                <View style={styles.stack}>
                  {data.events.map((n) => <NoticeRow key={n.id} notice={n} showDay onPress={() => openNotice(n.id)} />)}
                </View>
              </View>
            )}

            {data.pinned.length > 0 && (
              <View style={styles.section}>
                <SectionHeader title="Important" />
                <View style={styles.stack}>
                  {data.pinned.map((n) => <PinnedCard key={n.id} notice={n} onPress={() => openNotice(n.id)} />)}
                </View>
              </View>
            )}

            {data.recruiting.length > 0 && (
              <View style={styles.section}>
                <SectionHeader title="Taking members" actionLabel="All clubs" onAction={openClubs} />
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.bleed}
                  contentContainerStyle={styles.tiles}>
                  {data.recruiting.map((c) => <ClubTile key={c.id} club={c} onPress={() => openClub(c.id)} />)}
                </ScrollView>
              </View>
            )}

            {data.placeCategories.length > 0 && (
              <View style={styles.section}>
                <SectionHeader title="Find a place" actionLabel="All places" onAction={() => openPlaces()} />
                <View style={styles.chips}>
                  {data.placeCategories.map((c) => (
                    <PressableScale key={c} onPress={() => openPlaces(c)} hitSlop={{ top: 4, bottom: 4 }} accessibilityLabel={`Find a place: ${c}`} style={styles.chip}>
                      <Feather name={placeIcon(c)} size={15} color={colors.navy} />
                      <AppText variant="smallMedium">{c}</AppText>
                    </PressableScale>
                  ))}
                </View>
              </View>
            )}

            {data.latest.length > 0 && (
              <View style={styles.section}>
                <SectionHeader title="Latest notices" actionLabel="See all" onAction={openNotices} />
                <View style={styles.stack}>
                  {data.latest.map((n) => <NoticeRow key={n.id} notice={n} onPress={() => openNotice(n.id)} />)}
                </View>
              </View>
            )}

            {empty && (
              <View style={styles.empty}>
                <AppText variant="heading">Nothing new on campus yet</AppText>
                <AppText color={colors.textMuted}>
                  Club recruitment and notices will show up here as soon as they are added. Pull down to refresh.
                </AppText>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { paddingTop: space.sm, paddingBottom: space.xl, gap: space.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: layout.screenPadding },
  avatar: {
    width: layout.minTouch,
    height: layout.minTouch,
    borderRadius: layout.minTouch / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.blueTint,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    minHeight: 50,
    marginHorizontal: layout.screenPadding,
    marginTop: -space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm + 2, paddingHorizontal: layout.screenPadding, marginTop: -space.sm },
  tileWrap: { flexBasis: '47%', flexGrow: 1 },
  quick: {
    flex: 1,
    gap: space.sm + 2,
    minHeight: 112,
    padding: space.md - 4,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  quickText: { gap: 2 },
  quickTitleRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  flexShrink: { flexShrink: 1 },
  newTag: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: radius.pill, backgroundColor: colors.blueTint },
  section: { paddingHorizontal: layout.screenPadding },
  stack: { gap: space.sm + 2 },
  bleed: { marginHorizontal: -layout.screenPadding },
  tiles: { gap: space.sm + 2, paddingHorizontal: layout.screenPadding, paddingBottom: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm - 2,
    minHeight: 40,
    paddingHorizontal: space.md - 2,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  empty: {
    marginHorizontal: layout.screenPadding,
    gap: space.xs,
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
