import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, space } from '@/theme';
import { AppText } from './AppText';

type Props = { title: string; icon?: ComponentProps<typeof Feather>['name']; actionLabel?: string; onAction?: () => void };

export function SectionHeader({ title, icon, actionLabel, onAction }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.title}>
        {icon && <Feather name={icon} size={18} color={colors.navy} />}
        <AppText variant="heading" accessibilityRole="header">{title}</AppText>
      </View>
      {actionLabel && onAction && (
        <Pressable accessibilityRole="link" onPress={onAction} hitSlop={12} style={styles.action}>
          <AppText variant="smallMedium" color={colors.blueText}>{actionLabel}</AppText>
          <Feather name="arrow-right" size={15} color={colors.blueText} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.sm + 4 },
  title: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  action: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: space.xs },
});
