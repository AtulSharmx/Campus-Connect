import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { ErrorState } from '@/components/ErrorState';
import { PressableScale } from '@/components/PressableScale';
import { SectionHeader } from '@/components/SectionHeader';
import { useAuth } from '@/features/auth/AuthProvider';
import { firstName } from '@/features/auth/validation';
import { ClubCard, HomeSkeleton, NoticeCarousel, NoticeRow, WaveHand } from '@/features/home/HomeParts';
import { NotificationBell } from '@/features/notifications/NotificationBell';
import { ClubHeadCard } from '@/features/home/ClubHeadCard';
import { greeting } from '@/lib/dates';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadHome } from '@/services/homeService';
import { colors, layout, radius, space } from '@/theme';

const openClubs = () => router.navigate('/clubs');
const openClub = (id: string) => router.push({ pathname: '/club/[id]', params: { id } });
const openNotices = () => router.navigate('/notices');
const openNotice = (id: string) => router.push({ pathname: '/notice/[id]', params: { id } });
const askQuestion = (q: string) => router.navigate({ pathname: '/ask', params: { q, n: String(Date.now()) } });

type IconName = ComponentProps<typeof Feather>['name'];

// One is picked each time Home opens, so the greeting feels less like a template.
const HELLOS = [
  'Hope your day is going well.',
  'Kya plan hai aaj?',
  'Good to see you again.',
  'Chalo, aaj kya chal raha hai?',
  'Nice to have you here.',
  'Sab badhiya? Dekho kya naya hai.',
];

// The four boxes under the search bar. Ask Me and Clubs are tabs too; these are shortcuts.
const QUICK: { title: string; hint: string; icon: IconName; tint: { bg: string; fg: string }; go: () => void; isNew?: boolean }[] = [
  { title: 'Ask Me', hint: 'Answers about campus', icon: 'message-circle', tint: colors.hues[3], go: () => router.navigate('/ask') },
  { title: 'Polls', hint: 'Vote on campus questions', icon: 'bar-chart-2', tint: colors.hues[1], go: () => router.push('/polls' as Href), isNew: true },
  { title: 'Find a place', hint: 'Library, canteen and more', icon: 'map-pin', tint: colors.hues[2], go: () => router.push('/places') },
  { title: 'Clubs', hint: 'Find a club to join', icon: 'users', tint: colors.hues[0], go: openClubs },
  { title: 'Lost & Found', hint: 'Lost it? Found it?', icon: 'search', tint: colors.hues[5], go: () => router.push('/lost-found' as Href), isNew: true },
  { title: 'Campus Voice', hint: 'Tell the team, privately', icon: 'message-square', tint: colors.hues[4], go: () => router.push('/voice' as Href), isNew: true },
];

