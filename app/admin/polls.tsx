import { type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { InlineNotice } from '@/components/InlineNotice';
import { Skeleton } from '@/components/Skeleton';
import { closesLabel, percent, REPORT_REASONS } from '@/features/polls/pollRules';
import { shortDate } from '@/lib/dates';
import { friendlyError, useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadAdminPolls, moderatePoll } from '@/services/pollService';
import type { AdminPoll, PollAction } from '@/types/database';
import { colors, radius, space } from '@/theme';

const PAUSE_DAYS = 7;
const reasonLabel = (r: string) => REPORT_REASONS.find((x) => x.value === r)?.label ?? r;

type Pending = { poll: AdminPoll; action: 'delete' | 'pause_author' };

export default function AdminPollsScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadAdminPolls);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Pending | null>(null);
  useReloadOnFocus(reload);

  const run = async (poll: AdminPoll, action: PollAction) => {
    setBusyId(poll.id);
    setActionError(null);
    try {
      await moderatePoll(poll.id, action, action === 'pause_author' ? PAUSE_DAYS : undefined);
      await reload();
    } catch (e) {
      setActionError(friendlyError(e));
    } finally {
      setBusyId(null);
      setConfirm(null);
    }
  };

  const reported = data?.filter((p) => p.open_reports > 0) ?? [];
  const rest = data?.filter((p) => p.open_reports === 0) ?? [];

  const card = (p: AdminPoll) => (
    <View key={p.id} style={styles.card}>
      <AppText variant="caption" color={colors.textMuted}>
        {p.author_name ?? 'Anonymous student'}, {shortDate(p.created_at)}. {closesLabel(p.closes_at)}.
        {p.is_hidden ? ' Hidden from students.' : ''}
        {p.author_paused_until ? ` Creator paused until ${shortDate(p.author_paused_until)}.` : ''}
      </AppText>
      <AppText variant="heading">{p.question}</AppText>
      {!!p.description && <AppText color={colors.textMuted}>{p.description}</AppText>}
      {p.options.map((o) => (
        <AppText key={o.id} variant="small">
          {o.label}: {o.votes} ({percent(o.votes, p.total_votes)}%)
        </AppText>
      ))}
      <AppText variant="small" color={colors.textMuted}>{p.total_votes} votes in total</AppText>
      {p.open_reports > 0 && (
        <InlineNotice
          tone="warning"
          text={`Reported by ${p.open_reports} ${p.open_reports === 1 ? 'student' : 'students'}: ${(p.reasons ?? []).map(reasonLabel).join(', ')}`}
        />
      )}
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button
            variant="secondary"
            label={p.is_hidden ? 'Show again' : 'Hide'}
            disabled={busyId === p.id}
            onPress={() => run(p, p.is_hidden ? 'show' : 'hide')}
          />
        </View>
        {p.open_reports > 0 && !p.is_hidden && (
          <View style={styles.action}>
            <Button variant="secondary" label="Reports are fine" disabled={busyId === p.id} onPress={() => run(p, 'dismiss')} />
          </View>
        )}
        <View style={styles.action}>
          <Button variant="secondary" label={`Pause creator ${PAUSE_DAYS} days`} disabled={busyId === p.id} onPress={() => setConfirm({ poll: p, action: 'pause_author' })} />
        </View>
        <View style={styles.action}>
          <Button variant="danger" label="Delete" disabled={busyId === p.id} onPress={() => setConfirm({ poll: p, action: 'delete' })} />
        </View>
      </View>
    </View>
  );

  return (
    <FormScreen
      title="Polls"
      subtitle="Reported polls come first. A poll reported by 3 students is hidden until you review it."
      back={{ label: 'Admin', fallback: '/admin' as Href }}
      refreshing={refreshing}
      onRefresh={refresh}>
      {!!actionError && <InlineNotice tone="error" text={actionError} />}
      {loading ? (
        [0, 1].map((i) => <Skeleton key={i} height={160} round={radius.lg} />)
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : (
        <>
          <AppText variant="heading">Reported</AppText>
          {!reported.length && <AppText color={colors.textMuted}>No reports right now.</AppText>}
          {reported.map(card)}
          <AppText variant="heading" style={styles.section}>All polls</AppText>
          {!rest.length && <AppText color={colors.textMuted}>No other polls yet.</AppText>}
          {rest.map(card)}
        </>
      )}
      <ConfirmDialog
        visible={!!confirm}
        title={confirm?.action === 'delete' ? 'Delete this poll?' : `Pause this creator for ${PAUSE_DAYS} days?`}
        message={
          confirm?.action === 'delete'
            ? 'The poll and all its votes are removed for good.'
            : 'They will not be able to create polls until then. Their name is not shown to you.'
        }
        confirmLabel={confirm?.action === 'delete' ? 'Delete poll' : 'Pause creator'}
        destructive
        busy={!!busyId}
        onCancel={() => setConfirm(null)}
        onConfirm={() => confirm && run(confirm.poll, confirm.action)}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: space.md },
  card: { gap: space.sm, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs },
  action: { flexGrow: 1, minWidth: 150 },
});
