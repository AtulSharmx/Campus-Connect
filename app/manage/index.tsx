import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { MessageCard } from '@/components/MessageCard';
import { Monogram } from '@/components/Monogram';
import { NavRow } from '@/components/NavRow';
import { Skeleton } from '@/components/Skeleton';
import { StatusPill } from '@/components/StatusDot';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadMyClub } from '@/services/portalService';
import { colors, radius, space } from '@/theme';

export default function ManageClubScreen() {
  const { data: club, error, loading, refreshing, refresh, retry, reload } = useLoader(loadMyClub);
  useReloadOnFocus(reload);

  return (
    <FormScreen title="Manage my club" back={{ label: 'Me', fallback: '/me' }} refreshing={refreshing} onRefresh={refresh}>
      {loading ? (
        <Skeleton height={90} round={radius.lg} />
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !club ? (
        <MessageCard
          title="You are not linked to a club yet"
          text="An admin links each club head to their club. Ask the Campus Connect team to link your account."
        />
      ) : (
        <>
          <View style={styles.card}>
            <Monogram name={club.name} size={52} />
            <View style={styles.flex}>
              <AppText variant="title">{club.name}</AppText>
              <StatusPill status={club.recruitment_status} />
            </View>
          </View>
          <NavRow
            icon="edit-3"
            title="Edit club details"
            subtitle="Recruitment status, time needed, selection, links and more"
            onPress={() => router.push({ pathname: '/manage/edit', params: { id: club.id } })}
          />
          <NavRow
            icon="send"
            title="New notice or event"
            subtitle="Publishes immediately; edit or delete anytime"
            onPress={() => router.push({ pathname: '/manage/notice', params: { id: club.id } })}
          />
          <NavRow icon="inbox" title="Posts & edits" subtitle="Edit or delete posts and track club detail changes" onPress={() => router.push('/manage/submissions')} />
          <NavRow icon="eye" title="View club page" onPress={() => router.push({ pathname: '/club/[id]', params: { id: club.id } })} />
        </>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: space.xs + 2 },
  card: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
});
