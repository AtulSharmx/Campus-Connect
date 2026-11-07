import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useState, type ComponentProps } from 'react';
import { Linking, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { BackBar } from '@/components/BackBar';
import { ErrorState } from '@/components/ErrorState';
import { InlineNotice } from '@/components/InlineNotice';
import { Monogram } from '@/components/Monogram';
import { PressableScale } from '@/components/PressableScale';
import { Skeleton } from '@/components/Skeleton';
import { StatusPill } from '@/components/StatusDot';
import { NoticeRow } from '@/features/home/HomeParts';
import { shortDate } from '@/lib/dates';
import { friendlyError, useLoader } from '@/lib/useLoader';
import { isSparse, loadClub, setFollow, sourceLabel } from '@/services/clubService';
import { placeAddress } from '@/services/placeService';
import { colors, layout, radius, space } from '@/theme';

type IconName = ComponentProps<typeof Feather>['name'];

export default function ClubScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, refreshing, refresh, retry } = useLoader(useCallback(() => loadClub(id), [id]));
  const [following, setFollowing] = useState<boolean | null>(null);
  const [followError, setFollowError] = useState<string | null>(null);
  const isFollowing = following ?? data?.following ?? false;

  const toggleFollow = async () => {
    if (!data) return;
    const next = !isFollowing;
    setFollowing(next); // optimistic
    setFollowError(null);
    Haptics.selectionAsync();
    try {
      await setFollow(data.club.id, next);
    } catch (e) {
      setFollowing(!next);
      setFollowError(friendlyError(e));
    }
  };

  const back = <BackBar label="Clubs" fallback="/clubs" />;

  if (loading) {
    return (
      <SafeAreaView edges={['top']} style={styles.root}>
        {back}
        <View style={styles.body}>
          <View style={styles.hero}>
            <Skeleton width={64} height={64} round={19} />
            <View style={styles.heroText}><Skeleton width="60%" height={24} /><Skeleton width="40%" height={14} /></View>
          </View>
          <Skeleton height={180} round={radius.lg} />
          <Skeleton height={60} round={radius.lg} />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !data) {
    return (
      <SafeAreaView edges={['top']} style={styles.root}>
        {back}
        {error ? (
          <ErrorState message={error} onRetry={retry} />
        ) : (
          <View style={styles.body}>
            <AppText variant="title">Club not found</AppText>
            <AppText color={colors.textMuted}>This club may have been removed or is not published yet.</AppText>
          </View>
        )}
      </SafeAreaView>
    );
  }

  const { club, place, notices } = data;
  const source = sourceLabel(club);
  const recruitText = [club.recruitment_note, club.recruitment_last_date && `Last date: ${shortDate(club.recruitment_last_date)}`]
    .filter(Boolean)
    .join(' ');
  const facts: { icon: IconName; label: string; value: string | null }[] = [
    { icon: 'clock', label: 'Time needed', value: club.time_commitment },
    { icon: 'users', label: 'Who can join', value: club.eligibility },
    { icon: 'check-square', label: 'How selection works', value: club.selection_process },
    { icon: 'calendar', label: 'When they recruit', value: recruitText || null },
    { icon: 'map-pin', label: 'Where to find them', value: place ? placeAddress(place) || place.name : null },
  ];
  const knownFacts = facts.filter((f) => f.value);
  const people = [
    club.president_name && { role: 'President', name: club.president_name },
    club.faculty_coordinator && { role: 'Faculty coordinator', name: club.faculty_coordinator },
  ].filter(Boolean) as { role: string; name: string }[];

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.root}>
      {back}
      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.navy} colors={[colors.navy]} />}>
        <View style={styles.hero}>
          <Monogram name={club.name} size={64} />
          <View style={styles.heroText}>
            <AppText variant="display" accessibilityRole="header">{club.name}</AppText>
            {!!(club.short_description || club.category) && (
              <AppText color={colors.textMuted}>{club.short_description ?? club.category}</AppText>
            )}
          </View>
        </View>
        {club.recruitment_status === 'info_coming' ? (
          <AppText variant="small" color={colors.textMuted}>Recruitment status has not been updated. Follow the club for its next notice.</AppText>
        ) : <StatusPill status={club.recruitment_status} />}

        {isSparse(club) && (
          <View style={styles.card}>
            <AppText variant="heading">Details coming soon</AppText>
            <AppText color={colors.textMuted}>
              We are collecting this club&apos;s details from its members. Follow it to see its news as soon as it is added.
            </AppText>
          </View>
        )}

        {knownFacts.length > 0 && (
          <View style={[styles.card, styles.facts]}>
            {knownFacts.map((f, i) => (
              <View key={f.label} style={[styles.fact, i > 0 && styles.factBorder]}>
                <View style={styles.factIcon}><Feather name={f.icon} size={17} color={colors.navy} /></View>
                <View style={styles.factText}>
                  <AppText variant="caption" color={colors.textMuted}>{f.label}</AppText>
                  <AppText>{f.value}</AppText>
                </View>
              </View>
            ))}
          </View>
        )}

        {place && (
          <PressableScale
            onPress={() => router.push({ pathname: '/place/[id]', params: { id: place.id } })}
            accessibilityRole="link"
            accessibilityLabel={`Where is ${club.name}? ${place.name}`}
            style={styles.whereLink}>
            <Feather name="map" size={16} color={colors.blueText} />
            <AppText variant="smallMedium" color={colors.blueText}>Show on Find a place</AppText>
          </PressableScale>
        )}

        {!!club.what_you_do?.length && (
          <View style={styles.section}>
            <AppText variant="heading">What you will do</AppText>
            {club.what_you_do.map((w) => (
              <View key={w} style={styles.bullet}>
                <View style={styles.dot} />
                <AppText style={styles.flex}>{w}</AppText>
              </View>
            ))}
          </View>
        )}

        {!!club.events?.length && (
          <View style={styles.section}>
            <AppText variant="heading">Events this year</AppText>
            <View style={styles.chips}>
              {club.events.map((e) => (
                <View key={e} style={styles.chip}><AppText variant="smallMedium">{e}</AppText></View>
              ))}
            </View>
          </View>
        )}

        {people.length > 0 && (
          <View style={styles.section}>
            <AppText variant="heading">People</AppText>
            {people.map((p) => (
              <AppText key={p.role}>
                <AppText color={colors.textMuted}>{p.role}: </AppText>{p.name}
              </AppText>
            ))}
          </View>
        )}

        <View style={[styles.source, !source.confirmed && styles.sourcePending]}>
          <Feather name={source.confirmed ? 'check-circle' : 'info'} size={15} color={source.confirmed ? colors.successText : colors.textMuted} />
          <AppText variant="small" color={source.confirmed ? colors.successText : colors.textMuted} style={styles.flex}>
            {source.text}
          </AppText>
        </View>

        {notices.length > 0 && (
          <View style={styles.section}>
            <AppText variant="heading">From {club.name}</AppText>
            <View style={styles.stack}>
              {notices.map((n) => <NoticeRow key={n.id} notice={n} showDay onPress={() => router.push({ pathname: '/notice/[id]', params: { id: n.id } })} />)}
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.actions}>
        {!!followError && <InlineNotice tone="error" text={followError} />}
        <View style={styles.actionRow}>
          <PressableScale
            onPress={toggleFollow}
            accessibilityState={{ selected: isFollowing }}
            accessibilityLabel={isFollowing ? `Following ${club.name}. Tap to unfollow` : `Follow ${club.name}`}
            containerStyle={styles.flex}
            style={[styles.btn, isFollowing ? styles.btnQuiet : styles.btnPrimary]}>
            <Feather name={isFollowing ? 'check' : 'plus'} size={18} color={isFollowing ? colors.navy : colors.onPrimary} />
            <AppText variant="bodyMedium" color={isFollowing ? colors.navy : colors.onPrimary}>
              {isFollowing ? 'Following' : 'Follow'}
            </AppText>
          </PressableScale>
          {!!club.register_url && (
            <PressableScale
              onPress={() => WebBrowser.openBrowserAsync(club.register_url!)}
              accessibilityRole="link"
              accessibilityLabel={`Register for ${club.name}`}
              containerStyle={styles.flex}
              style={[styles.btn, styles.btnPrimary]}>
              <Feather name="edit-3" size={17} color={colors.onPrimary} />
              <AppText variant="bodyMedium" color={colors.onPrimary}>Register</AppText>
            </PressableScale>
          )}
          {!!club.instagram_url && (
            <PressableScale
              onPress={() => Linking.openURL(club.instagram_url!)}
              accessibilityRole="link"
              accessibilityLabel={`${club.name} on Instagram`}
              style={[styles.btn, styles.btnIcon]}>
              <Feather name="instagram" size={20} color={colors.navy} />
            </PressableScale>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  body: { paddingHorizontal: layout.screenPadding, paddingBottom: space.xl, gap: space.md },
  hero: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingTop: space.xs },
  heroText: { flex: 1, gap: 2 },
  card: { padding: space.md, gap: space.xs, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  facts: { paddingVertical: space.xs, gap: 0 },
  fact: { flexDirection: 'row', gap: space.md - 4, paddingVertical: space.md - 4, alignItems: 'flex-start' },
  factBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  factIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint },
  factText: { flex: 1, gap: 1 },
  section: { gap: space.sm },
  whereLink: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: layout.minTouch, marginTop: -space.sm },
  bullet: { flexDirection: 'row', gap: space.sm + 2, alignItems: 'flex-start' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.blue, marginTop: 9 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: { paddingHorizontal: space.md - 4, paddingVertical: space.sm - 2, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  stack: { gap: space.sm + 2 },
  source: { flexDirection: 'row', gap: space.sm, padding: space.md - 4, borderRadius: radius.md, backgroundColor: colors.successTint, alignItems: 'flex-start' },
  sourcePending: { backgroundColor: colors.surfaceMuted },
  actions: { gap: space.sm, paddingHorizontal: layout.screenPadding, paddingTop: space.sm + 2, paddingBottom: space.sm, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
  actionRow: { flexDirection: 'row', gap: space.sm + 2 },
  btn: { minHeight: 52, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  btnPrimary: { backgroundColor: colors.navy },
  btnQuiet: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
  btnIcon: { width: 52, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
});
