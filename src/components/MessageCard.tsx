import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, space } from '@/theme';
import { AppText } from './AppText';

type Tone = 'info' | 'error' | 'success';

const tones = {
  info: { bg: colors.blueTint, fg: colors.navy, icon: 'info' },
  error: { bg: colors.dangerTint, fg: colors.danger, icon: 'alert-circle' },
  success: { bg: colors.successTint, fg: colors.successText, icon: 'check-circle' },
} as const;

type Props = {
  tone?: Tone;
  icon?: ComponentProps<typeof Feather>['name'];
  title: string;
  text?: string;
  /** Buttons shown under the text. */
  children?: ReactNode;
};

/** A message with a title, explanation and next step, e.g. "You already have an account". */
export function MessageCard({ tone = 'info', icon, title, text, children }: Props) {
  const t = tones[tone];
  return (
    <View style={styles.card} accessibilityRole={tone === 'error' ? 'alert' : undefined} accessibilityLiveRegion="polite">
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: t.bg }]}>
          <Feather name={icon ?? t.icon} size={18} color={t.fg} />
        </View>
        <View style={styles.text}>
          <AppText variant="heading">{title}</AppText>
          {!!text && <AppText color={colors.textMuted}>{text}</AppText>}
        </View>
      </View>
      {children && <View style={styles.actions}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', gap: space.md - 4 },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 4 },
  actions: { gap: space.sm },
});
