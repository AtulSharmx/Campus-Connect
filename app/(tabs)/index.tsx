import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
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
import { colors, layout, radius, space } from '@/theme';

// Notice and place screens arrive in stage 4; until then notice taps open the Notices tab.
const openClubs = () => router.navigate('/clubs');
const openClub = (id: string) => router.push({ pathname: '/club/[id]', params: { id } });
const openNotices = () => router.navigate('/notices');

export default function HomeScreen() {
  const { profile } = useAuth();
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadHome);
  useReloadOnFocus(reload); // e.g. after following a club
  const name = profile ? firstName(profile.full_name) : '';
  const empty = data && !data.events.length && !data.pinned.length && !data.recruiting.length && !data.latest.length;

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
          onPress={() => router.navigate('/ask')}
          accessibilityRole="search"
          accessibilityLabel="Ask anything about campus"
          style={styles.search}>
          <Feather name="search" size={18} color={colors.textMuted} />
          <AppText color={colors.textFaint}>Ask anything about campus</AppText>
        </PressableScale>

        {loading && <HomeSkeleton />}
        {error && !loading && <ErrorState message={error} onRetry={retry} />}

        {data && !loading && (
          <>
            {data.events.length > 0 && (
              <View style={styles.section}>
                <SectionHeader title="Today and this week" />
                <View style={styles.stack}>
                  {data.events.map((n) => <NoticeRow key={n.id} notice={n} showDay onPress={openNotices} />)}
                </View>
              </View>
            )}

            {data.pinned.length > 0 && (
              <View style={styles.section}>
                <SectionHeader title="Important" />
                <View style={styles.stack}>
                  {data.pinned.map((n) => <PinnedCard key={n.id} notice={n} onPress={openNotices} />)}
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

            {/* "Find a place" chips join Home in stage 4, together with the places screen they open. */}

            {data.latest.length > 0 && (
              <View style={styles.section}>
                <SectionHeader title="Latest notices" actionLabel="See all" onAction={openNotices} />
                <View style={styles.stack}>
                  {data.latest.map((n) => <NoticeRow key={n.id} notice={n} onPress={openNotices} />)}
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
  section: { paddingHorizontal: layout.screenPadding },
  stack: { gap: space.sm + 2 },
  bleed: { marginHorizontal: -layout.screenPadding },
  tiles: { gap: space.sm + 2, paddingHorizontal: layout.screenPadding, paddingBottom: space.xs },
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
