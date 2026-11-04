import Feather from '@expo/vector-icons/Feather';
import { router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { BackBar } from '@/components/BackBar';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ErrorState } from '@/components/ErrorState';
import { InlineNotice } from '@/components/InlineNotice';
import { PollCard, PollCardSkeleton } from '@/features/polls/PollCard';
import { REPORT_REASONS, type ReportReason } from '@/features/polls/pollRules';
import { friendlyError, useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { deleteMyPoll, loadPolls, reportPoll, votePoll } from '@/services/pollService';
import type { Poll } from '@/types/database';
import { colors, layout, radius, space } from '@/theme';

type Filter = 'all' | 'active' | 'closed' | 'mine';
const FILTERS: { key: Filter; label: string; test: (p: Poll) => boolean }[] = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'active', label: 'Active', test: (p) => !p.is_closed },
  { key: 'closed', label: 'Closed', test: (p) => p.is_closed },
  { key: 'mine', label: 'My polls', test: (p) => p.is_mine },
];
const EMPTY: Record<Filter, string> = {
  all: 'No polls yet. Ask the campus something: tap Create poll.',
  active: 'No polls are open right now.',
  closed: 'No closed polls yet.',
  mine: "You haven't created a poll yet.",
};

export default function PollsScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadPolls);
  const [filter, setFilter] = useState<Filter>('all');
  const [reporting, setReporting] = useState<Poll | null>(null);
  const [deleting, setDeleting] = useState<Poll | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null);
  const [createWidth, setCreateWidth] = useState(0); // left spacer matches it, so the title sits centred
  useReloadOnFocus(reload); // picks up a poll just created, and other students' votes

  const shown = useMemo(() => (data ?? []).filter(FILTERS.find((f) => f.key === filter)!.test), [data, filter]);

  const vote = async (poll: Poll, optionId: string) => {
    await votePoll(poll.id, optionId);
    await reload();
  };

  const act = async (fn: () => Promise<void>, done: string) => {
    setBusy(true);
    try {
      await fn();
      setNotice({ tone: 'info', text: done });
      await reload();
    } catch (e) {
      setNotice({ tone: 'error', text: friendlyError(e) });
    } finally {
      setBusy(false);
      setReporting(null);
      setDeleting(null);
    }
  };

  const header = (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <View style={{ width: createWidth }} />
        <AppText variant="largeTitle" accessibilityRole="header" style={[styles.flex, styles.center]}>Polls</AppText>
        <View onLayout={(e) => setCreateWidth(e.nativeEvent.layout.width)}>
          <Button label="Create poll" onPress={() => router.push('/polls/new' as Href)} />
        </View>
      </View>
      <AppText color={colors.textMuted} style={styles.center}>Vote on what students are deciding. Nobody sees how you voted.</AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips} accessibilityRole="tablist">
        {FILTERS.map((f) => {
          const on = f.key === filter;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              hitSlop={{ top: 4, bottom: 4 }}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={[styles.chip, on && styles.chipOn]}>
              <AppText variant="smallMedium" color={on ? colors.onPrimary : colors.text}>{f.label}</AppText>
            </Pressable>
          );
        })}
      </ScrollView>
      {notice && <InlineNotice tone={notice.tone} text={notice.text} />}
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      <BackBar label="Home" fallback="/" />
      {loading ? (
        <View style={styles.list}>{header}{[0, 1].map((i) => <PollCardSkeleton key={i} />)}</View>
      ) : error && !data ? (
        <View style={styles.list}>{header}<ErrorState message={error} onRetry={retry} /></View>
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(p) => p.id}
          renderItem={({ item }) => (
            <PollCard
              poll={item}
              onVote={(optionId) => vote(item, optionId)}
              onReport={() => setReporting(item)}
              onDelete={() => setDeleting(item)}
            />
          )}
          ListHeaderComponent={header}
          ListEmptyComponent={<AppText color={colors.textMuted} style={styles.empty}>{EMPTY[filter]}</AppText>}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.navy} colors={[colors.navy]} />}
        />
      )}

      <ReportSheet
        visible={!!reporting}
        busy={busy}
        onClose={() => setReporting(null)}
        onPick={(reason) =>
          reporting && act(() => reportPoll(reporting.id, reason), 'Thanks. The Campus Connect team will look at this poll.')
        }
      />
      <ConfirmDialog
        visible={!!deleting}
        title="Delete this poll?"
        message="The poll and all its votes will be removed. This cannot be undone."
        confirmLabel="Delete poll"
        destructive
        busy={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && act(() => deleteMyPoll(deleting.id), 'Your poll was deleted.')}
      />
    </SafeAreaView>
  );
}

function ReportSheet({ visible, busy, onClose, onPick }: { visible: boolean; busy: boolean; onClose: () => void; onPick: (r: ReportReason) => void }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Cancel" />
      <SafeAreaView edges={['bottom']} style={styles.sheet}>
        <AppText variant="title" accessibilityRole="header">Report this poll</AppText>
        <AppText color={colors.textMuted}>Why should the team look at it? Your report is private.</AppText>
        {REPORT_REASONS.map((r) => (
          <Pressable key={r.value} onPress={() => onPick(r.value)} disabled={busy} accessibilityRole="button" style={styles.reason}>
            <AppText style={styles.flex}>{r.label}</AppText>
            <Feather name="chevron-right" size={18} color={colors.textFaint} />
          </Pressable>
        ))}
        <Button variant="secondary" label="Cancel" onPress={onClose} disabled={busy} />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  list: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: layout.screenPadding, paddingBottom: space.xl, gap: space.sm + 4 },
  header: { gap: space.md - 4, paddingBottom: space.xs },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  center: { textAlign: 'center' },
  bleed: { marginHorizontal: -layout.screenPadding },
  chips: { gap: space.sm, paddingHorizontal: layout.screenPadding },
  chip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: space.md, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  empty: { paddingVertical: space.xl, textAlign: 'center' },
  scrim: { flex: 1, backgroundColor: colors.scrim },
  sheet: { gap: space.sm, padding: layout.screenPadding, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, backgroundColor: colors.surface },
  reason: { flexDirection: 'row', alignItems: 'center', minHeight: layout.minTouch, borderBottomWidth: 1, borderBottomColor: colors.border },
});
