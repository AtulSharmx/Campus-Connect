import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Monogram } from '@/components/Monogram';
import { PressableScale } from '@/components/PressableScale';
import { Skeleton } from '@/components/Skeleton';
import { StatusDot } from '@/components/StatusDot';
import { dayNumber, monthShort, relativeDay, shortDate } from '@/lib/dates';
import type { NoticeItem } from '@/services/homeService';
import type { ClubPublic } from '@/types/database';
import { colors, hueFor, layout, radius, shadow, space } from '@/theme';

export function ClubTile({ club, onPress }: { club: ClubPublic; onPress: () => void }) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityLabel={`${club.name}. ${club.short_description ?? ''}`}
      style={styles.tile}>
      <Monogram name={club.name} />
      <AppText variant="bodyMedium" numberOfLines={1} style={styles.tileName}>{club.name}</AppText>
      <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
        {club.short_description ?? 'Details coming soon'}
      </AppText>
      <View style={styles.tileFoot}>
        <StatusDot status={club.recruitment_status} />
        {club.recruitment_last_date && (
          <AppText variant="caption" color={colors.textMuted}>Until {shortDate(club.recruitment_last_date)}</AppText>
        )}
      </View>
    </PressableScale>
  );
}

function DateTile({ date, tint }: { date: string; tint: { bg: string; fg: string } }) {
  return (
    <View style={[styles.dateTile, { backgroundColor: tint.bg }]}>
      <AppText variant="heading" color={tint.fg} style={styles.dateDay}>{dayNumber(date)}</AppText>
      <AppText variant="caption" color={tint.fg}>{monthShort(date)}</AppText>
    </View>
  );
}

/** One notice row: date tile (event date, else posted date), title, source and when. */
export function NoticeRow({ notice, onPress, showDay }: { notice: NoticeItem; onPress: () => void; showDay?: boolean }) {
  const date = notice.event_date ?? notice.created_at.slice(0, 10);
  const meta = [notice.source, showDay && notice.event_date ? relativeDay(notice.event_date) : null, notice.followed ? 'Following' : null]
    .filter(Boolean)
    .join(', ');
  return (
    <PressableScale onPress={onPress} accessibilityLabel={`${notice.title}. ${meta}`} style={styles.row}>
      <DateTile date={date} tint={hueFor(notice.source)} />
      <View style={styles.rowText}>
        <AppText variant="bodyMedium" numberOfLines={2}>{notice.title}</AppText>
        <AppText variant="small" color={colors.textMuted} numberOfLines={1}>{meta}</AppText>
      </View>
      <Feather name="chevron-right" size={18} color={colors.textFaint} />
    </PressableScale>
  );
}

export function PinnedCard({ notice, onPress }: { notice: NoticeItem; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} accessibilityLabel={`Important. ${notice.title}`} style={styles.pinned}>
      <View style={styles.pinnedTop}>
        <Feather name="bookmark" size={14} color={colors.blueText} />
        <AppText variant="caption" color={colors.blueText}>Important</AppText>
        <AppText variant="caption" color={colors.textMuted} style={styles.pinnedDate}>
          {shortDate(notice.created_at)}
        </AppText>
      </View>
      <AppText variant="heading" numberOfLines={2}>{notice.title}</AppText>
      <AppText variant="small" color={colors.textMuted} numberOfLines={2}>{notice.body}</AppText>
      <AppText variant="caption" color={colors.textMuted}>{notice.source}</AppText>
    </PressableScale>
  );
}

export function HomeSkeleton() {
  return (
    <View style={styles.skeleton}>
      <Skeleton width={140} height={18} />
      <View style={styles.skelTiles}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[styles.tile, styles.skelTile]}>
            <Skeleton width={40} height={40} round={12} />
            <Skeleton width={90} height={14} />
            <Skeleton width={60} height={12} />
          </View>
        ))}
      </View>
      <Skeleton width={120} height={18} />
      {[0, 1, 2].map((i) => (
        <View key={i} style={styles.row}>
          <Skeleton width={46} height={50} round={12} />
          <View style={styles.rowText}>
            <Skeleton width="80%" height={14} />
            <Skeleton width="45%" height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: 152,
    padding: space.md - 4,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 2,
    ...shadow.card,
  },
  tileName: { marginTop: space.sm + 2 },
  tileFoot: { marginTop: space.sm + 2, gap: 2 },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md - 4,
    minHeight: 72,
    padding: space.sm + 2,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowText: { flex: 1, gap: 2 },
  dateTile: { width: 46, height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  dateDay: { lineHeight: 20 },

  pinned: {
    gap: space.xs + 2,
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 3,
    borderLeftColor: colors.blue,
  },
  pinnedTop: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  pinnedDate: { marginLeft: 'auto' },

  skeleton: { gap: space.md, paddingHorizontal: layout.screenPadding },
  skelTiles: { flexDirection: 'row', gap: space.sm + 2, overflow: 'hidden' },
  skelTile: { gap: space.sm, shadowOpacity: 0, elevation: 0 },
});
