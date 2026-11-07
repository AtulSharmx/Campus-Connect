import Feather from '@expo/vector-icons/Feather';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ListGroup, ListRow } from '@/components/ListGroup';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { useAuth } from '@/features/auth/AuthProvider';
import { roleLabel, yearLabel } from '@/features/auth/options';
import { signOut } from '@/services/authService';
import { canUsePhonePush, phonePushSettings } from '@/services/pushNotifications';
import { colors, radius, space } from '@/theme';

const go = (path: string) => router.push(path as Href);
// Sections slide in one after another, briefly; skipped when the phone asks for less motion.
const enter = (i: number) => FadeInDown.duration(260).delay(40 * i);

export default function MeScreen() {
  const { profile } = useAuth();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [pushMessage, setPushMessage] = useState('Notices and team request updates on your phone');
  const leadsClub = profile?.role === 'club_head';

  return (
    <Screen scroll fill>
      <AppText variant="largeTitle" accessibilityRole="header" style={styles.title}>Me</AppText>

      {profile && (
        <Animated.View entering={enter(0)}>
          <PressableScale onPress={() => go('/profile')} accessibilityLabel={`${profile.full_name}. View your profile`} style={styles.hero}>
            <View style={styles.avatar}>
              <AppText variant="title" color={colors.navy}>{profile.full_name.trim()[0]?.toUpperCase()}</AppText>
            </View>
            <View style={styles.flex}>
              <AppText variant="heading" numberOfLines={1}>{profile.full_name}</AppText>
              <AppText variant="small" color={colors.textMuted} numberOfLines={1}>
                {profile.course}, {yearLabel(profile.course, profile.year)}
              </AppText>
              <View style={styles.heroFoot}>
                {profile.role !== 'student' && (
                  <View style={styles.role}><AppText variant="caption" color={colors.navy}>{roleLabel[profile.role]}</AppText></View>
                )}
                <AppText variant="smallMedium" color={colors.blueText}>View profile</AppText>
              </View>
            </View>
            <Feather name="chevron-right" size={20} color={colors.textFaint} />
          </PressableScale>
        </Animated.View>
      )}

      {leadsClub && (
        <Animated.View entering={enter(1)}>
          <ListGroup title="Your club">
            <ListRow icon="users" title="Manage my club" subtitle="Details, notices and their status" onPress={() => go('/manage')} />
          </ListGroup>
        </Animated.View>
      )}

      <Animated.View entering={enter(2)}>
        <ListGroup title="Account">
          <ListRow icon="user" title="Profile" subtitle="Your details and course" onPress={() => go('/profile')} />
          <ListRow icon="lock" title="Change password" onPress={() => go('/change-password')} />
          {canUsePhonePush && profile && <ListRow icon="bell" title="Phone notifications" subtitle={pushMessage}
            onPress={async () => setPushMessage(await phonePushSettings(profile.id))} />}
        </ListGroup>
      </Animated.View>

      <Animated.View entering={enter(3)}>
        <ListGroup title="About">
          <ListRow icon="shield" title="Your privacy" subtitle="What we keep and who can see it" onPress={() => go('/privacy')} />
        </ListGroup>
      </Animated.View>

      <Animated.View entering={enter(4)}>
        <ListGroup>
          <ListRow icon="log-out" title="Log out" danger onPress={() => setConfirmLogout(true)} />
        </ListGroup>
      </Animated.View>

      {/* Sits at the bottom on tall phones; follows the content on short ones. */}
      <View style={styles.footer}>
        <AppText variant="smallMedium" color={colors.textMuted}>Campus Connect</AppText>
        <AppText variant="small" color={colors.textMuted}>Made by students, for students.</AppText>
      </View>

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

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md - 2,
    padding: space.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint },
  heroFoot: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: 4 },
  role: { paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: colors.blueTint },
  title: { textAlign: 'center' },
  footer: { alignItems: 'center', gap: 2, marginTop: 'auto', paddingTop: space.lg },
});
