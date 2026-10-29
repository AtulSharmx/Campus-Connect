import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, layout, radius, space } from '@/theme';
import { AppText } from './AppText';

export type Option<T extends string | number> = { value: T; label: string };

type Props<T extends string | number> = {
  label: string;
  value: T | null;
  options: Option<T>[];
  onChange: (value: T | null) => void;
  placeholder?: string;
  error?: string;
  optional?: boolean;
};

// Plain modal list: predictable on Android, fully themed, works in Expo Go.
export function SelectField<T extends string | number>({
  label, value, options, onChange, placeholder = 'Select', error, optional,
}: Props<T>) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  const pick = (v: T | null) => {
    onChange(v);
    setOpen(false);
  };

  return (
    <View style={styles.wrap}>
      <AppText variant="label">
        {label}
        {optional && <AppText variant="small" color={colors.textMuted}> (optional)</AppText>}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? 'not selected'}`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.box, !!error && styles.boxError, pressed && styles.pressed]}>
        <AppText color={selected ? colors.text : colors.textFaint} style={styles.flex}>
          {selected?.label ?? placeholder}
        </AppText>
        <Feather name="chevron-down" size={20} color={colors.textMuted} />
      </Pressable>
      {!!error && <AppText variant="small" color={colors.danger}>{error}</AppText>}

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.scrim} onPress={() => setOpen(false)} accessibilityLabel="Close" />
        <SafeAreaView edges={['bottom']} style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <AppText variant="heading">{label}</AppText>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setOpen(false)} hitSlop={12}>
              <Feather name="x" size={22} color={colors.text} />
            </Pressable>
          </View>
          <FlatList
            data={options}
            keyExtractor={(o) => String(o.value)}
            ListHeaderComponent={optional ? <Row label="Skip for now" muted onPress={() => pick(null)} active={value === null} /> : undefined}
            renderItem={({ item }) => (
              <Row label={item.label} onPress={() => pick(item.value)} active={item.value === value} />
            )}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

function Row({ label, onPress, active, muted }: { label: string; onPress: () => void; active: boolean; muted?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <AppText color={muted ? colors.textMuted : colors.text} style={styles.flex}>{label}</AppText>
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
  pressed: { backgroundColor: colors.surfaceMuted },
  scrim: { flex: 1, backgroundColor: colors.scrim },
  sheet: {
    maxHeight: '70%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: layout.screenPadding,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  row: {
    minHeight: layout.minTouch + 4,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: layout.screenPadding,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
});
