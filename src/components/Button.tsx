import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { colors, layout, radius, space } from '@/theme';
import { AppText } from './AppText';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
};

export function Button({ label, onPress, variant = 'primary', loading, disabled, accessibilityHint }: Props) {
  const inactive = disabled || loading;
  const fg = variant === 'primary' || variant === 'danger' ? colors.onPrimary : variant === 'secondary' ? colors.navy : colors.blueText;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        pressed && styles[`${variant}Pressed`],
        inactive && styles.inactive,
      ]}>
      <View style={styles.content}>
        {loading ? <ActivityIndicator color={fg} /> : <AppText variant="bodyMedium" color={fg}>{label}</AppText>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: layout.minTouch,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    justifyContent: 'center',
  },
  content: { alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: colors.navy },
  primaryPressed: { backgroundColor: colors.navyPressed },
  secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
  secondaryPressed: { backgroundColor: colors.surfaceMuted },
  ghost: { backgroundColor: 'transparent' },
  ghostPressed: { backgroundColor: colors.blueTint },
  danger: { backgroundColor: colors.danger },
  dangerPressed: { backgroundColor: colors.dangerPressed },
  inactive: { opacity: 0.5 },
});
