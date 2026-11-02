import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { Skeleton } from '@/components/Skeleton';
import { shortDate } from '@/lib/dates';
import { useLoader } from '@/lib/useLoader';
import { loadMySubmissions } from '@/services/portalService';
import type { ReviewStatus } from '@/types/database';
import { colors, radius, space } from '@/theme';

const STATUS: Record<ReviewStatus, { label: string; bg: string; fg: string }> = {
  pending: { label: 'Waiting for approval', bg: colors.warningTint, fg: colors.warningText },
  approved: { label: 'Approved', bg: colors.successTint, fg: colors.successText },
  rejected: { label: 'Not approved', bg: colors.dangerTint, fg: colors.danger },
};

export default function SubmissionsScreen() {
  const { data, error, loading, refreshing, refresh, retry } = useLoader(loadMySubmissions);

  return (
    <FormScreen title="My submissions" back={{ label: 'My club', fallback: '/me' }} refreshing={refreshing} onRefresh={refresh}>
      {loading ? (
        [0, 1, 2].map((i) => <Skeleton key={i} height={76} round={radius.lg} />)
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !data?.length ? (
        <AppText color={colors.textMuted}>Nothing sent yet. Notices and club detail changes you send show up here.</AppText>
      ) : (
        data.map((s) => {
          const st = STATUS[s.status];
          return (
            <View key={`${s.kind}-${s.id}`} style={styles.card}>
              <View style={styles.top}>
                <Feather name={s.kind === 'notice' ? 'file-text' : 'edit-3'} size={15} color={colors.textMuted} />
                <AppText variant="caption" color={colors.textMuted} style={styles.flex}>
                  {s.kind === 'notice' ? 'Notice' : 'Club details'}, sent {shortDate(s.created_at)}
                </AppText>
              </View>
              <AppText variant="bodyMedium">{s.title}</AppText>
              <View style={[styles.pill, { backgroundColor: st.bg }]}>
                <AppText variant="caption" color={st.fg}>{st.label}</AppText>
              </View>
              {s.status === 'rejected' && !!s.reject_reason && (
                <AppText variant="small" color={colors.textMuted}>Reason: {s.reject_reason}</AppText>
              )}
            </View>
          );
        })
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: space.xs + 2, padding: space.md - 2, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  top: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pill: { alignSelf: 'flex-start', paddingHorizontal: space.sm + 2, paddingVertical: 3, borderRadius: radius.pill },
});
