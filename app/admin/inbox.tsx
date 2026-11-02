import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { InlineNotice } from '@/components/InlineNotice';
import { Skeleton } from '@/components/Skeleton';
import { shortDate } from '@/lib/dates';
import { friendlyError, useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadInbox, setQuestionStatus, setSuggestionStatus } from '@/services/adminService';
import { colors, radius, space } from '@/theme';

export default function InboxScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadInbox);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  useReloadOnFocus(reload);

  const run = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    setActionError(null);
    try {
      await fn();
      await reload();
    } catch (e) {
      setActionError(friendlyError(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <FormScreen title="Inbox" back={{ label: 'Admin', fallback: '/admin' as Href }} refreshing={refreshing} onRefresh={refresh}>
      {!!actionError && <InlineNotice tone="error" text={actionError} />}
      {loading ? (
        [0, 1].map((i) => <Skeleton key={i} height={110} round={radius.lg} />)
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : (
        <>
          <AppText variant="heading">Questions Ask Me could not answer</AppText>
          {!data?.questions.length && <AppText color={colors.textMuted}>None right now.</AppText>}
          {data?.questions.map((q) => (
            <View key={q.id} style={styles.card}>
              <AppText variant="bodyMedium">{q.text_scrubbed}</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                Asked {q.times_asked} {q.times_asked === 1 ? 'time' : 'times'}, last on {shortDate(q.last_seen)}
              </AppText>
              <View style={styles.actions}>
                <View style={styles.flex}>
                  <Button variant="secondary" label="Ignore" disabled={busyId === q.id} onPress={() => run(q.id, () => setQuestionStatus(q.id, 'ignored'))} />
                </View>
                <View style={styles.flex}>
                  <Button
                    label="Write answer"
                    onPress={() => router.push(`/admin/faq/new?question=${encodeURIComponent(q.text_scrubbed)}&from=${q.id}` as Href)}
                  />
                </View>
              </View>
            </View>
          ))}

          <AppText variant="heading" style={styles.section}>Missing clubs students told us about</AppText>
          {!data?.suggestions.length && <AppText color={colors.textMuted}>None right now.</AppText>}
          {data?.suggestions.map((s) => (
            <View key={s.id} style={styles.card}>
              <AppText>{s.text}</AppText>
              <AppText variant="caption" color={colors.textMuted}>Sent {shortDate(s.created_at)}</AppText>
              <View style={styles.actions}>
                <View style={styles.flex}>
                  <Button variant="secondary" label="Ignore" disabled={busyId === s.id} onPress={() => run(s.id, () => setSuggestionStatus(s.id, 'ignored'))} />
                </View>
                <View style={styles.flex}>
                  <Button label="Mark done" loading={busyId === s.id} onPress={() => run(s.id, () => setSuggestionStatus(s.id, 'answered'))} />
                </View>
              </View>
            </View>
          ))}
        </>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  section: { marginTop: space.md },
  card: { gap: space.sm, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  actions: { flexDirection: 'row', gap: space.sm },
});