export default function HomeScreen() {
  const { profile } = useAuth();
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadHome);
  const [hello] = useState(() => HELLOS[Math.floor(Math.random() * HELLOS.length)]);
  useReloadOnFocus(reload); // e.g. after following a club
  const name = profile ? firstName(profile.full_name) : '';
  const empty = data && !data.events.length && !data.pinned.length && !data.recruiting.length && !data.latest.length;

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.navy} colors={[colors.navy]} />}>
        <View style={styles.top}>
          <Image source={require('../../assets/images/logo-mark.png')} style={styles.logo} contentFit="contain" accessibilityIgnoresInvertColors />
          <View style={styles.flex}>
            <AppText variant="heading" color={colors.navy}>Campus Connect</AppText>
            <AppText variant="caption" color={colors.textMuted}>For SGT students</AppText>
          </View>
          <NotificationBell />
          <PressableScale onPress={() => router.navigate('/me')} accessibilityLabel="Your profile" style={styles.avatar}>
            <AppText variant="heading" color={colors.navy}>{(name[0] ?? '?').toUpperCase()}</AppText>
          </PressableScale>
        </View>

        <View style={styles.hello}>
          <Image source={require('../../assets/images/logo-mark.png')} style={styles.helloMark} contentFit="contain" accessible={false} />
          <View style={styles.helloRow}>
            <AppText variant="bodyMedium" color={colors.navy}>{greeting()}</AppText>
            <WaveHand />
          </View>
          <AppText variant="largeTitle" color={colors.navy} accessibilityRole="header" numberOfLines={1} style={styles.helloName}>
            {name || 'Welcome'}
          </AppText>
          <AppText color={colors.textMuted} numberOfLines={1}>{hello}</AppText>
        </View>

        <PressableScale
          onPress={() => router.navigate({ pathname: '/ask', params: { focus: '1' } })}
          accessibilityRole="search"
          accessibilityLabel="Ask anything about campus"
          style={styles.search}>
          <Feather name="search" size={18} color={colors.textMuted} />
          <AppText color={colors.textFaint} style={styles.flex}>Ask anything about campus</AppText>
          <View style={styles.searchGo}><Feather name="arrow-right" size={16} color={colors.navy} /></View>
        </PressableScale>

        {profile?.role === 'club_head' && <ClubHeadCard />}

        <View style={styles.grid}>
          {QUICK.map((q) => (
            <PressableScale key={q.title} onPress={q.go} accessibilityLabel={`${q.title}. ${q.hint}`} containerStyle={styles.tileWrap} style={styles.quick}>
              <View style={[styles.quickIcon, { backgroundColor: q.tint.bg }]}>
                <Feather name={q.icon} size={20} color={q.tint.fg} />
              </View>
              <View style={styles.quickText}>
                <View style={styles.quickTitleRow}>
                  <AppText variant="bodyMedium" numberOfLines={1} style={styles.flexShrink}>{q.title}</AppText>
                  {q.isNew && <View style={styles.newTag}><AppText variant="caption" color={colors.blueText}>New</AppText></View>}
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
                <SectionHeader title="Today and this week" icon="calendar" actionLabel="See all" onAction={openNotices} />
                <NoticeCarousel notices={data.events} onOpen={openNotice} />
              </View>
            )}

            {data.pinned.length > 0 && (
              <View style={styles.section}>
                <SectionHeader title="Important notices" icon="volume-2" actionLabel="See all" onAction={openNotices} />
                <NoticeCarousel notices={data.pinned} important onOpen={openNotice} />
              </View>
            )}

            {data.asked.length > 0 && (
              <View style={styles.section}>
                <SectionHeader title="Students are asking" icon="trending-up" />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips}>
                  {data.asked.map((q) => (
                    <PressableScale key={q} onPress={() => askQuestion(q)} accessibilityLabel={`Ask: ${q}`} style={styles.chip}>
                      <AppText variant="smallMedium" numberOfLines={1}>{q.replace(/^\[Sample\]\s*/, '')}</AppText>
                    </PressableScale>
                  ))}
                </ScrollView>
              </View>
            )}

            {data.recruiting.length > 0 && (
              <View style={styles.section}>
                <SectionHeader title="Taking members" icon="users" actionLabel="See all" onAction={openClubs} />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.tiles}>
                  {data.recruiting.map((c) => (
                    <ClubCard key={c.id} club={c} following={data.following.has(c.id)} onPress={() => openClub(c.id)} />
                  ))}
                </ScrollView>
              </View>
            )}

            {data.latest.length > 0 && (
              <View style={styles.section}>
                <SectionHeader title="Latest notices" icon="bell" actionLabel="See all" onAction={openNotices} />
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
  flexShrink: { flexShrink: 1 },
  content: { paddingTop: space.sm, paddingBottom: space.xl, gap: space.lg },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2, paddingHorizontal: layout.screenPadding },
  logo: { width: 38, height: 38 },
  avatar: {
    width: layout.minTouch,
    height: layout.minTouch,
    borderRadius: layout.minTouch / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.blueTint,
  },
  hello: {
    marginHorizontal: layout.screenPadding,
    marginTop: -space.sm,
    padding: space.lg - 4,
    gap: 2,
    borderRadius: radius.xl,
    backgroundColor: colors.blueTint,
    overflow: 'hidden',
  },
  helloMark: { position: 'absolute', right: -18, bottom: -22, width: 130, height: 130, opacity: 0.12 },
  helloRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  helloName: { fontSize: 38, lineHeight: 44 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    minHeight: 52,
    marginHorizontal: layout.screenPadding,
    marginTop: -space.sm,
    paddingLeft: space.md,
    paddingRight: space.sm - 2,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchGo: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceMuted },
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
  newTag: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: radius.pill, backgroundColor: colors.blueTint },
  section: { paddingHorizontal: layout.screenPadding },
  stack: { gap: space.sm + 2 },
  bleed: { marginHorizontal: -layout.screenPadding },
  tiles: { gap: space.sm + 2, paddingHorizontal: layout.screenPadding, paddingBottom: space.xs },
  chips: { gap: space.sm, paddingHorizontal: layout.screenPadding },
  chip: {
    maxWidth: 260,
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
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
