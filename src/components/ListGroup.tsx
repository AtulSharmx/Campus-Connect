import Feather from '@expo/vector-icons/Feather';
import { Children, Fragment, type ComponentProps, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, layout, radius, space } from '@/theme';
import { AppText } from './AppText';

type IconName = ComponentProps<typeof Feather>['name'];

/** A titled card of rows with hairline dividers, like a phone's Settings app. */
export function ListGroup({ title, footer, children }: { title?: string; footer?: string; children: ReactNode }) {
  const rows = Children.toArray(children).filter(Boolean);
  return (
    <View style={styles.group}>
      {title && <AppText variant="caption" color={colors.textMuted} style={styles.title}>{title.toUpperCase()}</AppText>}
      <View style={styles.card}>
        {rows.map((row, i) => (
          <Fragment key={i}>
            {i > 0 && <View style={styles.divider} />}
            {row}
          </Fragment>
        ))}
      </View>
      {footer && <AppText variant="caption" color={colors.textFaint} style={styles.footer}>{footer}</AppText>}
    </View>
  );
}

type RowProps = {
  icon?: IconName;
  title: string;
  value?: string;
  subtitle?: string;
  danger?: boolean;
  badge?: number;
  onPress?: () => void;
};

/** One row. With onPress it is a button with a chevron; without, it shows a label and value. */
export function ListRow({ icon, title, value, subtitle, danger, badge, onPress }: RowProps) {
  const tint = danger ? colors.danger : colors.navy;
  const body = (
    <>
      {icon && (
        <View style={[styles.icon, danger && styles.iconDanger]}>
          <Feather name={icon} size={17} color={tint} />
        </View>
      )}
      <View style={styles.text}>
        <AppText variant="bodyMedium" color={danger ? colors.danger : colors.text}>{title}</AppText>
        {!!subtitle && <AppText variant="small" color={colors.textMuted}>{subtitle}</AppText>}
      </View>
      {!!value && <AppText color={colors.textMuted} numberOfLines={1} style={styles.value}>{value}</AppText>}
      {!!badge && <View style={styles.badge}><AppText variant="caption" color={colors.onPrimary}>{badge}</AppText></View>}
      {onPress && !danger && <Feather name="chevron-right" size={18} color={colors.textFaint} />}
    </>
  );
  if (!onPress) return <View style={styles.row} accessible accessibilityLabel={`${title}${value ? `: ${value}` : ''}`}>{body}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}${subtitle ? `. ${subtitle}` : ''}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.xs + 2 },
  title: { marginLeft: space.md - 4, letterSpacing: 0.6 },
  footer: { marginHorizontal: space.md - 4 },
  card: { borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.borderStrong, marginLeft: 62 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md - 4, minHeight: layout.minTouch + 8, paddingHorizontal: space.md - 4, paddingVertical: space.sm },
  pressed: { backgroundColor: colors.surfaceMuted },
  icon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint },
  iconDanger: { backgroundColor: colors.dangerTint },
  text: { flex: 1, gap: 1 },
  value: { maxWidth: '50%', textAlign: 'right' },
  badge: { minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.danger },
});
