import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, layout, radius, space, type as typeScale } from '@/theme';
import { AppText } from './AppText';

type Props = TextInputProps & {
  label: string;
  error?: string;
  hint?: string;
  secret?: boolean;
  /** Blocks pasting (used for "confirm password", so it has to be typed again). */
  noPaste?: boolean;
};

export function TextField({ label, error, hint, secret, noPaste, style, ...rest }: Props) {
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);
  const [pasteBlocked, setPasteBlocked] = useState(false);

  // A paste (or keyboard clipboard suggestion) adds several characters in one change; typing adds one.
  const onChangeText = (text: string) => {
    if (noPaste && text.length - (rest.value?.length ?? 0) > 1) {
      setPasteBlocked(true);
      return;
    }
    setPasteBlocked(false);
    rest.onChangeText?.(text);
  };
  const message = error ?? (pasteBlocked ? 'Please type it again. Pasting is turned off here.' : undefined);

  return (
    <View style={styles.wrap}>
      <AppText variant="label">{label}</AppText>
      <View
        style={[
          styles.box,
          focused && styles.boxFocused,
          !!message && styles.boxError,
        ]}>
        <TextInput
          {...rest}
          onChangeText={onChangeText}
          contextMenuHidden={noPaste || rest.contextMenuHidden}
          accessibilityLabel={label}
          // Passwords are case-sensitive; stop the keyboard capitalising the first letter.
          autoCapitalize={secret ? (rest.autoCapitalize ?? 'none') : rest.autoCapitalize}
          autoCorrect={secret ? (rest.autoCorrect ?? false) : rest.autoCorrect}
          secureTextEntry={secret && hidden}
          placeholderTextColor={colors.textFaint}
          onFocus={(e) => { setFocused(true); rest.onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); rest.onBlur?.(e); }}
          style={[styles.input, rest.multiline && styles.multiline, style]}
        />
        {secret && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            onPress={() => setHidden((h) => !h)}
            hitSlop={8}
            style={styles.eye}>
            <Feather name={hidden ? 'eye' : 'eye-off'} size={20} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
      {message ? (
        <AppText variant="small" color={colors.danger} accessibilityLiveRegion="polite">{message}</AppText>
      ) : hint ? (
        <AppText variant="small" color={colors.textMuted}>{hint}</AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs + 2 },
  box: {
    minHeight: layout.minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md - 4,
  },
  boxFocused: { borderColor: colors.navy },
  boxError: { borderColor: colors.danger },
  input: { flex: 1, ...typeScale.body, color: colors.text, paddingVertical: space.sm + 4 },
  multiline: { minHeight: 112, textAlignVertical: 'top' },
  eye: { paddingLeft: space.sm, minHeight: layout.minTouch, justifyContent: 'center' },
});
