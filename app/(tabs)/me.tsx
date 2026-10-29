import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { InlineNotice } from '@/components/InlineNotice';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { useAuth } from '@/features/auth/AuthProvider';
import { yearOptions } from '@/features/auth/options';
import { passwordStrength, strengthHint, validatePassword } from '@/features/auth/validation';
import { AuthError, changePassword, signOut } from '@/services/authService';
import { colors, radius, space } from '@/theme';

const roleLabel = { student: 'Student', club_head: 'Club head', admin: 'Admin' } as const;

export default function MeScreen() {
  const { profile } = useAuth();
  const [showPw, setShowPw] = useState(false);

  return (
    <Screen scroll>
      <AppText variant="title" accessibilityRole="header">Me</AppText>

      {profile && (
        <View style={styles.card}>
          <AppText variant="heading">{profile.full_name}</AppText>
          <AppText color={colors.textMuted}>
            {profile.course} · {yearOptions.find((y) => y.value === profile.year)?.label}
          </AppText>
          {profile.role !== 'student' && <AppText variant="smallMedium">{roleLabel[profile.role]}</AppText>}
          <AppText variant="caption" color={colors.textFaint}>Details provided by you.</AppText>
        </View>
      )}

      {showPw ? <ChangePassword onDone={() => setShowPw(false)} /> : (
        <Button variant="secondary" label="Change password" onPress={() => setShowPw(true)} />
      )}

      <View style={styles.section}>
        <AppText variant="heading">Privacy</AppText>
        <AppText color={colors.textMuted}>
          We store only your name, registration number, course, year, optional block and mobile number. Your
          registration number and mobile number are never shown to other students.
        </AppText>
      </View>

      <Button variant="secondary" label="Log out" onPress={signOut} />
    </Screen>
  );
}

function ChangePassword({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const e = validatePassword(pw) ?? (pw !== confirm ? 'Passwords do not match.' : null);
    setError(e);
    if (e) return;
    setBusy(true);
    try {
      await changePassword(pw);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setDone(true);
    } catch (err) {
      setError(err instanceof AuthError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <View style={styles.section}>
        <InlineNotice text="Your password has been changed." />
        <Button variant="secondary" label="Close" onPress={onDone} />
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <AppText variant="heading">Change password</AppText>
      {!!error && <InlineNotice tone="error" text={error} />}
      <TextField label="New password" value={pw} onChangeText={setPw} secret autoComplete="new-password"
        hint={pw ? strengthHint[passwordStrength(pw)] : 'Use at least 8 characters.'} />
      <TextField label="Confirm new password" value={confirm} onChangeText={setConfirm} secret autoComplete="new-password" />
      <Button label="Save new password" onPress={save} loading={busy} />
      <Button variant="ghost" label="Cancel" onPress={onDone} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space.xs,
    padding: space.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
  },
  section: { gap: space.sm + 4, marginTop: space.sm },
});
