import Feather from '@expo/vector-icons/Feather';
import { useMemo, useState } from 'react';
import { FlatList, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, layout, radius, space, type as typeScale } from '@/theme';
import { AppText } from './AppText';

export type Option<T extends string | number> = { value: T; label: string; hint?: string };

type Props<T extends string | number> = {
  label: string;
  value: T | null;
  options: Option<T>[];
  onChange: (value: T | null) => void;
  placeholder?: string;
  error?: string;
  optional?: boolean;
  /** Shown instead of opening the list, e.g. "Choose your course first". */
  disabledText?: string;
  /** Heading of the list when the field has no visible label (e.g. inside an admin table). */
  title?: string;
  /** Disable search for small numeric choices even if there are ten options. */
  searchable?: boolean;
};

const SEARCH_FROM = 10; // long lists get a search box

// Bottom-sheet list: predictable on Android, fully themed, works in Expo Go.
export function SelectField<T extends string | number>({
  label, value, options, onChange, placeholder = 'Select', error, optional, disabledText, title, searchable,
}: Props<T>) {
  // Phones get a bottom sheet; a laptop (admin website) gets a small centred dialog.
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = width >= 700;
  const hasSearch = searchable ?? options.length >= SEARCH_FROM;
  const sheetHeight = Math.min(
    height - insets.top - space.md,
    height * (wide ? 0.7 : 0.85),
    80 + insets.bottom + (hasSearch ? 72 : 0) + Math.max(1, options.length + (optional ? 1 : 0)) * 64,
  );
  const heading = title ?? label;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = options.find((o) => o.value === value);
  const disabled = !!disabledText;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => `${o.label} ${o.hint ?? ''}`.toLowerCase().includes(q)) : options;
  }, [options, query]);

  const close = () => {
    Keyboard.dismiss();
    setOpen(false);
    setQuery('');
  };
  const pick = (v: T | null) => {
    onChange(v);
    close();
  };

  return (
    <View style={styles.wrap}>
      {!!label && (
        <AppText variant="label">
          {label}
          {optional && <AppText variant="small" color={colors.textMuted}> (optional)</AppText>}
        </AppText>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${heading}: ${selected?.label ?? disabledText ?? 'not selected'}`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => { Keyboard.dismiss(); setOpen(true); }}
        style={({ pressed }) => [styles.box, !!error && styles.boxError, disabled && styles.boxDisabled, pressed && styles.pressed]}>
        <AppText color={selected ? colors.text : colors.textFaint} style={styles.flex} numberOfLines={1}>
          {selected?.label ?? disabledText ?? placeholder}
        </AppText>
        <Feather name="chevron-down" size={20} color={disabled ? colors.textFaint : colors.textMuted} />
      </Pressable>
      {!!error && <AppText variant="small" color={colors.danger}>{error}</AppText>}

      <Modal visible={open} animationType={wide ? 'fade' : 'slide'} transparent onRequestClose={close}>
        <View style={styles.modalRoot}>
          <Pressable style={styles.scrim} onPress={close} accessibilityLabel="Close" />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[styles.sheetWrap, wide && styles.dialogWrap]} pointerEvents="box-none">
            <SafeAreaView edges={['bottom']} style={[styles.sheet, { height: sheetHeight }, wide && styles.dialog]} accessibilityViewIsModal>
              <View style={styles.sheetHeader}>
                <AppText variant="heading">{heading}</AppText>
                <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} hitSlop={12}>
                  <Feather name="x" size={22} color={colors.text} />
                </Pressable>
              </View>
              {hasSearch && (
                <View style={styles.search}>
                  <Feather name="search" size={17} color={colors.textMuted} />
                  <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder={`Search ${heading.toLowerCase()}`}
                    placeholderTextColor={colors.textFaint}
                    accessibilityLabel={`Search ${heading}`}
                    autoCorrect={false}
                    style={styles.searchInput}
                  />
                </View>
              )}
              <FlatList
                style={styles.list}
                data={shown}
                keyExtractor={(o) => String(o.value)}
                keyboardShouldPersistTaps="handled"
                ListHeaderComponent={optional ? <Row label="Skip for now" muted onPress={() => pick(null)} active={value === null} /> : undefined}
                ListEmptyComponent={
                  <AppText color={colors.textMuted} style={styles.empty}>No match. Try another word, or choose Other.</AppText>
                }
                renderItem={({ item }) => (
                  <Row label={item.label} hint={item.hint} onPress={() => pick(item.value)} active={item.value === value} />
                )}
              />
            </SafeAreaView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}

type RowProps = { label: string; hint?: string; onPress: () => void; active: boolean; muted?: boolean };

function Row({ label, hint, onPress, active, muted }: RowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.flex}>
        <AppText color={muted ? colors.textMuted : colors.text}>{label}</AppText>
        {!!hint && <AppText variant="caption" color={colors.textMuted}>{hint}</AppText>}
      </View>
      {active && <Feather name="check" size={20} color={colors.blueText} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs + 2 },
  flex: { flex: 1 },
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
  boxError: { borderColor: colors.danger },
  boxDisabled: { backgroundColor: colors.surfaceMuted },
  pressed: { backgroundColor: colors.surfaceMuted },
  modalRoot: { flex: 1 },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
  sheetWrap: { flex: 1, justifyContent: 'flex-end' },
  list: { flex: 1 },
  sheet: {
    width: '100%',
    maxHeight: '100%',
    flexShrink: 1,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  dialogWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.lg },
  dialog: { maxWidth: 440, borderRadius: radius.lg },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: layout.screenPadding,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    margin: space.md - 4,
    marginHorizontal: layout.screenPadding,
    paddingHorizontal: space.md - 4,
    minHeight: 44,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  searchInput: { flex: 1, ...typeScale.body, color: colors.text, paddingVertical: space.sm },
  row: {
    minHeight: layout.minTouch + 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.sm,
    paddingHorizontal: layout.screenPadding,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  empty: { padding: layout.screenPadding },
});
