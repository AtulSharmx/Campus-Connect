import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, layout, space } from '@/theme';
import { AppText } from './AppText';

type Props = { title: string; subtitle?: string; back?: boolean };

export function AuthHeader({ title, subtitle, back }: Props) {
  return (
    <View style={styles.wrap}>
      {back && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          hitSlop={8}
          style={styles.back}>
          <Feather name="arrow-left" size={22} color={colors.text} />
        </Pressable>
      )}
      <AppText variant="title" accessibilityRole="header">{title}</AppText>
      {!!subtitle && <AppText color={colors.textMuted}>{subtitle}</AppText>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs, marginBottom: space.sm },
  back: { width: layout.minTouch, height: layout.minTouch, justifyContent: 'center', marginLeft: -space.sm + 2, marginBottom: space.xs },
});
