import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/Button';
import { FormScreen } from '@/components/FormScreen';
import { InlineNotice } from '@/components/InlineNotice';
import { TextField } from '@/components/TextField';
import { passwordStrength, strengthHint, validatePassword } from '@/features/auth/validation';
import { AuthError, changePassword } from '@/services/authService';

export default function ChangePasswordScreen() {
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

  return (
    <FormScreen title="Change password" subtitle="Use at least 8 characters. Mix letters and numbers." back={{ label: 'Me', fallback: '/me' }}>
      {done ? (
        <>
          <InlineNotice text="Your password has been changed. Use it next time you log in." />
          <Button label="Done" onPress={() => router.back()} />
        </>
      ) : (
        <>
          {!!error && <InlineNotice tone="error" text={error} />}
          <TextField label="New password" value={pw} onChangeText={setPw} secret autoComplete="new-password"
            hint={pw ? strengthHint[passwordStrength(pw)] : 'Use at least 8 characters.'} />
          <TextField label="Confirm new password" value={confirm} onChangeText={setConfirm} secret noPaste autoComplete="off" />
          <Button label="Save new password" onPress={save} loading={busy} />
        </>
      )}
    </FormScreen>
  );
}
