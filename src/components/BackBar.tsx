import Feather from '@expo/vector-icons/Feather';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, layout, space } from '@/theme';
import { AppText } from './AppText';

/** Top bar for pushed screens. Falls back to `fallback` when opened directly (e.g. from a link). */
export function BackBar({ label, fallback }: { label: string; fallback: Href }) {
  return (
    <View style={styles.bar}>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.navigate(fallback))}
        accessibilityRole="button"
        accessibilityLabel={`Back to ${label}`}
        hitSlop={8}
        style={styles.back}>
        <Feather name="chevron-left" size={24} color={colors.blueText} />
        <AppText variant="bodyMedium" color={colors.blueText}>{label}</AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: 48, justifyContent: 'center', paddingHorizontal: space.sm },
  back: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', minHeight: layout.minTouch, paddingRight: space.sm },
});
