import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ErrorState } from '@/components/ErrorState';
import { InlineNotice } from '@/components/InlineNotice';
import {
  AdminButton, AdminPage, Badge, Cell, EmptyState, LoadingRows, Panel, Row, SearchBox, Table, Tabs, Toolbar, type Column,
} from '@/features/admin/AdminUI';
import { shortDate } from '@/lib/dates';
import { friendlyError, useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadInbox, setQuestionStatus, setSuggestionStatus } from '@/services/adminService';
import { colors, space } from '@/theme';

type TabKey = 'questions' | 'clubs';

const Q_COLS: Column[] = [
  { label: 'Question', flex: 3 },
  { label: 'Asked', width: 110 },
  { label: 'Last seen', width: 120 },
  { label: '', width: 92, align: 'right' },
];
const S_COLS: Column[] = [
  { label: 'Suggestion', flex: 3 },
  { label: 'Sent', width: 120 },
  { label: '', width: 92, align: 'right' },
];

export default function InboxScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadInbox);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKey>('questions');
  const [query, setQuery] = useState('');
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

  const q = query.trim().toLowerCase();
  const questions = (data?.questions ?? []).filter((x) => !q || x.text_scrubbed.toLowerCase().includes(q));
  const suggestions = (data?.suggestions ?? []).filter((x) => !q || x.text.toLowerCase().includes(q));

  const empty = (what: string, text: string) =>
    q ? <EmptyState icon="search" title="No matches" text={`No ${what} match "${query.trim()}".`} />
      : <EmptyState icon="check-circle" title={`No open ${what}`} text={text} />;

  return (
    <AdminPage
      title="Inbox"
      description="Questions Ask Me could not answer, and clubs students told us are missing."
      refreshing={refreshing}
      onRefresh={refresh}>
      {!!actionError && <InlineNotice tone="error" text={actionError} />}

      <Panel flush>
        <View style={styles.toolbar}>
          <Toolbar>
            <SearchBox value={query} onChange={setQuery} placeholder={tab === 'questions' ? 'Search questions' : 'Search suggestions'} />
            <Tabs
              value={tab}
              onChange={setTab}
              items={[
                { key: 'questions', label: 'Questions', count: data?.questions.length },
                { key: 'clubs', label: 'Missing clubs', count: data?.suggestions.length },
              ]}
            />
          </Toolbar>
        </View>

        {loading ? (
          <LoadingRows />
        ) : error ? (
          <View style={styles.pad}><ErrorState message={error} onRetry={retry} /></View>
        ) : tab === 'questions' ? (
          <Table columns={Q_COLS} empty={empty('questions', 'When Ask Me cannot answer something, it shows up here.')}>
            {questions.map((x) => (
              <Row key={x.id}>
                <Cell {...Q_COLS[0]}><AppText variant="smallMedium">{x.text_scrubbed}</AppText></Cell>
                <Cell {...Q_COLS[1]}>
                  <Badge label={`${x.times_asked} ${x.times_asked === 1 ? 'time' : 'times'}`} tone={x.times_asked >= 3 ? 'warning' : 'neutral'} />
                </Cell>
                <Cell {...Q_COLS[2]}><AppText variant="small" color={colors.textMuted}>{shortDate(x.last_seen)}</AppText></Cell>
                <Cell {...Q_COLS[3]}>
                  <View style={styles.actions}>
                    <AdminButton
                      iconOnly
                      icon="eye-off"
                      label="Ignore question"
                      loading={busyId === x.id}
                      onPress={() => run(x.id, () => setQuestionStatus(x.id, 'ignored'))}
                    />
                    <AdminButton
                      iconOnly
                      icon="edit-3"
                      label="Write answer"
                      onPress={() => router.push(`/admin/faq/new?question=${encodeURIComponent(x.text_scrubbed)}&from=${x.id}` as Href)}
                    />
                  </View>
                </Cell>
              </Row>
            ))}
          </Table>
        ) : (
          <Table columns={S_COLS} empty={empty('suggestions', 'Clubs students say are missing from the app show up here.')}>
            {suggestions.map((x) => (
              <Row key={x.id}>
                <Cell {...S_COLS[0]}><AppText variant="smallMedium">{x.text}</AppText></Cell>
                <Cell {...S_COLS[1]}><AppText variant="small" color={colors.textMuted}>{shortDate(x.created_at)}</AppText></Cell>
                <Cell {...S_COLS[2]}>
                  <View style={styles.actions}>
                    <AdminButton
                      iconOnly
                      icon="eye-off"
                      label="Ignore suggestion"
                      disabled={busyId === x.id}
                      onPress={() => run(x.id, () => setSuggestionStatus(x.id, 'ignored'))}
                    />
                    <AdminButton
                      iconOnly
                      icon="check"
                      label="Mark done"
                      loading={busyId === x.id}
                      onPress={() => run(x.id, () => setSuggestionStatus(x.id, 'answered'))}
                    />
                  </View>
                </Cell>
              </Row>
            ))}
          </Table>
        )}
      </Panel>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  toolbar: { paddingHorizontal: space.lg - 4, paddingVertical: space.md - 4, borderBottomWidth: 1, borderBottomColor: colors.border },
  pad: { padding: space.lg - 4 },
  actions: { flexDirection: 'row', gap: space.xs + 2 },
});
