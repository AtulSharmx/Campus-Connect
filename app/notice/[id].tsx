import Feather from '@expo/vector-icons/Feather';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { BackBar } from '@/components/BackBar';
import { ErrorState } from '@/components/ErrorState';
import { Monogram } from '@/components/Monogram';
import { NoticeImage } from '@/components/NoticeImage';
import { PressableScale } from '@/components/PressableScale';
import { EventCard, NoticeSkeleton, PlaceCard } from '@/features/notices/NoticeDetailParts';
import { isHolidayNotice, noticeDateRange, noticeTitle } from '@/features/notices/presentation';
import { shortDate } from '@/lib/dates';
import { useLoader } from '@/lib/useLoader';
import { loadNotice } from '@/services/noticeService';
import { colors, layout, radius, space } from '@/theme';

// Blocks settle in one after another, briefly; Reanimated skips this under Reduce Motion.
const enter = (i: number) => FadeInDown.duration(240).delay(40 * i);

export default function NoticeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, retry } = useLoader(useCallback(() => loadNotice(id), [id]));

  const share = () => {
    if (data) Share.share({ title: data.title, message: `${data.title}\n\n${data.body}` }).catch(() => {});
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.root}>
      <View style={styles.top}>
        <View style={styles.flex}><BackBar label="Notices" fallback="/notices" /></View>
        {data && (
          <Pressable onPress={share} accessibilityRole="button" accessibilityLabel="Share this notice" hitSlop={8} style={({ pressed }) => [styles.share, pressed && styles.pressed]}>
            <Feather name="share" size={20} color={colors.blueText} />
          </Pressable>
        )}
      </View>
      {loading ? (
        <NoticeSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !data ? (
        <View style={styles.body}>
          <AppText variant="title">Notice not found</AppText>
          <AppText color={colors.textMuted}>It may have expired or been removed.</AppText>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.body}>
          <Animated.View entering={enter(0)} style={styles.head}>
            <PressableScale
              onPress={() => data.club_id && router.push({ pathname: '/club/[id]', params: { id: data.club_id } })}
              disabled={!data.club_id}
              accessibilityRole={data.club_id ? 'link' : 'text'}
              accessibilityLabel={`From ${data.source}, posted ${shortDate(data.created_at)}`}
              style={styles.source}>
              {data.scope === 'university' ? (
                <View style={styles.uni}><Feather name="award" size={18} color={colors.navy} /></View>
              ) : (
                <Monogram name={data.source} size={40} />
              )}
              <View style={styles.flex}>
                <AppText variant="smallMedium">{data.source}</AppText>
                <AppText variant="caption" color={colors.textMuted}>Posted {shortDate(data.created_at)}</AppText>
              </View>
              {!!data.club_id && <Feather name="chevron-right" size={18} color={colors.textFaint} />}
            </PressableScale>
            <AppText variant="display" accessibilityRole="header">{noticeTitle(data.title)}</AppText>
          </Animated.View>

          {data.event_date && (
            <Animated.View entering={enter(1)}>
              <EventCard noticeId={data.id} date={data.event_date} source={data.source} allowGoing={!isHolidayNotice(data.title)} dateRange={noticeDateRange(data.title, data.event_date)} />
            </Animated.View>
          )}

          {!!data.image_url && (
            <Animated.View entering={enter(2)}>
              <NoticeImage key={data.image_url} uri={data.image_url} title={data.title} />
            </Animated.View>
          )}

          <Animated.View entering={enter(3)}>
            <AppText style={styles.text} selectable>{data.body}</AppText>
          </Animated.View>

          {data.place && (
            <Animated.View entering={enter(4)}>
              <PlaceCard place={data.place} />
            </Animated.View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', paddingRight: space.sm },
  share: { width: layout.minTouch, height: layout.minTouch, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  body: { paddingHorizontal: layout.screenPadding, paddingTop: space.sm, paddingBottom: space.xl, gap: space.lg },
  head: { gap: space.md },
  source: { flexDirection: 'row', alignItems: 'center', gap: space.md - 4, minHeight: layout.minTouch },
  uni: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint },
  image: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.lg, backgroundColor: colors.skeleton },
  text: { fontSize: 17, lineHeight: 27, letterSpacing: 0.1 },
});
