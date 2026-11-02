import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Monogram } from '@/components/Monogram';
import { PressableScale } from '@/components/PressableScale';
import { Skeleton } from '@/components/Skeleton';
import { relativeDay, shortDate } from '@/lib/dates';
import type { NoticeItem } from '@/services/homeService';
import { colors, hueFor, radius, space } from '@/theme';

export function NoticeCard({ notice, onPress }: { notice: NoticeItem; onPress: () => void }) {
  const tint = hueFor(notice.source);
  return (
    <PressableScale onPress={onPress} accessibilityLabel={`${notice.title}. From ${notice.source}.`} style={styles.card}>
      <View style={styles.top}>
        {notice.scope === 'university' ? (
          <View style={styles.uni}><Feather name="award" size={13} color={colors.navy} /></View>
        ) : (
          <Monogram name={notice.source} size={24} />
        )}
        <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={styles.flex}>
          {notice.source}
          {notice.followed ? '  ·  Following' : ''}
        </AppText>
        <AppText variant="caption" color={colors.textMuted}>{shortDate(notice.created_at)}</AppText>
      </View>

      <View style={styles.main}>
        <View style={styles.flex}>
          <AppText variant="heading" numberOfLines={2}>{notice.title}</AppText>
          <AppText variant="small" color={colors.textMuted} numberOfLines={2} style={styles.body}>{notice.body}</AppText>
        </View>
        {!!notice.image_url && (
          <Image source={notice.image_url} style={styles.thumb} contentFit="cover" transition={200} accessibilityIgnoresInvertColors />
        )}
      </View>

      {(notice.event_date || notice.place_id) && (
        <View style={styles.chips}>
          {notice.event_date && (
            <View style={[styles.chip, { backgroundColor: tint.bg }]}>
              <Feather name="calendar" size={12} color={tint.fg} />
              <AppText variant="caption" color={tint.fg}>{relativeDay(notice.event_date)}</AppText>
            </View>
          )}
          {notice.place_id && (
            <View style={styles.chip}>
              <Feather name="map-pin" size={12} color={colors.textMuted} />
              <AppText variant="caption" color={colors.textMuted}>Has a location</AppText>
            </View>
          )}
        </View>
      )}
    </PressableScale>
  );
}

export function NoticeCardSkeleton() {
  return (
    <View style={styles.card}>
      <View style={styles.top}><Skeleton width={24} height={24} round={7} /><Skeleton width={100} height={12} /></View>
      <Skeleton width="75%" height={17} />
      <Skeleton width="95%" height={13} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.sm, padding: space.md - 2, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  uni: { width: 24, height: 24, borderRadius: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint },
  main: { flexDirection: 'row', gap: space.md - 4 },
  body: { marginTop: 2 },
  thumb: { width: 64, height: 64, borderRadius: radius.sm + 2, backgroundColor: colors.skeleton },
  chips: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: space.sm + 2, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.surfaceMuted },
});
