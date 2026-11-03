import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { InlineNotice } from '@/components/InlineNotice';
import { NavRow } from '@/components/NavRow';
import { SwitchRow } from '@/components/SwitchRow';
import { friendlyError, useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadAdminHome, setShowSamples } from '@/services/adminService';
import { signOut } from '@/services/authService';
import { colors, radius, space } from '@/theme';

const go = (path: string) => router.push(path as Href);

export default function AdminHomeScreen() {
  const { data, error, refreshing, refresh, retry, reload } = useLoader(loadAdminHome);
  const [samples, setSamples] = useState<boolean | null>(null);
  const [switchError, setSwitchError] = useState<string | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);
  useReloadOnFocus(reload);

  const showSamples = samples ?? data?.showSamples ?? false;
  const toggleSamples = async (on: boolean) => {
    setSamples(on);
    setSwitchError(null);
    try {
      await setShowSamples(on);
    } catch (e) {
      setSamples(!on);
      setSwitchError(friendlyError(e));
    }
  };

  return (
    <FormScreen
      title="Admin panel"
      subtitle="Campus Connect team"
      headerRight={<View style={styles.logout}><Button variant="secondary" label="Log out" onPress={() => setConfirmLogout(true)} /></View>}
      refreshing={refreshing}
      onRefresh={refresh}>
      {error && !data && <ErrorState message={error} onRetry={retry} />}
      <NavRow icon="check-square" title="Waiting for approval" subtitle="Club notices and club detail changes" badge={data?.pending} onPress={() => go('/admin/queue')} />
      <NavRow icon="inbox" title="Inbox" subtitle="Unanswered Ask Me questions and missing-club suggestions" badge={data?.inbox} onPress={() => go('/admin/inbox')} />

      <AppText variant="heading" style={styles.section}>Content</AppText>
      <NavRow icon="bell" title="Notices" subtitle="Post university notices, pin or remove notices" onPress={() => go('/admin/notices')} />
      <NavRow icon="users" title="Clubs" subtitle="Add, edit, publish and link club heads" onPress={() => go('/admin/clubs')} />
      <NavRow icon="map-pin" title="Places" subtitle="Block, floor and room for campus places" onPress={() => go('/admin/places')} />
      <NavRow icon="bar-chart-2" title="Polls" subtitle="Reported polls, hide, delete or pause a creator" badge={data?.reportedPolls} onPress={() => go('/admin/polls')} />
      <NavRow icon="message-circle" title="Ask Me answers" subtitle="FAQ cards, other phrasings and Most asked" onPress={() => go('/admin/faqs')} />

      <AppText variant="heading" style={styles.section}>People and settings</AppText>
      <NavRow icon="user" title="Users" subtitle="Names, courses and roles" onPress={() => go('/admin/users')} />
      <View style={styles.card}>
        <SwitchRow
          label="Show sample data"
          hint="Test places and FAQ cards marked [Sample]. Turn this off before the pilot."
          value={showSamples}
          onChange={toggleSamples}
          disabled={!data}
        />
        {!!switchError && <InlineNotice tone="error" text={switchError} />}
      </View>
      <ConfirmDialog
        visible={confirmLogout}
        title="Log out?"
        message="You will need to log in again to use the admin panel."
        confirmLabel="Log out"
        destructive
        onCancel={() => setConfirmLogout(false)}
        onConfirm={signOut}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: space.sm },
  logout: { minWidth: 120 },
  card: { gap: space.sm, padding: space.md - 4, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
});
