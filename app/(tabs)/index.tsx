import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useEffect, useState, type ComponentProps } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { ErrorState } from '@/components/ErrorState';
import { PressableScale } from '@/components/PressableScale';
import { SectionHeader } from '@/components/SectionHeader';
import { useAuth } from '@/features/auth/AuthProvider';
import { firstName } from '@/features/auth/validation';
import { clearReturning, loginIdForSession, markLoginSeen, takeReturning } from '@/features/auth/welcomeBack';
import { ClubCard, HomeSkeleton, NoticeCarousel, NoticeRow, WaveHand } from '@/features/home/HomeParts';
import { NavRow } from '@/components/NavRow';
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
  'Aaj campus mein kuch naya try karo.',
  'Ek chai, aur thodi si campus news.',
];

// Never show the same line twice in a row, so it does not feel copied from last time.
// "Again" only makes sense for a returning account.
let lastHello = '';
function nextHello(returning: boolean) {
  const pool = returning ? HELLOS : HELLOS.filter((line) => line !== 'Good to see you again.');
  let line = pool[Math.floor(Math.random() * pool.length)];
  if (line === lastHello) line = pool[(pool.indexOf(line) + 1) % pool.length];
  lastHello = line;
  return line;
}

// Campus tools complement the Ask Me and Clubs tabs.
const QUICK: { title: string; hint: string; icon: IconName; tint: { bg: string; fg: string }; go: () => void }[] = [
  { title: 'Find a place', hint: 'Explore campus', icon: 'map-pin', tint: colors.hues[2], go: () => router.push('/places') },
  { title: 'Lost & Found', hint: 'Lost it? Found it?', icon: 'search', tint: colors.hues[5], go: () => router.push('/lost-found' as Href) },
  { title: 'Polls', hint: 'Have your say', icon: 'bar-chart-2', tint: colors.hues[1], go: () => router.push('/polls' as Href) },
  { title: 'Campus Voice', hint: 'Tell us privately', icon: 'message-square', tint: colors.hues[4], go: () => router.push('/voice' as Href) },
];

