import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { InlineNotice } from '@/components/InlineNotice';
import { friendlyError } from '@/lib/useLoader';
import { suggestClub } from '@/services/clubService';
import { colors, layout, radius, space, type as typeScale } from '@/theme';

type Props = { visible: boolean; onClose: () => void };

// "Know a club that is missing?" Saves the text only; who sent it is not stored.
export function SuggestClubSheet({ visible, onClose }: Props) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const close = () => {
    onClose();
    setTimeout(() => { setText(''); setSent(false); setError(null); }, 300);
  };

  const send = async () => {
    if (text.trim().length < 2) {
      setError('Write the club name, and anything else you know about it.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await suggestClub(text);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSent(true);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={close}>
      <Pressable style={styles.scrim} onPress={close} accessibilityLabel="Close" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <SafeAreaView edges={['bottom']} style={styles.sheet}>
          <View style={styles.grabber} />
          <View style={styles.head}>
            <AppText variant="title">{sent ? 'Thanks for telling us' : 'Tell us about a club'}</AppText>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} hitSlop={12}>
              <Feather name="x" size={22} color={colors.text} />
            </Pressable>
          </View>

          {sent ? (
            <>
              <AppText color={colors.textMuted}>
                The team will check the details with the club before adding it, so it may take a few days to appear.
              </AppText>
              <Button label="Done" onPress={close} />
            </>
          ) : (
            <>
              <AppText color={colors.textMuted}>
                Which club is missing? Add its Instagram handle or anything else that helps us find it.
              </AppText>
              {!!error && <InlineNotice tone="error" text={error} />}
              <TextInput
                value={text}
                onChangeText={setText}
                multiline
                maxLength={500}
                placeholder="For example: Chess club, @sgtchess"
                placeholderTextColor={colors.textFaint}
                accessibilityLabel="Club details"
                style={styles.input}
              />
              <Button label="Send" onPress={send} loading={busy} />
            </>
          )}
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: colors.scrim },
  sheet: {
    gap: space.md,
    padding: layout.screenPadding,
    paddingTop: space.sm,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong, marginBottom: space.xs },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  input: {
    ...typeScale.body,
    color: colors.text,
    minHeight: 110,
    textAlignVertical: 'top',
    padding: space.md - 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
});
