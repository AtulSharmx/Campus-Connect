import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { colors, layout, radius, space } from '@/theme';
import { AppText } from './AppText';
import { Button } from './Button';

type Props = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Centred confirmation dialog in the app's own style (used for log out and, later, admin actions). */
export function ConfirmDialog({ visible, title, message, confirmLabel, cancelLabel = 'Cancel', destructive, busy, onConfirm, onCancel }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View style={styles.center}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityLabel={cancelLabel} />
        <View style={styles.card} accessibilityViewIsModal>
          <AppText variant="title" accessibilityRole="header">{title}</AppText>
          <AppText color={colors.textMuted}>{message}</AppText>
          <View style={styles.actions}>
            <Button variant={destructive ? 'danger' : 'primary'} label={confirmLabel} onPress={onConfirm} loading={busy} />
            <Button variant="secondary" label={cancelLabel} onPress={onCancel} disabled={busy} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: layout.screenPadding, backgroundColor: colors.scrim },
  card: { width: '100%', maxWidth: 400, gap: space.sm, padding: space.lg, borderRadius: radius.xl, backgroundColor: colors.surface },
  actions: { gap: space.sm, marginTop: space.md },
});
