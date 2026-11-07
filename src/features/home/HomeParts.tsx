import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { homeNoticeTitle, isHolidayNotice, noticeDateRange, noticeTitle } from '@/features/notices/presentation';
import { Monogram } from '@/components/Monogram';
import { PressableScale } from '@/components/PressableScale';
import { Skeleton } from '@/components/Skeleton';
import { dayNumber, monthShort, relativeDay, shortDate, timeAgo } from '@/lib/dates';
import { setFollow } from '@/services/clubService';
import type { NoticeItem } from '@/services/homeService';
import type { ClubPublic } from '@/types/database';
import { colors, hueFor, layout, radius, space } from '@/theme';

/** Club taking members: navy card with a Follow button. Follow updates right away and rolls back if it fails. */
export function ClubCard({ club, following, onPress, horizontal = false }: { club: ClubPublic; following: boolean; onPress: () => void; horizontal?: boolean }) {
  const [on, setOn] = useState(following);
  const [busy, setBusy] = useState(false);
  const toggle = async () => {
    if (busy) return;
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
    <View style={[styles.club, horizontal && styles.clubWide]}>
      <PressableScale onPress={onPress} accessibilityLabel={`${club.name}. ${club.short_description ?? ''}`} containerStyle={horizontal && styles.clubOpenWideWrap} style={[styles.clubOpen, horizontal && styles.clubOpenWide]}>
        <Monogram name={club.name} />
        <View style={[styles.clubText, horizontal && styles.clubTextWide]}>
          <AppText variant="bodyMedium" color={colors.onPrimary} numberOfLines={1}>{club.name}</AppText>
          <AppText variant="caption" color={colors.onNavyMuted} numberOfLines={1}>
            {club.recruitment_last_date ? `Joining until ${shortDate(club.recruitment_last_date)}` : 'Open for members'}
          </AppText>
        </View>
      </PressableScale>
      <Pressable
        onPress={toggle}
        disabled={busy}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={on ? `Following ${club.name}` : `Follow ${club.name}`}
        style={[styles.follow, horizontal && styles.followWide, on && styles.followOn]}>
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
        <AppText variant="bodyMedium" numberOfLines={2}>{noticeTitle(notice.title)}</AppText>
        <AppText variant="small" color={colors.textMuted} numberOfLines={1}>{meta}</AppText>
      </View>
      <Feather name="chevron-right" size={18} color={colors.textFaint} />
    </PressableScale>
  );
}

/** Carousel card: source, title, day and a short preview. The whole card opens the notice. */
function NoticeCard({ notice, important, onPress, containerStyle }: {
  notice: NoticeItem;
  important?: boolean;
  onPress: () => void;
  containerStyle?: StyleProp<ViewStyle>;
}) {
  const source = [notice.source, notice.followed ? 'Following' : null].filter(Boolean).join(', ');
  const day = noticeDateRange(notice.title, notice.event_date) ?? (notice.event_date ? relativeDay(notice.event_date) : `Posted ${timeAgo(notice.created_at)}`);
  const preview = notice.body.replace(/\s+/g, ' ').trim();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityLabel={`${important ? 'Important. ' : ''}${notice.title}. ${source}, ${day}`}
      containerStyle={containerStyle}
      style={[styles.card, important && styles.cardImportant]}>
      {important ? (
        <View style={[styles.dateTile, styles.pinTile]}>
          <Feather name="bookmark" size={18} color={colors.warningText} />
        </View>
      ) : (
        <DateTile date={notice.event_date ?? notice.created_at.slice(0, 10)} tint={hueFor(notice.source)} />
      )}
      <View style={styles.rowText}>
        <AppText variant="caption" color={important ? colors.warningText : colors.textMuted} numberOfLines={1}>
          {important ? `Important, ${source}` : source}
        </AppText>
        <AppText variant="bodyMedium" numberOfLines={2}>{homeNoticeTitle(notice.title, notice.event_date)}</AppText>
        <AppText variant="smallMedium" color={important ? colors.warningText : colors.blueText} numberOfLines={1}>{day}</AppText>
        {!!preview && !isHolidayNotice(notice.title) && <AppText variant="small" color={colors.textMuted} numberOfLines={1}>{preview}</AppText>}
      </View>
    </PressableScale>
  );
}