export default function HomeScreen() {
  const { profile, session } = useAuth();
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadHome);
  // Set by the login screen just before this opens; only true for an account used before.
  const [welcomeBack] = useState(takeReturning);
  const [hello] = useState(() => nextHello(welcomeBack));
  useReloadOnFocus(reload); // e.g. after following a club
  useEffect(() => {
    // Shown once. The first successful visit (including signup) records this login.
    if (welcomeBack) clearReturning();
    const loginId = loginIdForSession(session?.user.email);
    if (loginId) markLoginSeen(loginId).catch(() => {});
  }, [welcomeBack, session?.user.email]);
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
            <AppText variant="heading" color={colors.navy} style={styles.brandTitle}>Campus Connect</AppText>
            <AppText variant="caption" color={colors.textMuted}>For SGT students</AppText>
          </View>
          <NotificationBell />
          <PressableScale onPress={() => router.navigate('/me')} accessibilityLabel="Your profile" containerStyle={styles.headerTouch} style={styles.avatar}>
            <AppText variant="heading" color={colors.navy}>{(name[0] ?? '?').toUpperCase()}</AppText>
          </PressableScale>
        </View>

        <View style={styles.hello}>
          <Image source={require('../../assets/images/logo-mark.png')} style={styles.helloMark} contentFit="contain" accessible={false} />
          <View style={styles.helloRow}>
            <AppText variant="title" color={colors.navy} accessibilityRole="header" style={styles.flexShrink}>
              {welcomeBack ? 'Welcome back' : greeting()}{name ? `, ${name}` : ''}
            </AppText>
            <WaveHand />
          </View>
          <AppText variant="small" color={colors.textMuted} numberOfLines={1}>{hello}</AppText>
        </View>

        <PressableScale
          onPress={() => router.navigate({ pathname: '/ask', params: { focus: '1' } })}
          accessibilityRole="search"
          accessibilityLabel="Ask anything about campus"
          style={styles.search}>
          <Feather name="search" size={18} color={colors.textMuted} />
          <AppText color={colors.textMuted} style={styles.flex}>Ask anything about campus</AppText>
          <View style={styles.searchGo}><Feather name="arrow-right" size={16} color={colors.navy} /></View>
        </PressableScale>

        {profile?.role === 'club_head' && <ClubHeadCard />}

        {loading && <HomeSkeleton />}
        {error && !loading && <ErrorState message={error} onRetry={retry} />}

        {data && !loading && (
          <>
            {data.pinned.length > 0 && (
              <View style={styles.section}>
                <SectionHeader title="Important notices" icon="volume-2" actionLabel="See all" onAction={openNotices} />
                <NoticeCarousel notices={data.pinned} important onOpen={openNotice} />
              </View>
            )}

            {data.events.length > 0 && (
              <View style={styles.section}>
                <SectionHeader title="Today and this week" icon="calendar" actionLabel="See all" onAction={openNotices} />
                <NoticeCarousel notices={data.events} onOpen={openNotice} />
              </View>
            )}

          </>
        )}

        <View style={styles.grid}>
          {QUICK.map((q) => (
            <PressableScale key={q.title} onPress={q.go} accessibilityLabel={`${q.title}. ${q.hint}`} containerStyle={styles.tileWrap} style={styles.quick}>
              <View style={[styles.quickIcon, { backgroundColor: q.tint.bg }]}>
                <Feather name={q.icon} size={20} color={q.tint.fg} />
              </View>
              <View style={styles.quickText}>
                <View>
                  <AppText variant="bodyMedium">{q.title}</AppText>
                </View>
                <AppText variant="small" color={colors.textMuted} numberOfLines={2}>{q.hint}</AppText>
              </View>
            </PressableScale>
          ))}
        </View>

        <View style={styles.section}>
          <NavRow icon="user-plus" title="Find teammates" subtitle="Find a partner or team members" onPress={() => router.push('/teammates' as Href)} />
        </View>

        {data && !loading && (
          <>

            {data.recruiting.length > 0 && (
              <View style={styles.section}>
                <SectionHeader title="Clubs recruiting" icon="users" actionLabel="See all" onAction={openClubs} />
                {data.recruiting.length === 1 ? (
                  <ClubCard club={data.recruiting[0]} following={data.following.has(data.recruiting[0].id)} onPress={() => openClub(data.recruiting[0].id)} horizontal />
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.tiles}>
                    {data.recruiting.map((c) => (
                      <ClubCard key={c.id} club={c} following={data.following.has(c.id)} onPress={() => openClub(c.id)} />
                    ))}
                  </ScrollView>
                )}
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

            {data.asked.length > 0 && (
              <View style={styles.section}>
                <SectionHeader title="Students are asking" icon="trending-up" />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips}>
                  {data.asked.map((q) => (
                    <PressableScale key={q} onPress={() => askQuestion(q)} accessibilityLabel={`Ask: ${q}`} style={styles.chip}>
                      <AppText variant="smallMedium" numberOfLines={2}>{q.replace(/^\[Sample\]\s*/, '')}</AppText>
                    </PressableScale>
                  ))}
                </ScrollView>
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
  content: { paddingTop: space.sm, paddingBottom: space.xl, gap: space.md + 4 },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: layout.screenPadding, paddingVertical: space.xs },
  logo: { width: 34, height: 34 },
  brandTitle: { marginBottom: 3, fontSize: 17, lineHeight: 23 },
  headerTouch: { width: layout.minTouch, height: layout.minTouch, alignItems: 'center', justifyContent: 'center' },
  avatar: {
    width: layout.minTouch - space.xs,
    height: layout.minTouch - space.xs,
    borderRadius: (layout.minTouch - space.xs) / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.blueTint,
  },
  hello: {
    marginHorizontal: layout.screenPadding,
    marginTop: -space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.md - 4,
    gap: space.xs,
    borderRadius: radius.xl,
    backgroundColor: colors.blueTint,
    overflow: 'hidden',
  },
  helloMark: { position: 'absolute', right: -18, bottom: -22, width: 88, height: 88, opacity: 0.07 },
  helloRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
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
    gap: space.sm,
    minHeight: 96,
    padding: space.md - 4,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  quickText: { gap: 2 },
  section: { paddingHorizontal: layout.screenPadding },
  stack: { gap: space.sm + 2 },
  bleed: { marginHorizontal: -layout.screenPadding },
  tiles: { gap: space.sm + 2, paddingHorizontal: layout.screenPadding, paddingBottom: space.xs },
  chips: { gap: space.sm, paddingHorizontal: layout.screenPadding },
  chip: {
    maxWidth: 260,
    minHeight: layout.minTouch,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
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
