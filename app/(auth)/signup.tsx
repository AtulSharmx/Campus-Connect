import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { AuthHeader } from '@/components/AuthHeader';
import { Button } from '@/components/Button';
import { InlineNotice } from '@/components/InlineNotice';
import { Screen } from '@/components/Screen';
import { SelectField, type Option } from '@/components/SelectField';
import { TextField } from '@/components/TextField';
import { courseOptions, yearOptionsFor } from '@/features/auth/options';
import {
  normalizePhone, normalizeRegNo, passwordStrength, strengthHint,
  validateName, validatePassword, validatePhone, validateRegNo,
} from '@/features/auth/validation';
import { listSignupBlocks, setPendingSignup } from '@/services/authService';

type Errors = Partial<Record<'fullName' | 'regNo' | 'course' | 'year' | 'phone' | 'password' | 'confirm', string>>;

export default function SignupScreen() {
  const [fullName, setFullName] = useState('');
  const [regNo, setRegNo] = useState('');
  const [course, setCourse] = useState<string | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [block, setBlock] = useState<string | null>(null);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [blocks, setBlocks] = useState<Option<string>[]>([]);

  useEffect(() => {
    listSignupBlocks().then((rows) =>
      setBlocks(rows.map((p) => ({ value: p.id, label: p.block ? `${p.name} (${p.block})` : p.name }))),
    );
  }, []);

  const next = () => {
    const r = normalizeRegNo(regNo);
    const p = normalizePhone(phone);
    const e: Errors = {
      fullName: validateName(fullName) ?? undefined,
      regNo: validateRegNo(r) ?? undefined,
      course: course ? undefined : 'Select your course.',
      year: year ? undefined : 'Select your year.',
      phone: validatePhone(p) ?? undefined,
      password: validatePassword(password) ?? undefined,
      confirm: confirm === password ? undefined : 'Passwords do not match.',
    };
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;

    setPendingSignup({ fullName, regNo: r, course: course!, year: year!, blockPlaceId: block, phone: p, password });
    router.push({ pathname: '/otp', params: { mode: 'signup', phone: p } });
  };

  const strength = password ? strengthHint[passwordStrength(password)] : 'Use at least 8 characters.';

  return (
    <Screen scroll>
      <AuthHeader back title="Create your account" subtitle="These details are provided by you and shown as such." />

      <TextField label="Full name" value={fullName} onChangeText={setFullName} autoComplete="name" error={errors.fullName} />
      <TextField
        label="Registration number"
        value={regNo}
        onChangeText={setRegNo}
        autoCapitalize="characters"
        autoCorrect={false}
        error={errors.regNo}
        hint="You will use this to log in. Other students never see it."
      />
      <SelectField
        label="Course"
        value={course}
        options={courseOptions}
        onChange={(c) => {
          setCourse(c);
          // Keep the year only if it still exists for the new course (e.g. 5th year is not valid for BCA).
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
      {blocks.length > 0 && (
        <SelectField label="Block or building" value={block} options={blocks} onChange={setBlock} optional placeholder="Skip for now" />
      )}
      <TextField
        label="Mobile number"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        autoComplete="tel"
        maxLength={14}
        error={errors.phone}
        hint="Used only for login codes. Never shown to anyone."
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secret
        autoComplete="new-password"
        error={errors.password}
        hint={strength}
      />
      <TextField label="Confirm password" value={confirm} onChangeText={setConfirm} secret noPaste autoComplete="off" error={errors.confirm} />

      <InlineNotice text="Campus Connect is a student project, not an official university system." />
      <Button label="Continue" onPress={next} />
    </Screen>
  );
}
