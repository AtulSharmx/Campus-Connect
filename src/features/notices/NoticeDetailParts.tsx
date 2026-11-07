import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { PressableScale } from '@/components/PressableScale';
import { Skeleton } from '@/components/Skeleton';
import { dayNumber, monthShort, todayIST } from '@/lib/dates';
import { useLoader } from '@/lib/useLoader';
import { loadGoing, setGoing } from '@/services/communityService';
import type { NoticeDetail } from '@/services/noticeService';
import { placeAddress } from '@/services/placeService';
import { colors, hueFor, layout, radius, space } from '@/theme';

const DAY_MS = 86_400_000;

/** "Sunday" and "In 4 days" for an event date, counted in India time. */
function eventWhen(isoDate: string, today = todayIST()) {
  const date = new Date(`${isoDate.slice(0, 10)}T00:00:00Z`);
  const weekday = date.toLocaleString('en-IN', { weekday: 'long', timeZone: 'UTC' });
  const diff = Math.round((date.getTime() - new Date(`${today}T00:00:00Z`).getTime()) / DAY_MS);
  const rel =
    diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : diff === -1 ? 'Yesterday' : diff > 1 ? `In ${diff} days` : `${-diff} days ago`;
  return { weekday, rel, past: diff < 0 };
}

/** Event date as a calendar tile, with "I'm going" in the same card until the day has passed. */
export function EventCard({ noticeId, date, source, allowGoing = true, dateRange }: { noticeId: string; date: string; source: string; allowGoing?: boolean; dateRange?: string | null }) {
  const hue = hueFor(source);
  const when = eventWhen(date);
  return (
    <View style={styles.card}>
      <View style={styles.eventRow}>
        <View style={[styles.tile, { backgroundColor: hue.bg }]}>
          <AppText variant="caption" color={hue.fg} style={styles.tileMonth}>{monthShort(date)}</AppText>
          <AppText variant="title" color={hue.fg}>{dayNumber(date)}</AppText>
        </View>
        <View style={styles.flex}>
          <AppText variant="heading">{dateRange ?? when.weekday}</AppText>
          <AppText variant="small" color={colors.textMuted}>{when.rel}</AppText>
        </View>
      </View>
      {/* Saying "I am going" only makes sense before the day. */}
      {allowGoing && !when.past && <Going noticeId={noticeId} />}
    </View>
  );
}

/** A count helps clubs plan; nobody sees who is going. */
function Going({ noticeId }: { noticeId: string }) {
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
      <AppText variant="small" color={colors.textMuted} style={styles.flex}>
        {data ? (count === 0 ? 'Be the first to say you are going' : `${count} ${count === 1 ? 'student is' : 'students are'} going`) : ' '}
      </AppText>
      <Pressable
        onPress={toggle}
        disabled={!data}
        accessibilityRole="button"
        accessibilityLabel="I am going"
        accessibilityState={{ selected: on, disabled: !data }}
        style={({ pressed }) => [styles.goingBtn, on && styles.goingOn, pressed && styles.goingPressed]}>
        <Feather name={on ? 'check' : 'plus'} size={16} color={on ? colors.onPrimary : colors.navy} />
        <AppText variant="smallMedium" color={on ? colors.onPrimary : colors.navy}>{on ? "I'm going" : 'I am going'}</AppText>
      </Pressable>
    </View>
  );
}

export function PlaceCard({ place }: { place: NonNullable<NoticeDetail['place']> }) {
  const address = placeAddress(place);
  return (
    <PressableScale
      onPress={() => router.push({ pathname: '/place/[id]', params: { id: place.id } })}
      accessibilityLabel={`Where is this? ${place.name}`}
      style={styles.place}>
      <View style={styles.placeIcon}><Feather name="map-pin" size={18} color={colors.navy} /></View>
      <View style={styles.flex}>
        <AppText variant="bodyMedium">Where is this?</AppText>
        <AppText variant="small" color={colors.textMuted}>{place.name}{address ? `, ${address}` : ''}</AppText>
      </View>
      <Feather name="chevron-right" size={18} color={colors.textFaint} />
    </PressableScale>
  );
}

// Same shape as the loaded screen so nothing jumps when it arrives.
export function NoticeSkeleton() {
  return (
    <View style={styles.skeleton}>
      <View style={styles.eventRow}>
        <Skeleton width={40} height={40} round={12} />
        <View style={styles.skeletonLines}>
          <Skeleton width={140} height={14} />
          <Skeleton width={90} height={12} />
        </View>
      </View>
      <View style={styles.skeletonLines}>
        <Skeleton width="90%" height={28} />
        <Skeleton width="60%" height={28} />
      </View>
      <Skeleton height={140} round={radius.lg} />
      <View style={styles.skeletonLines}>
        <Skeleton height={16} />
        <Skeleton height={16} />
        <Skeleton width="75%" height={16} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { padding: space.md, gap: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: space.md - 4 },
  tile: { width: 56, height: 60, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  tileMonth: { textTransform: 'uppercase', letterSpacing: 0.6 },
  going: { flexDirection: 'row', alignItems: 'center', gap: space.md - 4, paddingTop: space.md - 4, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderStrong },
  goingBtn: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, minHeight: 44, paddingHorizontal: space.md, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.navy },
  goingOn: { backgroundColor: colors.navy },
  goingPressed: { opacity: 0.85 },
  place: { flexDirection: 'row', alignItems: 'center', gap: space.md - 4, padding: space.md - 4, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  placeIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint },
  skeleton: { paddingHorizontal: layout.screenPadding, paddingTop: space.sm, gap: space.lg },
  skeletonLines: { gap: space.sm },
});
