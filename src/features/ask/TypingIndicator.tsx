import { StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { colors } from '@/theme';

export function TypingIndicator() {
  const reduced = useReducedMotion();
  return (
    <View style={styles.row} accessible accessibilityRole="text" accessibilityLabel="Checking campus info" accessibilityState={{ busy: true }}>
      <View style={styles.dots} accessible={false} importantForAccessibility="no-hide-descendants">
        {[0, 1, 2].map(i => (
          <Animated.View key={i} style={[styles.dot, !reduced && {
            animationName: { '0%': { opacity: 0.3 }, '50%': { opacity: 1 }, '100%': { opacity: 0.3 } },
            animationDuration: 1000, animationDelay: i * 160,
            animationIterationCount: 'infinite', animationTimingFunction: 'linear',
          }]} />
        ))}
      </View>
      <AppText variant="caption" color={colors.textMuted}>Checking campus info…</AppText>
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4, flexWrap: 'wrap' },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.navy },
});
