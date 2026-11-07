import Feather from '@expo/vector-icons/Feather';
import { router, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { Monogram } from '@/components/Monogram';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadMyClub } from '@/services/portalService';
import { colors, layout, radius, space } from '@/theme';

type Action = { label: string; icon: ComponentProps<typeof Feather>['name']; go: (clubId: string) => void };

const ACTIONS: Action[] = [
  { label: 'Post notice', icon: 'send', go: (id) => router.push({ pathname: '/manage/notice', params: { id } }) },
  { label: 'Edit club', icon: 'edit-3', go: (id) => router.push({ pathname: '/manage/edit', params: { id } }) },
  { label: 'Posts & edits', icon: 'inbox', go: () => router.push('/manage/submissions' as Href) },
];

/** Shown on Home only to a club head: the same account, with the club's tools one tap away. */
export function ClubHeadCard() {
  const { data: club, reload } = useLoader(loadMyClub);
  useReloadOnFocus(reload);
  if (!club) return null;

  return (
    <Animated.View entering={FadeInDown.duration(260)} style={styles.card}>
      <Pressable
        onPress={() => router.push('/manage' as Href)}
        accessibilityRole="button"
        accessibilityLabel={`You lead ${club.name}. Open club tools`}
        style={styles.head}>
        <Monogram name={club.name} size={40} />
        <View style={styles.flex}>
          <AppText variant="caption" color={colors.onNavyMuted}>YOU LEAD</AppText>
          <AppText variant="heading" color={colors.onPrimary} numberOfLines={1}>{club.name}</AppText>
        </View>
        <Feather name="chevron-right" size={20} color={colors.onNavyMuted} />
      </Pressable>
      <View style={styles.actions}>
        {ACTIONS.map((a) => (
          <Pressable
            key={a.label}
            onPress={() => a.go(club.id)}
            accessibilityRole="button"
            accessibilityLabel={a.label}
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
            <Feather name={a.icon} size={16} color={colors.onPrimary} />
            <AppText variant="smallMedium" color={colors.onPrimary} style={styles.actionLabel}>{a.label}</AppText>
          </Pressable>
        ))}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: layout.screenPadding, padding: space.md, gap: space.md, borderRadius: radius.lg, backgroundColor: colors.navy },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md - 4 },
  flex: { flex: 1 },
  actions: { flexDirection: 'row', gap: space.sm },
  action: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 64,
    paddingHorizontal: space.xs,
    paddingVertical: space.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.onNavyTint,
  },
  actionLabel: { textAlign: 'center', fontSize: 13, lineHeight: 18 },
  pressed: { backgroundColor: colors.onNavyTintPressed },
});
