import { useEffect } from 'react';
import type { DimensionValue, StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { colors, radius } from '@/theme';

type Props = { width?: DimensionValue; height: number; round?: number; style?: StyleProp<ViewStyle> };

// Grey placeholder that gently pulses while content loads.
export function Skeleton({ width = '100%', height, round = radius.sm, style }: Props) {
  const reduce = useReducedMotion();
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (!reduce) pulse.set(withRepeat(withTiming(0.45, { duration: 850, easing: Easing.inOut(Easing.quad) }), -1, true));
  }, [pulse, reduce]);

  const animated = useAnimatedStyle(() => ({ opacity: pulse.get() }));
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width, height, borderRadius: round, backgroundColor: colors.skeleton }, animated, style]}
    />
  );
}
