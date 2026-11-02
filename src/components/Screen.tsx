import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors, layout, space } from '@/theme';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  /** Scroll content fills the screen, so a footer can be pushed to the bottom. */
  fill?: boolean;
};

export function Screen({ children, scroll, edges = ['top'], fill }: Props) {
  const body = scroll ? (
    <ScrollView contentContainerStyle={[styles.content, fill && styles.grow]} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.fill]}>{children}</View>
  );

  return (
    <SafeAreaView style={styles.root} edges={edges}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {body}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  grow: { flexGrow: 1 },
  // Phones use the full width; on a laptop (admin website) forms stay a comfortable width.
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', padding: layout.screenPadding, paddingBottom: space.xl, gap: space.md },
});
