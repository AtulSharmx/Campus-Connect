import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { InlineNotice } from '@/components/InlineNotice';
import { Button } from '@/components/Button';
import { AppText } from '@/components/AppText';
import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { Skeleton } from '@/components/Skeleton';
import { shortDate } from '@/lib/dates';
import { friendlyError, useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { deleteClubNotice, loadMySubmissions } from '@/services/portalService';
import type { ReviewStatus } from '@/types/database';
import { colors, radius, space } from '@/theme';

const STATUS: Record<ReviewStatus, { label: string; bg: string; fg: string }> = {
  pending: { label: 'Waiting for approval', bg: colors.warningTint, fg: colors.warningText },
  approved: { label: 'Approved', bg: colors.successTint, fg: colors.successText },
  rejected: { label: 'Not approved', bg: colors.dangerTint, fg: colors.danger },
};

export default function SubmissionsScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadMySubmissions);

  useReloadOnFocus(reload);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [selected, setSelected] = useState<{ id: string; title: string } | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const remove = async () => {
    if (!selected || deleting) return;
    setDeleting(selected.id);
    setDeleteError(null);
    try { await deleteClubNotice(selected.id); setSelected(null); await refresh(); }
    catch (err) { setDeleteError(friendlyError(err)); setSelected(null); }
    finally { setDeleting(null); }
  };

  return (
    <FormScreen title="Posts & edits" subtitle="Edit or delete your published posts. Club detail changes still go through review." back={{ label: 'My club', fallback: '/me' }} refreshing={refreshing} onRefresh={refresh}>
      <ConfirmDialog visible={!!selected} title="Delete this post?" message={`"${selected?.title ?? ''}" will be removed from student feeds and event history. This cannot be undone.`} confirmLabel="Delete post" cancelLabel="Keep post" destructive busy={!!deleting} onConfirm={remove} onCancel={() => { if (!deleting) setSelected(null); }} />
      {!!deleteError && <InlineNotice tone="error" text={deleteError} />}
      {loading ? (
        [0, 1, 2].map((i) => <Skeleton key={i} height={76} round={radius.lg} />)
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !data?.length ? (
        <AppText color={colors.textMuted}>Nothing sent yet. Notices and club detail changes you send show up here.</AppText>
      ) : (
        data.map((s) => {
          const st = s.kind === 'notice' && s.status === 'approved'
            ? { ...STATUS.approved, label: 'Published' }
            : s.kind === 'notice' && s.status === 'rejected' ? { ...STATUS.rejected, label: 'Removed by team' } : STATUS[s.status];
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
              {s.kind === 'notice' && <>
                <Button label="Edit post" variant="secondary" disabled={!!deleting} onPress={() => router.push({ pathname: '/manage/notice', params: { noticeId: s.id } })} />
                <Button label="Delete post" variant="ghost" loading={deleting === s.id} disabled={!!deleting} onPress={() => setSelected({ id: s.id, title: s.title })} />
              </>}
              {s.status === 'rejected'  && !!s.reject_reason && (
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
