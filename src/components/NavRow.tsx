import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, space } from '@/theme';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Props = {
  icon?: ComponentProps<typeof Feather>['name'];
  title: string;
  subtitle?: string;
  /** Small count bubble, e.g. items waiting for review. */
  badge?: number;
  right?: ReactNode;
  muted?: boolean;
  onPress: () => void;
};

export function NavRow({ icon, title, subtitle, badge, right, muted, onPress }: Props) {
  return (
    <PressableScale onPress={onPress} accessibilityLabel={`${title}${badge ? `, ${badge} waiting` : ''}`} style={[styles.row, muted && styles.muted]}>
      {icon && <View style={styles.icon}><Feather name={icon} size={18} color={colors.navy} /></View>}
      <View style={styles.text}>
        <AppText variant="bodyMedium" numberOfLines={2}>{title}</AppText>
        {!!subtitle && <AppText variant="small" color={colors.textMuted} numberOfLines={2}>{subtitle}</AppText>}
      </View>
      {!!badge && <View style={styles.badge}><AppText variant="caption" color={colors.onPrimary}>{badge}</AppText></View>}
      {right}
      <Feather name="chevron-right" size={18} color={colors.textFaint} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md - 4, minHeight: 60, padding: space.md - 4, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  muted: { opacity: 0.6 },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint },
  text: { flex: 1, gap: 2 },
  badge: { minWidth: 24, height: 24, paddingHorizontal: 7, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.danger },
});
