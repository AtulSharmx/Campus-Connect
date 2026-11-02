import { Pressable, StyleSheet, View } from 'react-native';

import { colors, space } from '@/theme';
import { AppText } from './AppText';

type Props = { title: string; actionLabel?: string; onAction?: () => void };

export function SectionHeader({ title, actionLabel, onAction }: Props) {
  return (
    <View style={styles.row}>
      <AppText variant="heading" accessibilityRole="header">{title}</AppText>
      {actionLabel && onAction && (
        <Pressable accessibilityRole="link" onPress={onAction} hitSlop={12} style={styles.action}>
          <AppText variant="smallMedium" color={colors.blueText}>{actionLabel}</AppText>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.sm + 4 },
  action: { paddingVertical: space.xs },
});
