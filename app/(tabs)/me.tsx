import * as Haptics from 'expo-haptics';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { InlineNotice } from '@/components/InlineNotice';
import { NavRow } from '@/components/NavRow';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { useAuth } from '@/features/auth/AuthProvider';
import { yearLabel } from '@/features/auth/options';
import { passwordStrength, strengthHint, validatePassword } from '@/features/auth/validation';
import { AuthError, changePassword, signOut } from '@/services/authService';
import { colors, layout, radius, space } from '@/theme';

const roleLabel = { student: 'Student', club_head: 'Club head', admin: 'Admin' } as const;

const PRIVACY = [
  'We keep only your name, registration number, course, year and mobile number.',
  'Other students never see your registration number or mobile number.',
  'Questions you send from Ask Me are saved without your name.',
];

export default function MeScreen() {
  const { profile } = useAuth();
  const [showPw, setShowPw] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Leaving the Me tab closes the change-password form, so it starts fresh next time.
  useFocusEffect(useCallback(() => () => setShowPw(false), []));

  return (
    <Screen scroll>
      <AppText variant="largeTitle" accessibilityRole="header">Me</AppText>

      {profile && (
        <View style={[styles.card, styles.profile]}>
          <View style={styles.avatar}>
            <AppText variant="title" color={colors.navy}>{profile.full_name.trim()[0]?.toUpperCase()}</AppText>
          </View>
          <View style={styles.flex}>
            <AppText variant="heading">{profile.full_name}</AppText>
            <AppText color={colors.textMuted}>{profile.course}, {yearLabel(profile.course, profile.year)}</AppText>
          </View>
          {profile.role !== 'student' && (
            <View style={styles.role}><AppText variant="caption" color={colors.navy}>{roleLabel[profile.role]}</AppText></View>
          )}
        </View>
      )}

      {(profile?.role === 'club_head' || profile?.role === 'admin') && (
        <NavRow icon="users" title="Manage my club" subtitle="Club details, notices and their status" onPress={() => router.push('/manage' as Href)} />
      )}
      {profile?.role === 'admin' && (
        <InlineNotice text="The admin panel is on the Campus Connect admin website. Log in there on a laptop with the same registration number and password." />
      )}

      {showPw ? <ChangePassword onDone={() => setShowPw(false)} /> : (
        <NavRow icon="lock" title="Change password" onPress={() => setShowPw(true)} />
      )}

      <View style={[styles.card, styles.privacy]}>
        <View style={styles.privacyHead}>
          <View style={styles.privacyIcon}><Feather name="shield" size={18} color={colors.successText} /></View>
          <AppText variant="heading">Your privacy</AppText>
        </View>
        {PRIVACY.map((line) => (
          <View key={line} style={styles.point}>
            <Feather name="check" size={16} color={colors.successText} style={styles.pointIcon} />
            <AppText variant="small" color={colors.textMuted} style={styles.flex}>{line}</AppText>
          </View>
        ))}
      </View>

      <Pressable onPress={() => setConfirmLogout(true)} accessibilityRole="button" style={styles.logout}>
        <Feather name="log-out" size={18} color={colors.danger} />
        <AppText variant="bodyMedium" color={colors.danger}>Log out</AppText>
      </Pressable>

      <ConfirmDialog
        visible={confirmLogout}
        title="Log out?"
        message="You will need your registration number and password to log in again."
        confirmLabel="Log out"
        destructive
        busy={loggingOut}
        onCancel={() => setConfirmLogout(false)}
        onConfirm={async () => {
          setLoggingOut(true);
          await signOut();
          // The app switches to the login screen on its own once the session ends.
        }}
      />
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
      <TextField label="Confirm new password" value={confirm} onChangeText={setConfirm} secret noPaste autoComplete="off" />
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
  flex: { flex: 1 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: space.md - 4 },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint },
  role: { paddingHorizontal: space.sm + 2, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.blueTint },
  privacy: { gap: space.sm + 2 },
  privacyHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2, marginBottom: 2 },
  privacyIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.successTint },
  point: { flexDirection: 'row', gap: space.sm + 2 },
  pointIcon: { marginTop: 2 },
  logout: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, minHeight: layout.minTouch + 4, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.dangerTint, backgroundColor: colors.surface },
});
