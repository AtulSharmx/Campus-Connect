import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Monogram } from '@/components/Monogram';
import { PressableScale } from '@/components/PressableScale';
import { Skeleton } from '@/components/Skeleton';
import { dayNumber, monthShort, relativeDay, shortDate } from '@/lib/dates';
import { setFollow } from '@/services/clubService';
import type { NoticeItem } from '@/services/homeService';
import type { ClubPublic } from '@/types/database';
import { colors, hueFor, layout, radius, space } from '@/theme';

/** Club taking members: navy card with a Follow button. Follow updates right away and rolls back if it fails. */
export function ClubCard({ club, following, onPress }: { club: ClubPublic; following: boolean; onPress: () => void }) {
  const [on, setOn] = useState(following);
  const [busy, setBusy] = useState(false);
  const toggle = async () => {
    const next = !on;
    setOn(next);
    setBusy(true);
    Haptics.selectionAsync();
    try {
      await setFollow(club.id, next);
    } catch {
      setOn(!next);
    } finally {
      setBusy(false);
    }
  };
  return (
    // Two separate buttons (open the club, follow it): a button inside a button breaks on the web and for screen readers.
    <View style={styles.club}>
      <PressableScale onPress={onPress} accessibilityLabel={`${club.name}. ${club.short_description ?? ''}`} style={styles.clubOpen}>
        <Monogram name={club.name} />
        <View style={styles.clubText}>
          <AppText variant="bodyMedium" color={colors.onPrimary} numberOfLines={1}>{club.name}</AppText>
          <AppText variant="caption" color={colors.onNavyMuted} numberOfLines={1}>
            {club.recruitment_last_date ? `Joining until ${shortDate(club.recruitment_last_date)}` : 'Taking members'}
          </AppText>
        </View>
      </PressableScale>
      <Pressable
        onPress={toggle}
        disabled={busy}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={on ? `Following ${club.name}` : `Follow ${club.name}`}
        style={[styles.follow, on && styles.followOn]}>
        {on && <Feather name="check" size={14} color={colors.onPrimary} />}
        <AppText variant="smallMedium" color={on ? colors.onPrimary : colors.navy}>{on ? 'Following' : 'Follow'}</AppText>
      </Pressable>
    </View>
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

/** Pinned notice as a single warm strip. */
export function PinnedStrip({ notice, onPress }: { notice: NoticeItem; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} accessibilityLabel={`Important. ${notice.title}`} style={styles.pinned}>
      <Feather name="bookmark" size={16} color={colors.warningText} />
      <AppText variant="bodyMedium" numberOfLines={2} style={styles.rowText}>{notice.title}</AppText>
      <Feather name="chevron-right" size={18} color={colors.warningText} />
    </PressableScale>
  );
}

export function HomeSkeleton() {
  return (
    <View style={styles.skeleton}>
      <Skeleton width={140} height={18} />
      <View style={styles.skelTiles}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={styles.skelTile}>
            <Skeleton width={40} height={40} round={12} />
            <Skeleton width={90} height={14} />
            <Skeleton height={38} round={19} />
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
  club: { width: 168, gap: space.sm + 2, padding: space.md - 4, borderRadius: radius.lg, backgroundColor: colors.navy },
  clubOpen: { gap: space.sm + 2 },
  clubText: { gap: 2 },
  follow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  followOn: { backgroundColor: 'rgba(255,255,255,0.16)' },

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
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    minHeight: 52,
    paddingHorizontal: space.md - 2,
    paddingVertical: space.sm + 2,
    borderRadius: radius.lg,
    backgroundColor: colors.warningTint,
  },

  skeleton: { gap: space.md, paddingHorizontal: layout.screenPadding },
  skelTiles: { flexDirection: 'row', gap: space.sm + 2, overflow: 'hidden' },
  skelTile: { width: 168, gap: space.sm, padding: space.md - 4, borderRadius: radius.lg, backgroundColor: colors.surface },
});
