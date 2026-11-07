import Feather from '@expo/vector-icons/Feather';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ErrorState } from '@/components/ErrorState';
import { InlineNotice } from '@/components/InlineNotice';
import { SwitchRow } from '@/components/SwitchRow';
import { AdminButton, AdminPage, Badge, Grid, Panel, Row, StatCard } from '@/features/admin/AdminUI';
import { greeting } from '@/lib/dates';
import { friendlyError, useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadAdminHome, setShowSamples } from '@/services/adminService';
import { colors, space } from '@/theme';

const go = (path: string) => router.push(path as Href);

export default function AdminDashboard() {
  const { data, error, refreshing, refresh, retry, reload } = useLoader(loadAdminHome);
  const [samples, setSamples] = useState<boolean | null>(null);
  const [switchError, setSwitchError] = useState<string | null>(null);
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

  const todo = data ? [
    { n: data.pending, label: 'club notices and detail changes waiting for approval', href: '/admin/queue', icon: 'check-square' as const },
    { n: data.inbox, label: 'unanswered questions and club suggestions in the inbox', href: '/admin/inbox', icon: 'inbox' as const },
    { n: data.reportedPolls, label: 'polls reported by students', href: '/admin/polls', icon: 'flag' as const },
    { n: data.newFeedback, label: 'new Campus Voice messages', href: '/admin/voice', icon: 'message-square' as const },
    { n: data.reportedLostFound, label: 'reported Lost & Found posts', href: '/admin/lost-found', icon: 'search' as const },
  ].filter((t) => t.n > 0) : [];

  return (
    <AdminPage
      title={`${greeting()}`}
      description="Here is what needs the team's attention on Campus Connect."
      refreshing={refreshing}
      onRefresh={refresh}
      actions={<AdminButton variant="primary" icon="plus" label="New university notice" onPress={() => go('/admin/notice-new')} />}>
      {error && !data && <ErrorState message={error} onRetry={retry} />}

      <Grid min={200}>
        <StatCard label="Waiting for approval" value={data?.pending} icon="check-square" tone={data?.pending ? 'warning' : 'neutral'} hint="Club notices and edits" onPress={() => go('/admin/queue')} />
        <StatCard label="Inbox" value={data?.inbox} icon="inbox" tone={data?.inbox ? 'info' : 'neutral'} hint="Questions Ask Me could not answer" onPress={() => go('/admin/inbox')} />
        <StatCard label="Reported polls" value={data?.reportedPolls} icon="flag" tone={data?.reportedPolls ? 'danger' : 'neutral'} hint={`${data?.activePolls ?? 0} polls open now`} onPress={() => go('/admin/polls')} />
        <StatCard label="Students" value={data?.users} icon="user" hint={`${data?.clubHeads ?? 0} club heads`} onPress={() => go('/admin/users')} />
      </Grid>

      <View style={styles.columns}>
        <View style={styles.main}>
          <Panel title="Needs attention" description="Everything that is waiting on the team." flush>
            {!data ? null : todo.length ? (
              todo.map((t) => (
                <Row key={t.href} onPress={() => go(t.href)} accessibilityLabel={`${t.n} ${t.label}`}>
                  <View style={styles.todoIcon}><Feather name={t.icon} size={16} color={colors.navy} /></View>
                  <AppText variant="small" style={styles.flex}>
                    <AppText variant="smallMedium">{t.n}</AppText> {t.label}
                  </AppText>
                  <Feather name="chevron-right" size={16} color={colors.textFaint} />
                </Row>
              ))
            ) : (
              <View style={styles.allClear}>
                <Feather name="check-circle" size={18} color={colors.successText} />
                <AppText variant="small" color={colors.textMuted}>All clear. Nothing is waiting for the team right now.</AppText>
              </View>
            )}
          </Panel>

          <Panel title="Content" description="What students can see in the app today." flush>
            {[
              { label: 'Clubs', n: data?.clubs, href: '/admin/clubs', icon: 'users' as const },
              { label: 'Live notices', n: data?.liveNotices, href: '/admin/notices', icon: 'bell' as const },
              { label: 'Places', n: data?.places, href: '/admin/places', icon: 'map-pin' as const },
              { label: 'Ask Me answers', n: data?.answers, href: '/admin/faqs', icon: 'message-circle' as const },
            ].map((c) => (
              <Row key={c.href} onPress={() => go(c.href)} accessibilityLabel={`${c.label}: ${c.n ?? ''}`}>
                <Feather name={c.icon} size={16} color={colors.textMuted} />
                <AppText variant="smallMedium" style={[styles.flex, styles.indent]}>{c.label}</AppText>
                <AppText variant="smallMedium" color={colors.textMuted} style={styles.count}>{c.n ?? '…'}</AppText>
                <Feather name="chevron-right" size={16} color={colors.textFaint} />
              </Row>
            ))}
          </Panel>
        </View>

        <View style={styles.side}>
          <Panel title="Quick actions">
            <AdminButton icon="bell" label="Post a university notice" onPress={() => go('/admin/notice-new')} />
            <AdminButton icon="message-circle" label="Add an Ask Me answer" onPress={() => go('/admin/faq/new')} />
            <AdminButton icon="map-pin" label="Add a place" onPress={() => go('/admin/place/new')} />
            <AdminButton icon="users" label="Add a club" onPress={() => go('/admin/club/new')} />
          </Panel>

          <Panel title="Settings">
            <SwitchRow
              label="Show sample data"
              hint="Test places and answers marked [Sample]. Keep this off for real students."
              value={showSamples}
              onChange={toggleSamples}
              disabled={!data}
            />
            <View style={styles.badgeRow}>
              <Badge label={showSamples ? 'Samples visible' : 'Samples hidden'} tone={showSamples ? 'warning' : 'success'} dot />
            </View>
            {!!switchError && <InlineNotice tone="error" text={switchError} />}
          </Panel>
        </View>
      </View>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  indent: { marginLeft: space.sm + 2 },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: space.lg - 4, alignItems: 'flex-start' },
  main: { flexGrow: 2, flexBasis: 480, gap: space.lg - 4 },
  side: { flexGrow: 1, flexBasis: 280, gap: space.lg - 4 },
  todoIcon: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint, marginRight: space.sm + 2 },
  allClear: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.lg - 4 },
  count: { marginRight: space.sm },
  badgeRow: { flexDirection: 'row' },
});
