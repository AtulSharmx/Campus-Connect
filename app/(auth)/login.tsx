import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { InlineNotice } from '@/components/InlineNotice';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { isClubLogin, normalizeRegNo, TEAM_USERNAME, validateRegNo } from '@/features/auth/validation';
import { AuthError, signIn } from '@/services/authService';
import { IS_ADMIN_WEB } from '@/lib/platform';
import { colors, fonts, layout, space } from '@/theme';

const isWeb = IS_ADMIN_WEB;

export default function LoginScreen() {
  // Signup sends people here with their registration number when they already have an account.
  const params = useLocalSearchParams<{ regNo?: string }>();
  const [regNo, setRegNo] = useState(params.regNo ?? '');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ regNo?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const r = normalizeRegNo(regNo);
    const next = {
      regNo: (r === TEAM_USERNAME || isClubLogin(r) ? null : validateRegNo(r)) ?? undefined,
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
    <Screen scroll fill>
      <View style={styles.brand}>
        <Image source={require('../../assets/images/logo-mark.png')} style={styles.logo} contentFit="contain" accessibilityIgnoresInvertColors />
        <AppText style={styles.wordmark} accessibilityRole="header">
          <AppText style={[styles.wordmark, styles.wordmarkBold]}>Campus</AppText> Connect
        </AppText>
      </View>

      <View style={styles.form}>
        {!!errors.form && <InlineNotice tone="error" text={errors.form} />}
        <TextField
          label="Registration number"
          value={regNo}
          onChangeText={setRegNo}
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="username"
          error={errors.regNo}
          hint={isWeb ? undefined : 'Club presidents: use your club ID, like ALANKAR@CLUB.'}
        />
        <TextField
          label="Password"
          value={password}
          onChangeText={setPassword}
          secret
          autoComplete="current-password"
          autoFocus={!!params.regNo}
          error={errors.password}
          onSubmitEditing={submit}
        />
        <Link href="/forgot-password" style={styles.forgot}>
          <AppText variant="smallMedium" color={colors.blueText}>Forgot password?</AppText>
        </Link>
        <Button label="Log in" onPress={submit} loading={busy} />
      </View>

      {isWeb ? (
        <AppText variant="small" color={colors.textMuted} style={styles.webNote}>
          Admin panel for the Campus Connect team. Students use the phone app.
        </AppText>
      ) : (
      <View style={styles.footer}>
        <View style={styles.divider}>
          <View style={styles.line} />
          <AppText variant="small" color={colors.textMuted}>New to Campus Connect?</AppText>
          <View style={styles.line} />
        </View>
        <Button variant="secondary" label="Create an account" onPress={() => router.push('/signup')} />
      </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  webNote: { textAlign: 'center', marginTop: space.lg },
  brand: { alignItems: 'center', gap: space.md, marginTop: space.xxl, marginBottom: space.lg },
  logo: { width: 64, height: 77 },
  wordmark: { fontFamily: fonts.regular, fontSize: 30, lineHeight: 36, letterSpacing: -0.8, color: colors.navy, textAlign: 'center' },
  wordmarkBold: { fontFamily: fonts.bold },
  form: { gap: space.md },
  forgot: { alignSelf: 'flex-end', minHeight: layout.minTouch - 8, paddingVertical: space.sm, marginTop: -space.sm },
  // Pushed to the bottom of the screen on tall phones; follows the form on short ones.
  footer: { marginTop: 'auto', paddingTop: space.xl, gap: space.md },
  divider: { flexDirection: 'row', alignItems: 'center', gap: space.md - 4 },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
});
