import DateTimePicker from '@react-native-community/datetimepicker';
import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { shortDate } from '@/lib/dates';
import { colors, layout, radius, space } from '@/theme';
import { AppText } from './AppText';

type Props = { label: string; value: string | null; onChange: (iso: string | null) => void; hint?: string };

const toIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Optional date (YYYY-MM-DD). Opens the phone's own date picker. */
export function DateField({ label, value, onChange, hint }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.wrap}>
      <AppText variant="label">{label} <AppText variant="small" color={colors.textMuted}>(optional)</AppText></AppText>
      <View style={styles.row}>
        <Pressable
          onPress={() => setOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${value ? shortDate(value) : 'not set'}`}
          style={({ pressed }) => [styles.box, pressed && styles.pressed]}>
          <Feather name="calendar" size={18} color={colors.textMuted} />
          <AppText color={value ? colors.text : colors.textFaint} style={styles.flex}>
            {value ? `${shortDate(value)} ${value.slice(0, 4)}` : 'Choose a date'}
          </AppText>
        </Pressable>
        {value && (
          <Pressable onPress={() => onChange(null)} accessibilityRole="button" accessibilityLabel={`Clear ${label}`} hitSlop={8} style={styles.clear}>
            <Feather name="x" size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
      {!!hint && <AppText variant="small" color={colors.textMuted}>{hint}</AppText>}
      {open && (
        <DateTimePicker
          value={value ? new Date(`${value}T12:00:00`) : new Date()}
          mode="date"
          onChange={(event, date) => {
            setOpen(false);
            if (event.type === 'set' && date) onChange(toIso(date));
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs + 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1 },
  box: {
    flex: 1,
    minHeight: layout.minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    paddingHorizontal: space.md - 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.surfaceMuted },
  clear: { width: layout.minTouch, height: layout.minTouch, alignItems: 'center', justifyContent: 'center' },
});
