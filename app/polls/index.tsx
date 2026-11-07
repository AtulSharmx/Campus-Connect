import Feather from '@expo/vector-icons/Feather';
import { router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { BackBar } from '@/components/BackBar';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ErrorState } from '@/components/ErrorState';
import { InlineNotice } from '@/components/InlineNotice';
import { PressableScale } from '@/components/PressableScale';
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
  all: 'No polls yet. Be the first to ask the campus something.',
  active: 'No polls are open right now.',
  closed: 'No closed polls yet.',
  mine: "You haven't created a poll yet.",
};

export default function PollsScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadPolls);
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<Filter>('all');
  const [reporting, setReporting] = useState<Poll | null>(null);
  const [deleting, setDeleting] = useState<Poll | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null);
  useReloadOnFocus(reload); // picks up a poll just created, and other students' votes

  const shown = useMemo(() => (data ?? []).filter(FILTERS.find((f) => f.key === filter)!.test), [data, filter]);
  const hasPolls = !!data && data.length > 0;
  // First run: one clear button at the bottom. Once a poll exists, only the small corner button.
  const firstPoll = !loading && !error && !!data && data.length === 0;
  const showAction = !loading && !error && !!data;
  const create = () => router.push('/polls/new' as Href);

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
      <AppText variant="largeTitle" accessibilityRole="header" style={styles.center}>Polls</AppText>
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
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="bar-chart-2" size={28} color={colors.navy} />
              <AppText variant="heading">{filter === 'mine' ? 'Your questions live here' : filter === 'closed' ? 'No closed polls yet' : 'Start a campus conversation'}</AppText>
              <AppText color={colors.textMuted} style={styles.emptyText}>{EMPTY[filter]}</AppText>
            </View>
          }
          contentContainerStyle={[styles.list, showAction && styles.listWithAction]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.navy} colors={[colors.navy]} />}
        />
      )}

      {firstPoll && (
        <View style={[styles.firstCta, { paddingBottom: insets.bottom + space.md }]}>
          <PressableScale onPress={create} accessibilityRole="button" accessibilityLabel="Create a poll" style={styles.firstCtaButton}>
            <View style={styles.firstCtaIcon}>
              <Feather name="plus" size={20} color={colors.navy} />
            </View>
            <View style={styles.flex}>
              <AppText variant="bodyMedium" color={colors.navy}>Create a poll</AppText>
              <AppText variant="small" color={colors.textMuted}>Ask the campus something.</AppText>
            </View>
            <Feather name="arrow-right" size={18} color={colors.navy} />
          </PressableScale>
        </View>
      )}
      {hasPolls && showAction && (
        <PressableScale
          onPress={create}
          accessibilityRole="button"
          accessibilityLabel="Create a poll"
          containerStyle={[styles.fabWrap, { bottom: insets.bottom + space.lg }]}
          style={styles.fab}>
          <Feather name="plus" size={24} color={colors.onPrimary} />
        </PressableScale>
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
  listWithAction: { paddingBottom: 150 },
  header: { gap: space.md - 4, paddingBottom: space.xs },
  center: { textAlign: 'center' },
  bleed: { marginHorizontal: -layout.screenPadding },
  chips: { gap: space.sm, paddingHorizontal: layout.screenPadding },
  chip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: space.md, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  empty: { paddingVertical: space.xl, alignItems: 'center', gap: space.md - 4 },
  emptyText: { textAlign: 'center', maxWidth: 320 },
  firstCta: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: layout.screenPadding,
    paddingTop: space.md,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  firstCtaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    minHeight: 64,
    paddingHorizontal: space.md - 2,
    paddingVertical: space.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    shadowColor: colors.text,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  firstCtaIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint },
  fabWrap: { position: 'absolute', right: layout.screenPadding },
  fab: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 28,
    backgroundColor: colors.navy,
    shadowColor: colors.navy,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  scrim: { flex: 1, backgroundColor: colors.scrim },
  sheet: { gap: space.sm, padding: layout.screenPadding, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, backgroundColor: colors.surface },
  reason: { flexDirection: 'row', alignItems: 'center', minHeight: layout.minTouch, borderBottomWidth: 1, borderBottomColor: colors.border },
});
