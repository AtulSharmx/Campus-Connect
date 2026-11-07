import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { ErrorState } from '@/components/ErrorState';
import { useAuth } from '@/features/auth/AuthProvider';
import { Monogram } from '@/components/Monogram';
import { PressableScale } from '@/components/PressableScale';
import { timeAgo } from '@/lib/dates';
import { secureStorage } from '@/lib/secureStorage';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import type { NoticeItem } from '@/services/homeService';
import { loadTeammateNotifications } from '@/services/teammateService';
import { loadNotices } from '@/services/noticeService';
import { colors, layout, radius, space } from '@/theme';

const SEEN_KEY = 'cc.notifications.seenAt';
const DAYS = 14;

// This inbox and phone push share university/followed-club notices and team updates.
// Inbox "read" state is remembered on this phone only.
async function loadNotifications(): Promise<NoticeItem[]> {
  const since = Date.now() - DAYS * 24 * 3_600_000;
  const [notices, teammates] = await Promise.all([loadNotices(), loadTeammateNotifications().catch(() => [])]);
  const teammateItems: NoticeItem[] = teammates.map(n => ({ id: `teammates:${n.post_id}:${n.id}`, title: n.title, created_at: new Date(n.created_at).toISOString(), source: 'Find teammates', scope: 'club', club_id: null, body: '', image_url: null, place_id: null, event_date: null, is_pinned: false, followed: true }));
  return [...notices, ...teammateItems]
    .filter((n) => (n.scope === 'university' || n.followed) && new Date(n.created_at).getTime() >= since)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 20);
}

export function NotificationBell() {
  const { data, reload, loading, error, retry } = useLoader(loadNotifications);
  const { profile } = useAuth();
  const seenKey = `${SEEN_KEY}.${profile?.id ?? 'signed-out'}`;
  const [seenAt, setSeenAt] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  useReloadOnFocus(reload);

  useEffect(() => {
    secureStorage.getItem(seenKey).then((v) => setSeenAt(v ?? ''));
  }, [seenKey]);

  const isNew = useCallback((n: NoticeItem) => seenAt !== null && n.created_at > seenAt, [seenAt]);
  const unread = (data ?? []).filter(isNew).length;

  const show = () => {
    Haptics.selectionAsync();
    setOpen(true);
    reload();
  };
  const close = () => {
    setOpen(false);
    // Everything shown counts as read once the panel closes, so the dots stay visible while open.
    const latest = data?.[0]?.created_at;
    if (latest && (!seenAt || latest > seenAt)) {
      setSeenAt(latest);
      secureStorage.setItem(seenKey, latest);
    }
  };
  const openNotice = (id: string) => {
    close();
    if (id.startsWith('teammates:')) router.push({ pathname: '/teammates/[id]', params: { id: id.split(':')[1] } });
    else router.push({ pathname: '/notice/[id]', params: { id } });
  };

  return (
    <>
      <PressableScale onPress={show} accessibilityLabel={unread ? `Notifications, ${unread} new` : 'Notifications'} containerStyle={styles.touchTarget} style={styles.button}>
        <Feather name="bell" size={20} color={colors.navy} />
        {unread > 0 && (
          <View style={styles.count}>
            <AppText style={styles.countText} color={colors.onPrimary}>{unread > 9 ? '9+' : unread}</AppText>
          </View>
        )}
      </PressableScale>

      <Modal visible={open} transparent animationType="none" onRequestClose={close} statusBarTranslucent>
        <Animated.View entering={FadeIn.duration(150)} style={StyleSheet.absoluteFill}>
          <Pressable style={[StyleSheet.absoluteFill, styles.scrim]} onPress={close} accessibilityLabel="Close notifications" />
        </Animated.View>
        <Animated.View
          entering={FadeInUp.duration(220)}
          accessibilityViewIsModal
          style={[styles.panel, { top: insets.top + 64, width: Math.min(380, width - space.md * 2) }]}>
          <View style={styles.head}>
            <AppText variant="heading" accessibilityRole="header">Notifications</AppText>
            <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Close" hitSlop={10}>
              <Feather name="x" size={20} color={colors.textMuted} />
            </Pressable>
          </View>

          {loading ? <View style={styles.empty}><AppText color={colors.textMuted}>Loading notifications...</AppText></View> : error && !data ? <ErrorState message={error} onRetry={retry} /> : !data?.length ? (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}><Feather name="bell" size={26} color={colors.navy} /></View>
              <AppText variant="bodyMedium">Your notifications live here</AppText>
              <AppText variant="small" color={colors.textMuted} style={styles.center}>
                Notices from the university, followed clubs and teammate request updates will show up here.
              </AppText>
            </View>
          ) : (
            <ScrollView style={styles.list} contentContainerStyle={styles.listBody}>
              {data.map((n) => (
                <Pressable
                  key={n.id}
                  onPress={() => openNotice(n.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`${isNew(n) ? 'New. ' : ''}${n.title}. ${n.source}, ${timeAgo(n.created_at)}`}
                  style={({ pressed }) => [styles.item, isNew(n) && styles.itemNew, pressed && styles.pressed]}>
                  {n.scope === 'university' ? (
                    <View style={styles.uni}><Feather name="award" size={16} color={colors.navy} /></View>
                  ) : (
                    <Monogram name={n.source} size={36} />
                  )}
                  <View style={styles.flex}>
                    <AppText variant={isNew(n) ? 'bodyMedium' : 'body'} numberOfLines={2}>{n.title}</AppText>
                    <AppText variant="caption" color={colors.textMuted}>{n.source} · {timeAgo(n.created_at)}</AppText>
                  </View>
                  {isNew(n) && <View style={styles.dot} />}
                </Pressable>
              ))}
            </ScrollView>
          )}

          <Pressable
            onPress={() => {
              close();
              router.navigate('/notices');
            }}
            accessibilityRole="link"
            style={({ pressed }) => [styles.all, pressed && styles.pressed]}>
            <AppText variant="smallMedium" color={colors.blueText}>See all notices</AppText>
            <Feather name="arrow-right" size={15} color={colors.blueText} />
          </Pressable>
        </Animated.View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  center: { textAlign: 'center' },
  touchTarget: { width: layout.minTouch, height: layout.minTouch, alignItems: 'center', justifyContent: 'center' },
  button: {
    width: layout.minTouch - space.xs,
    height: layout.minTouch - space.xs,
    borderRadius: (layout.minTouch - space.xs) / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  count: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.danger,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  countText: { fontSize: 9, lineHeight: 11, fontWeight: '700' },
  scrim: { backgroundColor: 'rgba(11,31,51,0.18)' },
  panel: {
    position: 'absolute',
    right: space.md,
    maxHeight: '72%',
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    shadowColor: colors.text,
    shadowOpacity: 0.14,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.md,
    paddingVertical: space.md - 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderStrong,
  },
  list: { flexGrow: 0 },
  listBody: { paddingVertical: space.xs },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md - 4, paddingHorizontal: space.md, paddingVertical: space.sm + 2 },
  itemNew: { backgroundColor: colors.unreadTint },
  pressed: { backgroundColor: colors.surfaceMuted },
  uni: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.blue },
  empty: { alignItems: 'center', gap: space.xs + 2, paddingHorizontal: space.lg, paddingVertical: space.xl },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint, marginBottom: space.xs },
  all: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: layout.minTouch,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderStrong,
  },
});
