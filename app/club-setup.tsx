import * as Haptics from 'expo-haptics';
import { useState } from 'react';

import { AuthHeader } from '@/components/AuthHeader';
import { Button } from '@/components/Button';
import { InlineNotice } from '@/components/InlineNotice';
import { Screen } from '@/components/Screen';
import { SelectField } from '@/components/SelectField';
import { TextField } from '@/components/TextField';
import { useAuth } from '@/features/auth/AuthProvider';
import { courseOptions, yearOptionsFor } from '@/features/auth/options';
import {
  clubEmailToLogin, normalizePhone, passwordStrength, strengthHint, validateName, validatePassword, validatePhone,
} from '@/features/auth/validation';
import { AuthError, setupClubAccount, signOut } from '@/services/authService';

type Errors = Partial<Record<'fullName' | 'course' | 'year' | 'phone' | 'password' | 'confirm' | 'form', string>>;

// First login with a club ID from the team. The president's details become this account's profile,
// and the team's password is replaced, so only the president can log in from now on.
export default function ClubSetupScreen() {
  const { session, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState('');
  const [course, setCourse] = useState<string | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const loginId = session?.user.email ? clubEmailToLogin(session.user.email) : 'your club';

  const submit = async () => {
    const p = normalizePhone(phone);
    const e: Errors = {
      fullName: validateName(fullName) ?? undefined,
      course: course ? undefined : 'Select your course.',
      year: year ? undefined : 'Select your year.',
      phone: validatePhone(p) ?? undefined,
      password: validatePassword(password) ?? undefined,
      confirm: confirm === password ? undefined : 'Passwords do not match.',
    };
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;

    setBusy(true);
    try {
      await setupClubAccount({ fullName, course: course!, year: year!, phone: p, password });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await refreshProfile(); // the profile now exists, so the app opens
    } catch (err) {
      setErrors({ form: err instanceof AuthError ? err.message : 'Something went wrong. Please try again.' });
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <AuthHeader
        title="Set up your club account"
        subtitle={`You are logged in as ${loginId}. Add the president's details and choose your own password.`}
      />

      {!!errors.form && <InlineNotice tone="error" text={errors.form} />}
      <TextField label="President's full name" value={fullName} onChangeText={setFullName} autoComplete="name" error={errors.fullName} />
      <SelectField
        label="Course"
        value={course}
        options={courseOptions}
        onChange={(c) => {
          setCourse(c);
          if (!yearOptionsFor(c).some((o) => o.value === year)) setYear(null);
        }}
        placeholder="Choose your course"
        error={errors.course}
      />
      <SelectField
        label="Year"
        value={year}
        options={yearOptionsFor(course)}
        onChange={setYear}
        placeholder="Choose your year"
        disabledText={course ? undefined : 'Choose your course first'}
        error={errors.year}
      />
      <TextField
        label="Mobile number"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        autoComplete="tel"
        maxLength={14}
        error={errors.phone}
        hint="Never shown to other students."
      />
      <TextField
        label="New password"
        value={password}
        onChangeText={setPassword}
        secret
        autoComplete="new-password"
        error={errors.password}
        hint={password ? strengthHint[passwordStrength(password)] : 'Use at least 8 characters.'}
      />
      <TextField label="Confirm new password" value={confirm} onChangeText={setConfirm} secret noPaste autoComplete="off" error={errors.confirm} />

      <InlineNotice text="This account belongs to the club. When a new president takes over, the team gives them a fresh login." />
      <Button label="Finish setup" onPress={submit} loading={busy} />
      <Button variant="ghost" label="Log out" onPress={signOut} />
    </Screen>
  );
}
