import { StyleSheet, Switch, View } from 'react-native';

import { colors, layout, space } from '@/theme';
import { AppText } from './AppText';

type Props = { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean };

export function SwitchRow({ label, hint, value, onChange, disabled }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <AppText variant="bodyMedium">{label}</AppText>
        {!!hint && <AppText variant="small" color={colors.textMuted}>{hint}</AppText>}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        accessibilityLabel={label}
        trackColor={{ false: colors.borderStrong, true: colors.blue }}
        thumbColor={colors.surface}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: layout.minTouch },
  text: { flex: 1, gap: 2 },
});
