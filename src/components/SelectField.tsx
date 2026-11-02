import Feather from '@expo/vector-icons/Feather';
import { useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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
};

const SEARCH_FROM = 10; // long lists get a search box

// Bottom-sheet list: predictable on Android, fully themed, works in Expo Go.
export function SelectField<T extends string | number>({
  label, value, options, onChange, placeholder = 'Select', error, optional, disabledText,
}: Props<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = options.find((o) => o.value === value);
  const disabled = !!disabledText;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => `${o.label} ${o.hint ?? ''}`.toLowerCase().includes(q)) : options;
  }, [options, query]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };
  const pick = (v: T | null) => {
    onChange(v);
    close();
  };

  return (
    <View style={styles.wrap}>
      <AppText variant="label">
        {label}
        {optional && <AppText variant="small" color={colors.textMuted}> (optional)</AppText>}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? disabledText ?? 'not selected'}`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.box, !!error && styles.boxError, disabled && styles.boxDisabled, pressed && styles.pressed]}>
        <AppText color={selected ? colors.text : colors.textFaint} style={styles.flex} numberOfLines={1}>
          {selected?.label ?? disabledText ?? placeholder}
        </AppText>
        <Feather name="chevron-down" size={20} color={disabled ? colors.textFaint : colors.textMuted} />
      </Pressable>
      {!!error && <AppText variant="small" color={colors.danger}>{error}</AppText>}

      <Modal visible={open} animationType="slide" transparent onRequestClose={close}>
        <Pressable style={styles.scrim} onPress={close} accessibilityLabel="Close" />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <SafeAreaView edges={['bottom']} style={[styles.sheet, options.length >= SEARCH_FROM && styles.sheetTall]}>
            <View style={styles.sheetHeader}>
              <AppText variant="heading">{label}</AppText>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} hitSlop={12}>
                <Feather name="x" size={22} color={colors.text} />
              </Pressable>
            </View>
            {options.length >= SEARCH_FROM && (
              <View style={styles.search}>
                <Feather name="search" size={17} color={colors.textMuted} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder={`Search ${label.toLowerCase()}`}
                  placeholderTextColor={colors.textFaint}
                  accessibilityLabel={`Search ${label}`}
                  autoCorrect={false}
                  style={styles.searchInput}
                />
              </View>
            )}
            <FlatList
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
  scrim: { flex: 1, backgroundColor: colors.scrim },
  sheet: {
    maxHeight: '70%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  sheetTall: { height: '85%', maxHeight: '85%' },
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
