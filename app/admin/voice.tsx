import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ErrorState } from '@/components/ErrorState';
import { InlineNotice } from '@/components/InlineNotice';
import { AdminButton, AdminPage, Badge, EmptyState, LoadingRows, Panel, Tabs, Toolbar } from '@/features/admin/AdminUI';
import { shortDate } from '@/lib/dates';
import { friendlyError, useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { FEEDBACK_CATEGORIES, FEEDBACK_STATUS, loadAdminFeedback, updateFeedback } from '@/services/communityService';
import type { Feedback, FeedbackStatus } from '@/types/database';
import { colors, radius, space, type as typeScale } from '@/theme';

type Filter = 'open' | 'done' | 'hidden' | 'all';
const TESTS: Record<Filter, (f: Feedback) => boolean> = {
  open: (f) => f.status === 'received' || f.status === 'seen' || f.status === 'forwarded',
  done: (f) => f.status === 'done',
  hidden: (f) => f.status === 'hidden',
  all: () => true,
};
const NEXT: { status: FeedbackStatus; label: string; variant: 'secondary' | 'primary' | 'danger' }[] = [
  { status: 'seen', label: 'Mark seen', variant: 'secondary' },
  { status: 'forwarded', label: 'Passed to university', variant: 'secondary' },
  { status: 'done', label: 'Done', variant: 'primary' },
  { status: 'hidden', label: 'Hide (spam or abuse)', variant: 'danger' },
];

// Messages only: the sender is never sent to this page.
export default function AdminVoiceScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadAdminFeedback);
  const [filter, setFilter] = useState<Filter>('open');
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  useReloadOnFocus(reload);

  const set = async (f: Feedback, status: FeedbackStatus) => {
    setBusyId(f.id);
    setActionError(null);
    try {
      await updateFeedback(f.id, status, replies[f.id] ?? f.team_reply ?? '');
      await reload();
    } catch (e) {
      setActionError(friendlyError(e));
    } finally {
      setBusyId(null);
    }
  };
  const rows = (data ?? []).filter(TESTS[filter]);
  const count = (k: Filter) => data?.filter(TESTS[k]).length;

  return (
    <AdminPage
      title="Campus Voice"
      description="Private feedback from students. You see the message, never who sent it. Students see the status and your reply."
      refreshing={refreshing}
      onRefresh={refresh}>
      {!!actionError && <InlineNotice tone="error" text={actionError} />}
      <Toolbar>
        <Tabs<Filter>
          value={filter}
          onChange={setFilter}
          items={[
            { key: 'open', label: 'Open', count: count('open') },
            { key: 'done', label: 'Done', count: count('done') },
            { key: 'hidden', label: 'Hidden', count: count('hidden') },
            { key: 'all', label: 'All', count: count('all') },
          ]}
        />
      </Toolbar>
      {loading ? (
        <Panel><LoadingRows /></Panel>
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !rows.length ? (
        <Panel><EmptyState icon="message-square" title="Nothing here" text="New feedback from students shows up here." /></Panel>
      ) : (
        rows.map((f) => {
          const s = FEEDBACK_STATUS[f.status];
          return (
            <Panel
              key={f.id}
              title={FEEDBACK_CATEGORIES.find((c) => c.value === f.category)?.label}
              description={`Sent ${shortDate(f.created_at)}`}
              actions={<Badge label={s.label} tone={s.tone} dot />}>
              <AppText>{f.body}</AppText>
              <TextInput
                value={replies[f.id] ?? f.team_reply ?? ''}
                onChangeText={(v) => setReplies((r) => ({ ...r, [f.id]: v }))}
                placeholder="Reply to the student (optional, they see it with the status)"
                placeholderTextColor={colors.textFaint}
                accessibilityLabel="Reply to the student"
                multiline
                maxLength={500}
                style={styles.reply}
              />
              <View style={styles.actions}>
                <AdminButton label="Save reply" icon="save" disabled={busyId === f.id || (replies[f.id] ?? f.team_reply ?? '') === (f.team_reply ?? '')} onPress={() => set(f, f.status)} />
                {NEXT.filter((n) => n.status !== f.status).map((n) => (
                  <AdminButton key={n.status} label={n.label} variant={n.variant} disabled={busyId === f.id} onPress={() => set(f, n.status)} />
                ))}
              </View>
            </Panel>
          );
        })
      )}
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  reply: { ...typeScale.small, color: colors.text, minHeight: 60, padding: space.sm + 2, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.borderStrong, textAlignVertical: 'top' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
