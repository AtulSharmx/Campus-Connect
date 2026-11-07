import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppText } from '@/components/AppText';
import { AuthHeader } from '@/components/AuthHeader';
import { Button } from '@/components/Button';
import { InlineNotice } from '@/components/InlineNotice';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { OtpInput } from '@/components/OtpInput';
import { normalizeRegNo, validatePassword, validateRegNo } from '@/features/auth/validation';
import { passwordRecovery } from '@/services/passwordRecovery';

export default function ForgotPasswordScreen() {
  const [step, setStep] = useState<'registration' | 'otp' | 'password' | 'done'>('registration');
  const [regNo, setRegNo] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [maskedPhone, setMaskedPhone] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const wait = Math.max(0, Math.ceil((resendAt - now) / 1000));
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(null);
    try { await action(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Please try again.'); }
    finally { lock.current = false; setBusy(false); }
  }
  const send = () => run(async () => {
    const normalized = normalizeRegNo(regNo);
    const invalid = validateRegNo(normalized);
    if (invalid) throw new Error(invalid);
    const result = await passwordRecovery({ action: 'send', regNo: normalized });
    setRegNo(normalized); setChallengeId(result.challengeId); setMaskedPhone(result.maskedPhone);
    setResendAt(result.resendAvailableAt); setNow(Date.now()); setCode(''); setStep('otp');
  });
  const verify = () => run(async () => {
    if (!/^\d{6}$/.test(code)) throw new Error('Enter the 6-digit code.');
    const result = await passwordRecovery({ action: 'verify', challengeId, code });
    if (!result.resetToken) throw new Error('Could not verify this code. Request another code.');
    setResetToken(result.resetToken); setCode(''); setStep('password');
  });
  const reset = () => run(async () => {
    const invalid = validatePassword(password);
    if (invalid) throw new Error(invalid);
    if (confirm !== password) throw new Error('Passwords do not match.');
    await passwordRecovery({ action: 'reset', challengeId, resetToken, password });
    setPassword(''); setConfirm(''); setResetToken(''); setStep('done');
  });
  return (
    <Screen scroll>
      <AuthHeader back title={step === 'otp' ? 'Enter the code' : step === 'password' ? 'Choose a new password' : step === 'done' ? 'Password changed' : 'Reset your password'}
        subtitle={step === 'registration' ? 'Enter your registration number to use the mobile number saved at signup.' : step === 'otp' ? `Code for your registered mobile ${maskedPhone}.` : undefined} />
      {step !== 'done' && <InlineNotice tone="info" text="Password reset needs a real verification code. It is unavailable while signup uses a demo code." />}
      {!!error && step !== 'otp' && <InlineNotice tone="error" text={error} />}
      {step === 'registration' && <>
        <TextField label="Registration number" value={regNo} onChangeText={setRegNo} autoCapitalize="characters" autoCorrect={false} onSubmitEditing={send} />
        <Button label="Continue" loading={busy} onPress={send} />
      </>}
      {step === 'otp' && <>
        <OtpInput value={code} onChangeText={v => { setCode(v); setError(null); }} error={error} disabled={busy} onSubmit={verify} />
        <Button label="Verify and continue" loading={busy} onPress={verify} disabled={code.length !== 6} />
        <Button variant="ghost" label={wait ? `Resend OTP in ${wait}s` : 'Resend OTP'} disabled={wait > 0 || busy} onPress={send} />
        <Button variant="ghost" label="Change registration number" disabled={busy} onPress={() => { setError(null); setStep('registration'); }} />
      </>}
      {step === 'password' && <>
        <TextField label="New password" value={password} onChangeText={setPassword} secret autoComplete="new-password" hint="Use at least 8 characters." />
        <TextField label="Confirm new password" value={confirm} onChangeText={setConfirm} secret autoComplete="new-password" onSubmitEditing={reset} />
        <Button label="Save new password" loading={busy} onPress={reset} />
        <Button variant="ghost" label="Request a new code" disabled={busy || wait > 0} onPress={send} />
      </>}
      {step === 'done' && <>
        <AppText>You can now log in with your new password.</AppText>
        <Button label="Back to login" onPress={() => router.replace({ pathname: '/login', params: { regNo } })} />
      </>}
    </Screen>
  );
}
