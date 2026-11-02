import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, fonts, layout, radius, space } from '@/theme';
import { AppText } from './AppText';

type Props = { label: string; value: string | null; onChange: (iso: string | null) => void; hint?: string };

/** Web version: the browser's own date box (the phone date picker does not run on the web). */
export function DateField({ label, value, onChange, hint }: Props) {
  return (
    <View style={styles.wrap}>
      <AppText variant="label">{label} <AppText variant="small" color={colors.textMuted}>(optional)</AppText></AppText>
      <View style={styles.row}>
        <input
          type="date"
          aria-label={label}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value || null)}
          style={{
            flex: 1,
            minHeight: layout.minTouch,
            padding: `0 ${space.md - 4}px`,
            borderRadius: radius.md,
            border: `1px solid ${colors.border}`,
            background: colors.surface,
            color: colors.text,
            fontFamily: fonts.regular,
            fontSize: 16,
          }}
        />
        {value && (
          <Pressable onPress={() => onChange(null)} accessibilityRole="button" accessibilityLabel={`Clear ${label}`} style={styles.clear}>
            <Feather name="x" size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
      {!!hint && <AppText variant="small" color={colors.textMuted}>{hint}</AppText>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs + 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  clear: { width: layout.minTouch, height: layout.minTouch, alignItems: 'center', justifyContent: 'center' },
});
