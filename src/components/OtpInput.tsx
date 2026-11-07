import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { colors, fonts, layout, radius, space } from '@/theme';
import { AppText } from './AppText';

type Props = {
  value: string;
  onChangeText: (code: string) => void;
  error?: string | null;
  disabled?: boolean;
  onSubmit?: () => void;
};

/** Six visual cells, one real input: manual typing, paste and backspace never
 * have to jump focus between six separate text fields. No SMS permission. */
export function OtpInput({ value, onChangeText, error, disabled = false, onSubmit }: Props) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const { fontScale } = useWindowDimensions();
  const code = value.replace(/\D/g, '').slice(0, 6);
  const active = Math.min(code.length, 5);
  useEffect(() => {
    if (!disabled) input.current?.focus();
  }, [disabled]);

  return <View style={styles.wrap}>
    <View style={styles.labelRow}>
      <AppText variant="label">6-digit code</AppText>
      {!!code && <Pressable accessibilityRole="button" accessibilityLabel="Clear verification code" disabled={disabled}
        onPress={() => { onChangeText(''); input.current?.focus(); }} style={styles.clear}>
        <AppText variant="smallMedium" color={disabled ? colors.textFaint : colors.blueText}>Clear</AppText>
      </Pressable>}
    </View>
    <View style={[styles.codeRow, disabled && styles.disabled]}>
      <View style={styles.cells} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {Array.from({ length: 6 }, (_, i) => (
          <View key={i} style={[styles.cell, { minHeight: Math.max(56, Math.ceil(28 * fontScale) + space.md) },
            !!code[i] && styles.filled, focused && i === active && !disabled && styles.active, !!error && styles.invalid]}>
            {code[i] ? <Animated.View key={code[i]} entering={FadeIn.duration(120).reduceMotion(ReduceMotion.System)}>
              <AppText style={styles.digit} color={colors.navy}>{code[i]}</AppText>
            </Animated.View> : <View style={styles.dash} />}
          </View>
        ))}
      </View>
      <TextInput
        ref={input}
        accessibilityLabel="6-digit verification code"
        accessibilityHint={error || 'Type or paste your 6-digit code.'}
        value={code}
        onChangeText={text => onChangeText(text.replace(/\D/g, '').slice(0, 6))}
        editable={!disabled}
        autoComplete="off"
        textContentType="none"
        importantForAutofill="noExcludeDescendants"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="number-pad"
        inputMode="numeric"
        // Allow formatted clipboard codes (e.g. 123 456); clamp after cleanup.
        maxLength={64}
        caretHidden
        selection={{ start: code.length, end: code.length }}
        underlineColorAndroid="transparent"
        disableFullscreenUI
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={onSubmit}
        style={styles.nativeInput}
      />
    </View>
    {error ? <AppText variant="small" color={colors.danger} accessibilityLiveRegion="polite">{error}</AppText> :
      <AppText variant="small" color={colors.textMuted}>Enter your 6-digit code, or paste it here.</AppText>}
  </View>;
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: layout.minTouch },
  clear: { minWidth: layout.minTouch, minHeight: layout.minTouch, alignItems: 'flex-end', justifyContent: 'center' },
  codeRow: { position: 'relative', overflow: 'hidden' },
  // Paint a solid layer over the native input, including the gaps. Some Android
  // text/accessibility rendering overrides transparent glyph colors. Keep the
  // real input full-size for typing and let touches pass through this layer.
  cells: { position: 'relative', zIndex: 1, backgroundColor: colors.background,
    flexDirection: 'row', gap: space.sm, ...(Platform.OS === 'web' ? {} : { direction: 'ltr' as const }) },
  cell: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', paddingVertical: space.sm,
    borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.md, backgroundColor: colors.surface },
  filled: { borderColor: colors.navy },
  active: { borderWidth: 2, borderColor: colors.blueText, backgroundColor: colors.blueTint },
  invalid: { borderColor: colors.danger, backgroundColor: colors.dangerTint },
  digit: { fontFamily: fonts.semibold, fontSize: 24, lineHeight: 28, textAlign: 'center', fontVariant: ['tabular-nums'] },
  dash: { width: 6, height: 2, borderRadius: 1, backgroundColor: colors.borderStrong },
  // Covered visually, not hidden/unmounted: still focusable and available to
  // keyboard input even when Android ignores the transparent text color.
  nativeInput: { ...StyleSheet.absoluteFill, zIndex: 0, color: 'transparent', fontSize: 24, padding: 0, backgroundColor: 'transparent' },
  disabled: { opacity: 0.6 },
});
