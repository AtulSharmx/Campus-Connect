import Feather from '@expo/vector-icons/Feather';
import type { ErrorBoundaryProps } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { colors, layout, space } from '@/theme';
import { Button } from './Button';

// Shown instead of a red error screen if a screen crashes. Uses plain Text so it works
// even if the crash happened before fonts loaded.
export function CrashScreen({ retry }: ErrorBoundaryProps) {
  return (
    <View style={styles.root} accessibilityRole="alert">
      <View style={styles.icon}><Feather name="alert-triangle" size={26} color={colors.navy} /></View>
      <Text style={styles.title}>Something went wrong</Text>
      <Text style={styles.text}>This screen could not open. Try again, and if it keeps happening, close and reopen the app.</Text>
      <View style={styles.button}><Button label="Try again" onPress={() => retry()} /></View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm, padding: layout.screenPadding, backgroundColor: colors.background },
  icon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint, marginBottom: space.sm },
  title: { fontSize: 20, fontWeight: '600', color: colors.text, textAlign: 'center' },
  text: { fontSize: 16, lineHeight: 23, color: colors.textMuted, textAlign: 'center', maxWidth: 360 },
  button: { marginTop: space.md, minWidth: 180 },
});
