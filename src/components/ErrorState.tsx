import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, View } from 'react-native';

import { colors, space } from '@/theme';
import { AppText } from './AppText';
import { Button } from './Button';

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  const offline = message.startsWith("You're offline");
  return (
    <View style={styles.wrap} accessibilityRole="alert">
      <View style={styles.icon}>
        <Feather name={offline ? 'wifi-off' : 'alert-circle'} size={22} color={colors.navy} />
      </View>
      <AppText variant="heading" style={styles.center}>{offline ? 'No connection' : "Couldn't load this"}</AppText>
      <AppText color={colors.textMuted} style={styles.center}>{message}</AppText>
      <View style={styles.button}>
        <Button variant="secondary" label="Try again" onPress={onRetry} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.sm, paddingVertical: space.xxl, paddingHorizontal: space.lg },
  icon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint, marginBottom: space.xs },
  center: { textAlign: 'center' },
  button: { marginTop: space.sm, minWidth: 160 },
});
