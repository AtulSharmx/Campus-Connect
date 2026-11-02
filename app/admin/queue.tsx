import type { Href } from 'expo-router';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { InlineNotice } from '@/components/InlineNotice';
import { Skeleton } from '@/components/Skeleton';
import { statusLabel } from '@/components/StatusDot';
import { relativeDay, shortDate } from '@/lib/dates';
import { friendlyError, useLoader } from '@/lib/useLoader';
import { loadQueue, reviewClubEdit, reviewNotice, type QueueEdit, type QueueNotice } from '@/services/adminService';
import type { RecruitmentStatus } from '@/types/database';
import { colors, radius, space } from '@/theme';

const FIELD_LABELS: Record<string, string> = {
  recruitment_status: 'Recruitment status',
  what_you_do: 'What members do',
  time_commitment: 'Time needed',
  eligibility: 'Who can join',
  selection_process: 'How selection works',
  recruitment_note: 'When they recruit',
  recruitment_last_date: 'Last date to apply',
  instagram_url: 'Instagram link',
  register_url: 'Registration link',
  place_id: 'Place',
};

function show(field: string, v: unknown): string {
  if (v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length)) return 'Not set';
  if (field === 'recruitment_status') return statusLabel[v as RecruitmentStatus] ?? String(v);
  if (field === 'place_id') return 'Changed';
  if (Array.isArray(v)) return v.join('; ');
  return String(v);
}

type Target = { kind: 'notice' | 'edit'; id: string; title: string };

export default function QueueScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadQueue);
  const [rejecting, setRejecting] = useState<Target | null>(null);
  const [reason, setReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const act = async (t: Target, approve: boolean, why?: string) => {
    setBusyId(t.id);
    setActionError(null);
    try {
      if (t.kind === 'notice') await reviewNotice(t.id, approve, why);
      else await reviewClubEdit(t.id, approve, why);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setRejecting(null);
      setReason('');
      await reload();
    } catch (e) {
      setActionError(friendlyError(e));
    } finally {
      setBusyId(null);
    }
  };

  const empty = data && !data.notices.length && !data.edits.length;

  return (
    <FormScreen title="Waiting for approval" back={{ label: 'Admin', fallback: '/admin' as Href }} refreshing={refreshing} onRefresh={refresh}>
      {!!actionError && <InlineNotice tone="error" text={actionError} />}
      {loading ? (
        [0, 1].map((i) => <Skeleton key={i} height={160} round={radius.lg} />)
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : empty ? (
        <AppText color={colors.textMuted}>All caught up. Nothing is waiting for approval.</AppText>
      ) : (
        <>
          {data!.notices.map((n) => (
            <NoticeItem key={n.id} n={n} busy={busyId === n.id}
              onApprove={() => act({ kind: 'notice', id: n.id, title: n.title }, true)}
              onReject={() => setRejecting({ kind: 'notice', id: n.id, title: n.title })} />
          ))}
          {data!.edits.map((e) => (
            <EditItem key={e.id} e={e} busy={busyId === e.id}
              onApprove={() => act({ kind: 'edit', id: e.id, title: e.clubName }, true)}
              onReject={() => setRejecting({ kind: 'edit', id: e.id, title: e.clubName })} />
          ))}
        </>
      )}

      <ConfirmDialog
        visible={!!rejecting}
        title="Reject this?"
        message={`"${rejecting?.title ?? ''}" will not be published. The club head will see your reason.`}
        confirmLabel="Reject"
        destructive
        busy={!!rejecting && busyId === rejecting.id}
        input={{ placeholder: 'Short reason (optional)', value: reason, onChange: setReason }}
        onCancel={() => { setRejecting(null); setReason(''); }}
        onConfirm={() => rejecting && act(rejecting, false, reason)}
      />
    </FormScreen>
  );
}

function Actions({ busy, onApprove, onReject }: { busy: boolean; onApprove: () => void; onReject: () => void }) {
  return (
    <View style={styles.actions}>
      <View style={styles.flex}><Button variant="secondary" label="Reject" onPress={onReject} disabled={busy} /></View>
      <View style={styles.flex}><Button label="Approve" onPress={onApprove} loading={busy} /></View>
    </View>
  );
}

function NoticeItem({ n, busy, onApprove, onReject }: { n: QueueNotice; busy: boolean; onApprove: () => void; onReject: () => void }) {
  return (
    <View style={styles.card}>
      <AppText variant="caption" color={colors.textMuted}>Notice from {n.source}, sent {shortDate(n.created_at)}</AppText>
      <AppText variant="heading">{n.title}</AppText>
      <AppText>{n.body}</AppText>
      {n.event_date && <AppText variant="smallMedium" color={colors.blueText}>Event: {relativeDay(n.event_date)}</AppText>}
      {n.image_url && <Image source={n.image_url} style={styles.image} contentFit="cover" />}
      <Actions busy={busy} onApprove={onApprove} onReject={onReject} />
    </View>
  );
}

function EditItem({ e, busy, onApprove, onReject }: { e: QueueEdit; busy: boolean; onApprove: () => void; onReject: () => void }) {
  return (
    <View style={styles.card}>
      <AppText variant="caption" color={colors.textMuted}>Club details change, sent {shortDate(e.created_at)}</AppText>
      <AppText variant="heading">{e.clubName}</AppText>
      {Object.entries(e.changes).map(([field, next]) => (
        <View key={field} style={styles.change}>
          <AppText variant="smallMedium">{FIELD_LABELS[field] ?? field}</AppText>
          <AppText variant="small" color={colors.textMuted} style={styles.strike}>
            {show(field, e.current ? (e.current as Record<string, unknown>)[field] : null)}
          </AppText>
          <AppText variant="small" color={colors.successText}>{show(field, next)}</AppText>
        </View>
      ))}
      <AppText variant="caption" color={colors.textMuted}>Approving also marks the club as confirmed by its president, dated today.</AppText>
      <Actions busy={busy} onApprove={onApprove} onReject={onReject} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: space.sm, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  image: { width: '100%', aspectRatio: 16 / 10, borderRadius: radius.md },
  actions: { flexDirection: 'row', gap: space.sm, marginTop: space.xs },
  change: { gap: 1, paddingTop: space.sm, borderTopWidth: 1, borderTopColor: colors.border },
  strike: { textDecorationLine: 'line-through' },
});
