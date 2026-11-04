import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { BackBar } from '@/components/BackBar';
import { ErrorState } from '@/components/ErrorState';
import { Monogram } from '@/components/Monogram';
import { PressableScale } from '@/components/PressableScale';
import { Skeleton } from '@/components/Skeleton';
import { relativeDay, shortDate } from '@/lib/dates';
import { useLoader } from '@/lib/useLoader';
import { loadGoing, setGoing } from '@/services/communityService';
import { loadNotice } from '@/services/noticeService';
import { placeAddress } from '@/services/placeService';
import { colors, hueFor, layout, radius, space } from '@/theme';

export default function NoticeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, retry } = useLoader(useCallback(() => loadNotice(id), [id]));

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.root}>
      <BackBar label="Notices" fallback="/notices" />
      {loading ? (
        <View style={styles.body}>
          <Skeleton width={120} height={14} />
          <Skeleton width="85%" height={26} />
          <Skeleton height={160} round={radius.lg} />
        </View>
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !data ? (
        <View style={styles.body}>
          <AppText variant="title">Notice not found</AppText>
          <AppText color={colors.textMuted}>It may have expired or been removed.</AppText>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.body}>
          <PressableScale
            onPress={() => data.club_id && router.push({ pathname: '/club/[id]', params: { id: data.club_id } })}
            disabled={!data.club_id}
            accessibilityRole={data.club_id ? 'link' : 'text'}
            accessibilityLabel={`From ${data.source}`}
            style={styles.source}>
            {data.scope === 'university' ? (
              <View style={styles.uni}><Feather name="award" size={15} color={colors.navy} /></View>
            ) : (
              <Monogram name={data.source} size={30} />
            )}
            <AppText variant="smallMedium" style={styles.flex}>{data.source}</AppText>
            <AppText variant="caption" color={colors.textMuted}>Posted {shortDate(data.created_at)}</AppText>
          </PressableScale>

          <AppText variant="display" accessibilityRole="header">{data.title}</AppText>

          {data.event_date && (
            <View style={[styles.event, { backgroundColor: hueFor(data.source).bg }]}>
              <Feather name="calendar" size={16} color={hueFor(data.source).fg} />
              <AppText variant="smallMedium" color={hueFor(data.source).fg}>Event: {relativeDay(data.event_date)}</AppText>
            </View>
          )}
          {data.event_date && <GoingButton noticeId={data.id} />}

          {!!data.image_url && (
            <Image
              source={data.image_url}
              style={styles.image}
              contentFit="cover"
              transition={250}
              accessibilityLabel={`Image for ${data.title}`}
            />
          )}

          <AppText style={styles.text}>{data.body}</AppText>

          {data.place && (
            <PressableScale
              onPress={() => router.push({ pathname: '/place/[id]', params: { id: data.place!.id } })}
              accessibilityLabel={`Where is this? ${data.place.name}`}
              style={styles.where}>
              <View style={styles.whereIcon}><Feather name="map-pin" size={18} color={colors.navy} /></View>
              <View style={styles.flex}>
                <AppText variant="bodyMedium">Where is this?</AppText>
                <AppText variant="small" color={colors.textMuted}>
                  {data.place.name}{placeAddress(data.place) ? `, ${placeAddress(data.place)}` : ''}
                </AppText>
              </View>
              <Feather name="chevron-right" size={18} color={colors.textFaint} />
            </PressableScale>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

/** "I'm going" for events: a count helps clubs plan; nobody sees who is going. */
function GoingButton({ noticeId }: { noticeId: string }) {
  const { data, reload } = useLoader(useCallback(() => loadGoing(noticeId), [noticeId]));
  const [mine, setMine] = useState<boolean | null>(null);
  const on = mine ?? data?.mine ?? false;
  const count = (data?.going ?? 0) + (mine === null || mine === data?.mine ? 0 : mine ? 1 : -1);
  const toggle = async () => {
    const next = !on;
    setMine(next);
    Haptics.selectionAsync();
    try {
      await setGoing(noticeId, next);
      await reload();
      setMine(null);
    } catch {
      setMine(!next);
    }
  };
  return (
    <View style={styles.going}>
      <Pressable
        onPress={toggle}
        disabled={!data}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        style={({ pressed }) => [styles.goingBtn, on && styles.goingOn, pressed && styles.goingPressed]}>
        <Feather name={on ? 'check' : 'plus'} size={16} color={on ? colors.onPrimary : colors.navy} />
        <AppText variant="bodyMedium" color={on ? colors.onPrimary : colors.navy}>{on ? "I'm going" : 'I am going'}</AppText>
      </Pressable>
      {data && <AppText variant="small" color={colors.textMuted}>{count} {count === 1 ? 'student is' : 'students are'} going</AppText>}
    </View>
  );
}

const styles = StyleSheet.create({
  going: { flexDirection: 'row', alignItems: 'center', gap: space.md - 4, flexWrap: 'wrap' },
  goingBtn: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44, paddingHorizontal: space.md, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.navy },
  goingOn: { backgroundColor: colors.navy },
  goingPressed: { opacity: 0.85 },
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  body: { paddingHorizontal: layout.screenPadding, paddingBottom: space.xl, gap: space.md },
  source: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2, minHeight: layout.minTouch },
  uni: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint },
  event: { flexDirection: 'row', alignItems: 'center', gap: space.sm, alignSelf: 'flex-start', paddingHorizontal: space.md - 4, paddingVertical: space.sm, borderRadius: radius.md },
  image: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.lg, backgroundColor: colors.skeleton },
  text: { fontSize: 17, lineHeight: 26 },
  where: { flexDirection: 'row', alignItems: 'center', gap: space.md - 4, padding: space.md - 4, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  whereIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint },
});
