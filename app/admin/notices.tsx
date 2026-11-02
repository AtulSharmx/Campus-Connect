import Feather from '@expo/vector-icons/Feather';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { InlineNotice } from '@/components/InlineNotice';
import { Skeleton } from '@/components/Skeleton';
import { shortDate } from '@/lib/dates';
import { friendlyError, useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { deleteNotice, loadAllNotices, setPinned, type QueueNotice } from '@/services/adminService';
import type { ReviewStatus } from '@/types/database';
import { colors, layout, radius, space } from '@/theme';

const STATUS: Record<ReviewStatus, string> = { pending: 'Waiting', approved: 'Live', rejected: 'Rejected' };

export default function AdminNoticesScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadAllNotices);
  const [deleting, setDeleting] = useState<QueueNotice | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  useReloadOnFocus(reload);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      await reload();
    } catch (e) {
      setActionError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormScreen
      title="Notices"
      back={{ label: 'Admin', fallback: '/admin' as Href }}
      refreshing={refreshing}
      onRefresh={refresh}
      footer={<Button label="New university notice" onPress={() => router.push('/admin/notice-new' as Href)} />}>
      {!!actionError && <InlineNotice tone="error" text={actionError} />}
      {loading ? (
        [0, 1, 2].map((i) => <Skeleton key={i} height={70} round={radius.lg} />)
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !data?.length ? (
        <AppText color={colors.textMuted}>No notices yet.</AppText>
      ) : (
        data.map((n) => (
          <View key={n.id} style={styles.row}>
            <View style={styles.flex}>
              <AppText variant="caption" color={colors.textMuted}>
                {n.source}, {shortDate(n.created_at)}, {STATUS[n.status]}
              </AppText>
              <AppText variant="bodyMedium" numberOfLines={2}>{n.title}</AppText>
            </View>
            {n.status === 'approved' && (
              <Pressable
                onPress={() => run(() => setPinned(n.id, !n.is_pinned))}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel={n.is_pinned ? `Unpin ${n.title}` : `Pin ${n.title}`}
                style={[styles.icon, n.is_pinned && styles.iconOn]}>
                <Feather name="bookmark" size={18} color={n.is_pinned ? colors.onPrimary : colors.navy} />
              </Pressable>
            )}
            <Pressable onPress={() => setDeleting(n)} accessibilityRole="button" accessibilityLabel={`Delete ${n.title}`} style={styles.icon}>
              <Feather name="trash-2" size={18} color={colors.danger} />
            </Pressable>
          </View>
        ))
      )}
      <ConfirmDialog
        visible={!!deleting}
        title="Delete this notice?"
        message={`"${deleting?.title ?? ''}" will be removed for everyone. This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        busy={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && run(async () => { await deleteNotice(deleting.id); setDeleting(null); })}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md - 4, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  icon: { width: layout.minTouch, height: layout.minTouch, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  iconOn: { backgroundColor: colors.navy },
});
