import { Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { colors, layout, radius, space, type as typeScale } from '@/theme';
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
  /** Optional text box, e.g. a short reason when rejecting. */
  input?: { placeholder: string; value: string; onChange: (v: string) => void };
};

/** Centred confirmation dialog in the app's own style (used for log out and, later, admin actions). */
export function ConfirmDialog({ visible, title, message, confirmLabel, cancelLabel = 'Cancel', destructive, busy, onConfirm, onCancel, input }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View style={styles.center}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityLabel={cancelLabel} />
        <View style={styles.card} accessibilityViewIsModal>
          <AppText variant="title" accessibilityRole="header">{title}</AppText>
          <AppText color={colors.textMuted}>{message}</AppText>
          {input && (
            <TextInput
              value={input.value}
              onChangeText={input.onChange}
              placeholder={input.placeholder}
              placeholderTextColor={colors.textFaint}
              accessibilityLabel={input.placeholder}
              multiline
              maxLength={300}
              style={styles.input}
            />
          )}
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
  input: { ...typeScale.body, color: colors.text, minHeight: 80, textAlignVertical: 'top', marginTop: space.sm, padding: space.md - 4, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
});
