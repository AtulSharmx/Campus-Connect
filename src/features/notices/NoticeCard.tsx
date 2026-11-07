import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { noticeDateRange, noticeTitle } from './presentation';
import { Monogram } from '@/components/Monogram';
import { PressableScale } from '@/components/PressableScale';
import { Skeleton } from '@/components/Skeleton';
import { dayNumber, monthShort, relativeDay, shortDate, timeAgo, todayIST } from '@/lib/dates';
import type { NoticeItem } from '@/services/homeService';
import { colors, hueFor, radius, space } from '@/theme';

const NEW_FOR_MS = 2 * 24 * 3_600_000;
const isFresh = (iso: string, now = Date.now()) => now - new Date(iso).getTime() < NEW_FOR_MS;

export function NoticeCard({ notice, onPress }: { notice: NoticeItem; onPress: () => void }) {
  const tint = hueFor(notice.source);
  const fresh = isFresh(notice.created_at);
  return (
    <PressableScale onPress={onPress} accessibilityLabel={`${fresh ? 'New. ' : ''}${notice.title}. From ${notice.source}.`} style={styles.card}>
      <View style={styles.top}>
        {notice.scope === 'university' ? (
          <View style={styles.uni}><Feather name="award" size={13} color={colors.navy} /></View>
        ) : (
          <Monogram name={notice.source} size={24} />
        )}
        <AppText variant="smallMedium" numberOfLines={1} style={styles.flex}>{notice.source}</AppText>
        {notice.is_pinned && <Feather name="bookmark" size={13} color={colors.warningText} accessibilityLabel="Important" />}
        {fresh && <View style={styles.new}><AppText variant="caption" color={colors.blueText}>New</AppText></View>}
        <AppText variant="caption" color={colors.textMuted}>{timeAgo(notice.created_at)}</AppText>
      </View>

      <View style={styles.main}>
        {notice.event_date && (
          <View style={[styles.date, { backgroundColor: tint.bg }]}>
            <AppText variant="heading" color={tint.fg} style={styles.day}>{dayNumber(notice.event_date)}</AppText>
            <AppText variant="caption" color={tint.fg}>{monthShort(notice.event_date)}</AppText>
          </View>
        )}
        <View style={styles.flex}>
          <AppText variant="heading" numberOfLines={2}>{noticeTitle(notice.title)}</AppText>
          <AppText variant="small" color={colors.textMuted} numberOfLines={2} style={styles.body}>{notice.body}</AppText>
        </View>
      </View>

      {!!notice.image_url && (
        <Image source={notice.image_url} style={styles.image} contentFit="cover" transition={200} accessibilityIgnoresInvertColors />
      )}

      {(notice.event_date || notice.place_id || notice.followed) && (
        <View style={styles.chips}>
          {notice.event_date && (
            <View style={[styles.chip, { backgroundColor: tint.bg }]}>
              <Feather name="calendar" size={12} color={tint.fg} />
              <AppText variant="caption" color={tint.fg}>{noticeDateRange(notice.title, notice.event_date) ?? (notice.event_date < todayIST() ? `Ended ${shortDate(notice.event_date)}` : relativeDay(notice.event_date))}</AppText>
            </View>
          )}
          {notice.place_id && (
            <View style={styles.chip}>
              <Feather name="map-pin" size={12} color={colors.textMuted} />
              <AppText variant="caption" color={colors.textMuted}>Has a location</AppText>
            </View>
          )}
          {notice.followed && (
            <View style={styles.chip}>
              <Feather name="check" size={12} color={colors.textMuted} />
              <AppText variant="caption" color={colors.textMuted}>Following</AppText>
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
      <View style={styles.top}><Skeleton width={24} height={24} round={7} /><Skeleton width={110} height={12} /></View>
      <Skeleton width="75%" height={17} />
      <Skeleton width="95%" height={13} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.sm + 2, padding: space.md - 2, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  uni: { width: 24, height: 24, borderRadius: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint },
  new: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: radius.pill, backgroundColor: colors.blueTint },
  main: { flexDirection: 'row', gap: space.md - 4, alignItems: 'flex-start' },
  date: { width: 46, height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  day: { lineHeight: 20 },
  body: { marginTop: 2 },
  image: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.md, backgroundColor: colors.skeleton },
  chips: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: space.sm + 2, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.surfaceMuted },
});
