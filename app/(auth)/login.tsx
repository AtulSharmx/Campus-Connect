import * as Haptics from 'expo-haptics';
import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { InlineNotice } from '@/components/InlineNotice';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { normalizeRegNo, validateRegNo } from '@/features/auth/validation';
import { AuthError, signIn } from '@/services/authService';
import { colors, layout, space } from '@/theme';

export default function LoginScreen() {
  const [regNo, setRegNo] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ regNo?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const r = normalizeRegNo(regNo);
    const next = {
      regNo: validateRegNo(r) ?? undefined,
      password: password ? undefined : 'Enter your password.',
    };
    setErrors(next);
    if (next.regNo || next.password) return;

    setBusy(true);
    try {
      await signIn(r, password);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (e) {
      setErrors({ form: e instanceof AuthError ? e.message : 'Something went wrong. Please try again.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <View style={styles.brand}>
        <AppText variant="smallMedium" color={colors.blueText}>SGT University · Student project</AppText>
        <AppText variant="display" accessibilityRole="header">Campus Connect</AppText>
        <AppText color={colors.textMuted}>Log in with your registration number.</AppText>
      </View>

      {!!errors.form && <InlineNotice tone="error" text={errors.form} />}

      <TextField
        label="Registration number"
        value={regNo}
        onChangeText={setRegNo}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="username"
        error={errors.regNo}
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secret
        autoComplete="current-password"
        error={errors.password}
        onSubmitEditing={submit}
      />

      <Button label="Log in" onPress={submit} loading={busy} />

      <Link href="/forgot-password" style={styles.link}>
        <AppText variant="bodyMedium" color={colors.blueText}>Forgot password?</AppText>
      </Link>

      <View style={styles.footer}>
        <AppText color={colors.textMuted}>New to Campus Connect?</AppText>
        <Link href="/signup" style={styles.link}>
          <AppText variant="bodyMedium" color={colors.blueText}>Create an account</AppText>
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { gap: space.xs, marginTop: space.xl, marginBottom: space.md },
  link: { minHeight: layout.minTouch, paddingVertical: space.sm + 4 },
  footer: { marginTop: space.lg, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space.md },
});
