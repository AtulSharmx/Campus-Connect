import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, View } from 'react-native';

import { colors, radius, space } from '@/theme';
import { AppText } from './AppText';

type Tone = 'info' | 'warning' | 'error';

const tones = {
  info: { bg: colors.blueTint, fg: colors.navy, icon: 'info' },
  warning: { bg: colors.warningTint, fg: colors.warningText, icon: 'alert-triangle' },
  error: { bg: colors.dangerTint, fg: colors.danger, icon: 'alert-circle' },
} as const;

export function InlineNotice({ tone = 'info', text }: { tone?: Tone; text: string }) {
  const t = tones[tone];
  return (
    <View
      style={[styles.box, { backgroundColor: t.bg }]}
      accessibilityRole={tone === 'error' ? 'alert' : 'text'}
      accessibilityLiveRegion="polite">
      <Feather name={t.icon} size={16} color={t.fg} style={styles.icon} />
      <AppText variant="small" color={t.fg} style={styles.text}>{text}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', gap: space.sm, padding: space.sm + 4, borderRadius: radius.sm },
  icon: { marginTop: 2 },
  text: { flex: 1 },
});