const PEEK = 16; // cards are this much narrower than the gutters, so about 24px of the next one shows
const CARD_GAP = space.sm + 2;
// Web snaps with CSS scroll-snap (pagingEnabled); this keeps the screen gutter when a card snaps.
const webSnapGutter = { scrollPaddingLeft: layout.screenPadding } as unknown as ViewStyle;

function Dot({ active }: { active: boolean }) {
  const width = useSharedValue(active ? 18 : 6);
  useEffect(() => {
    width.set(withTiming(active ? 18 : 6, { duration: 200 }));
  }, [active, width]);
  const animated = useAnimatedStyle(() => ({ width: width.get() }));
  return <Animated.View style={[styles.dot, active && styles.dotOn, animated]} />;
}

/** Notices as swipeable cards, one per page with the next one peeking. A single notice is a plain card. */
export function NoticeCarousel({ notices, important, onOpen }: { notices: NoticeItem[]; important?: boolean; onOpen: (id: string) => void }) {
  const screen = useWindowDimensions();
  const [width, setWidth] = useState(screen.width); // corrected by onLayout
  const [page, setPage] = useState(0);
  if (notices.length === 1) return <NoticeCard notice={notices[0]} important={important} onPress={() => onOpen(notices[0].id)} />;
  const current = Math.min(page, notices.length - 1); // a refresh can bring fewer notices

  const cardWidth = width - layout.screenPadding * 2 - PEEK;
  const interval = cardWidth + CARD_GAP;
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.min(notices.length - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.x / interval)));
    if (next === page) return;
    setPage(next);
    Haptics.selectionAsync();
  };
  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onScroll={onScroll}
        scrollEventThrottle={16}
        snapToInterval={interval}
        decelerationRate="fast"
        disableIntervalMomentum
        pagingEnabled={Platform.OS === 'web'}
        style={[styles.bleed, Platform.OS === 'web' && webSnapGutter]}
        contentContainerStyle={styles.pages}>
        {notices.map((n) => (
          <NoticeCard key={n.id} notice={n} important={important} onPress={() => onOpen(n.id)} containerStyle={[styles.page, { width: cardWidth }]} />
        ))}
      </ScrollView>
      <View style={styles.dots} accessible accessibilityLabel={`${current + 1} of ${notices.length}`}>
        {notices.map((n, i) => <Dot key={n.id} active={i === current} />)}
      </View>
    </View>
  );
}

/** A small wave once when Home opens. Reduce Motion skips it (Reanimated default). */
export function WaveHand() {
  const turn = useSharedValue(0);
  useEffect(() => {
    turn.set(withDelay(300, withSequence(withTiming(16, { duration: 140 }), withTiming(-8, { duration: 140 }), withTiming(0, { duration: 160 }))));
  }, [turn]);
  const animated = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));
  return (
    <Animated.View style={[styles.wave, animated]} accessible={false} importantForAccessibility="no-hide-descendants">
      <AppText variant="bodyMedium">👋</AppText>
    </Animated.View>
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
  clubWide: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', padding: space.md },
  clubOpenWideWrap: { flexGrow: 1, flexBasis: 160 },
  clubOpenWide: { flexDirection: 'row', alignItems: 'center', minHeight: layout.minTouch },
  clubTextWide: { flex: 1 },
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
  followOn: { backgroundColor: colors.onNavyTint },
  followWide: { minHeight: layout.minTouch, minWidth: 88, paddingHorizontal: space.md },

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

  card: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md - 4,
    padding: space.md - 4,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardImportant: { backgroundColor: colors.warningTint, borderColor: colors.warningTint },
  pinTile: { backgroundColor: colors.surface },
  bleed: { marginHorizontal: -layout.screenPadding },
  pages: { gap: CARD_GAP, paddingHorizontal: layout.screenPadding },
  page: { flexGrow: 1 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: space.sm + 2 },
  dot: { height: 6, borderRadius: 3, backgroundColor: colors.borderStrong },
  dotOn: { backgroundColor: colors.navy },
  wave: { transformOrigin: '70% 80%' },

  skeleton: { gap: space.md, paddingHorizontal: layout.screenPadding },
  skelTiles: { flexDirection: 'row', gap: space.sm + 2, overflow: 'hidden' },
  skelTile: { width: 168, gap: space.sm, padding: space.md - 4, borderRadius: radius.lg, backgroundColor: colors.surface },
});
