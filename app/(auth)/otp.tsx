import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { AuthHeader } from '@/components/AuthHeader';
import { Button } from '@/components/Button';
import { InlineNotice } from '@/components/InlineNotice';
import { MessageCard } from '@/components/MessageCard';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { maskPhone } from '@/features/auth/validation';
import { AuthError, getPendingSignup, setPendingSignup, signUp } from '@/services/authService';
import { OTP_LIMITS, OtpError, otpService } from '@/services/otpService';
import { colors, space } from '@/theme';

export default function OtpScreen() {
  const { phone = '' } = useLocalSearchParams<{ phone: string }>();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [existingRegNo, setExistingRegNo] = useState<string | null>(null);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const sentOnce = useRef(false);

  const send = useCallback(async () => {
    setError(null);
    try {
      const { resendAvailableAt } = await otpService.send(phone);
      setResendAt(resendAvailableAt);
      setInfo(`We sent a ${OTP_LIMITS.codeLength}-digit code to ${maskPhone(phone)}.`);
    } catch (e) {
      setError(e instanceof OtpError ? e.message : 'Could not send the code. Please try again.');
    }
  }, [phone]);

  useEffect(() => {
    if (!sentOnce.current) {
      sentOnce.current = true;
      send();
    }
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [send]);

  // Pending details live only in memory; if the app was restarted they are gone.
  const pending = getPendingSignup();
  if (!pending) {
    return (
      <Screen>
        <AuthHeader back title="Start again" subtitle="Your signup details were cleared. Please fill in the form again." />
        <Button label="Back to signup" onPress={() => router.replace('/signup')} />
      </Screen>
    );
  }

  const verify = async () => {
    if (!new RegExp(`^\\d{${OTP_LIMITS.codeLength}}$`).test(code)) {
      setError(`Enter the ${OTP_LIMITS.codeLength}-digit code.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await otpService.verify(phone, code);
      const { signedIn } = await signUp(pending);
      setPendingSignup(null);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // Signed in: the root navigator switches to Home on its own.
      if (!signedIn) router.replace('/login');
    } catch (e) {
      if (e instanceof AuthError && e.code === 'exists') {
        setExistingRegNo(pending.regNo);
        return;
      }
      setError(e instanceof OtpError || e instanceof AuthError ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const wait = Math.max(0, Math.ceil((resendAt - now) / 1000));

  if (existingRegNo) {
    return (
      <Screen scroll>
        <AuthHeader back title="Almost there" />
        <MessageCard
          icon="user-check"
          title="You already have an account"
          text={`Registration number ${existingRegNo} is already registered on Campus Connect. Log in with your password instead.`}>
          <Button
            label="Log in"
            onPress={() => {
              setPendingSignup(null);
              router.replace({ pathname: '/login', params: { regNo: existingRegNo } });
            }}
          />
          <Button variant="secondary" label="Use a different registration number" onPress={() => router.back()} />
        </MessageCard>
        <AppText variant="small" color={colors.textMuted} style={styles.center}>
          Forgot your password? You can reset it from the login screen.
        </AppText>
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <AuthHeader back title="Enter the code" subtitle={info ?? `Sending a code to ${maskPhone(phone)}…`} />

      {otpService.isTestMode && <InlineNotice tone="warning" text="Pilot build: test OTP in use." />}
      {!!error && <InlineNotice tone="error" text={error} />}

      <TextField
        label="Code"
        value={code}
        onChangeText={(t) => setCode(t.replace(/\D/g, ''))}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={OTP_LIMITS.codeLength}
        onSubmitEditing={verify}
      />
      <Button label="Verify and create account" onPress={verify} loading={busy} />

      <View style={styles.resend}>
        {wait > 0 ? (
          <AppText color={colors.textMuted}>You can request a new code in {wait} s.</AppText>
        ) : (
          <Button variant="ghost" label="Send a new code" onPress={send} />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  resend: { marginTop: space.sm, alignItems: 'flex-start' },
  center: { textAlign: 'center' },
});
