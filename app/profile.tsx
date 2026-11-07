import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { FormScreen } from '@/components/FormScreen';
import { InlineNotice } from '@/components/InlineNotice';
import { ListGroup, ListRow } from '@/components/ListGroup';
import { SelectField } from '@/components/SelectField';
import { TextField } from '@/components/TextField';
import { useAuth } from '@/features/auth/AuthProvider';
import { courseOptions, roleLabel, yearLabel, yearOptionsFor } from '@/features/auth/options';
import { clubEmailToLogin, isClubEmail, maskPhone, validateName } from '@/features/auth/validation';
import { friendlyError } from '@/lib/useLoader';
import { updateProfile } from '@/services/authService';
import { colors, space } from '@/theme';

export default function ProfileScreen() {
  const { profile, session, refreshProfile } = useAuth();
  const clubAccount = isClubEmail(session?.user.email);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile?.full_name ?? '');
  const [course, setCourse] = useState<string | null>(profile?.course ?? null);
  const [year, setYear] = useState<number | null>(profile?.year ?? null);
  const [errors, setErrors] = useState<{ name?: string; course?: string; year?: string }>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null);

  if (!profile) return <FormScreen title="Profile" back={{ label: 'Me', fallback: '/me' }}>{null}</FormScreen>;

  const startEdit = () => {
    setName(profile.full_name);
    setCourse(profile.course);
    setYear(profile.year);
    setErrors({});
    setNotice(null);
    setEditing(true);
  };

  const save = async () => {
    const e = {
      name: validateName(name) ?? undefined,
      course: course ? undefined : 'Choose your course.',
      year: year ? undefined : 'Choose your year.',
    };
    setErrors(e);
    if (e.name || e.course || e.year) return;
    setBusy(true);
    try {
      await updateProfile(profile.id, { full_name: name.trim(), course: course!, year: year! });
      await refreshProfile();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setNotice({ tone: 'info', text: 'Your profile is updated.' });
      setEditing(false);
    } catch (err) {
      setNotice({ tone: 'error', text: friendlyError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormScreen title="Profile" back={{ label: 'Me', fallback: '/me' }}>
      <Animated.View entering={FadeInDown.duration(260)} style={styles.head}>
        <View style={styles.avatar}>
          <AppText style={styles.initial} color={colors.navy}>{profile.full_name.trim()[0]?.toUpperCase()}</AppText>
        </View>
        <AppText variant="title" style={styles.center}>{profile.full_name}</AppText>
        <AppText color={colors.textMuted} style={styles.center}>
          {profile.course}, {yearLabel(profile.course, profile.year)} · {roleLabel[profile.role]}
        </AppText>
      </Animated.View>

      {notice && <InlineNotice tone={notice.tone} text={notice.text} />}

      <Animated.View layout={LinearTransition.duration(220)}>
        {editing ? (
          <Animated.View entering={FadeIn.duration(200)} style={styles.form}>
            <TextField label="Full name" value={name} onChangeText={setName} autoComplete="name" autoCapitalize="words" error={errors.name} />
            <SelectField
              label="Course"
              value={course}
              options={courseOptions}
              onChange={(c) => {
                setCourse(c);
                if (!yearOptionsFor(c).some((o) => o.value === year)) setYear(null);
              }}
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
            <Button label="Save changes" onPress={save} loading={busy} />
            <Button variant="ghost" label="Cancel" onPress={() => setEditing(false)} disabled={busy} />
          </Animated.View>
        ) : (
          <Animated.View entering={FadeIn.duration(200)} style={styles.form}>
            <ListGroup title="Your details" footer="Only you can see your registration number and mobile number. Other students never see them.">
              <ListRow icon="user" title="Name" value={profile.full_name} />
              <ListRow icon="book-open" title="Course" value={profile.course} />
              <ListRow icon="calendar" title="Year" value={yearLabel(profile.course, profile.year)} />
              <ListRow icon="hash" title={clubAccount ? 'Club login' : 'Registration no.'} value={clubAccount && session?.user.email ? clubEmailToLogin(session.user.email) : profile.reg_no} />
              <ListRow icon="phone" title="Mobile" value={maskPhone(profile.phone)} />
            </ListGroup>
            <Button variant="secondary" label="Edit name, course or year" onPress={startEdit} />
            <AppText variant="caption" color={colors.textFaint} style={styles.center}>
              {clubAccount ? 'Your club login belongs to the club. Ask the Campus Connect team if account details need correcting.' : 'Your registration number and mobile number cannot be changed here. Ask the Campus Connect team if they are wrong.'}
            </AppText>
          </Animated.View>
        )}
      </Animated.View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: 2, paddingVertical: space.sm },
  avatar: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint, marginBottom: space.sm },
  initial: { fontSize: 34, lineHeight: 40 },
  center: { textAlign: 'center' },
  form: { gap: space.md },
});
