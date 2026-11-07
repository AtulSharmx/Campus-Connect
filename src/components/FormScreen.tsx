import type { Href } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, layout, space } from '@/theme';
import { AppText } from './AppText';
import { BackBar } from './BackBar';

type Props = {
  title: string;
  subtitle?: string;
  back?: { label: string; fallback: Href };
  children: ReactNode;
  /** Sticky area at the bottom, e.g. the Save button. */
  footer?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  showTitle?: boolean;
};

/** Layout for admin and club-portal screens: back bar, title, scrolling body, optional sticky footer. */
export function FormScreen({ title, subtitle, back, children, footer, refreshing, onRefresh, showTitle = true }: Props) {
  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.root}>
      {back ? <BackBar label={back.label} fallback={back.fallback} /> : <View style={styles.noBack} />}
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.navy} colors={[colors.navy]} /> : undefined}>
          {(showTitle || subtitle) && <View style={styles.head}>
            {showTitle && <AppText variant="display" accessibilityRole="header" style={styles.center}>{title}</AppText>}
            {!!subtitle && <AppText color={colors.textMuted} style={styles.center}>{subtitle}</AppText>}
          </View>}
          {children}
        </ScrollView>
        {footer && <View style={styles.footer}>{footer}</View>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  // On a laptop the content stays a readable width, centred.
  body: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: layout.screenPadding, paddingBottom: space.xl, gap: space.md },
  head: { gap: space.xs, marginBottom: space.xs },
  center: { textAlign: 'center' },
  noBack: { height: space.lg },
  footer: { width: '100%', maxWidth: 760, alignSelf: 'center', gap: space.sm, paddingHorizontal: layout.screenPadding, paddingVertical: space.sm + 2, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
});
