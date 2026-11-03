import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { InlineNotice } from '@/components/InlineNotice';
import { Skeleton } from '@/components/Skeleton';
import { shortDate } from '@/lib/dates';
import { pollError } from '@/services/pollService';
import type { Poll } from '@/types/database';
import { colors, layout, radius, space } from '@/theme';
import { closesLabel, percent } from './pollRules';

type Props = { poll: Poll; onVote: (optionId: string) => Promise<void>; onReport: () => void; onDelete: () => void };

export function PollCard({ poll, onVote, onReport, onDelete }: Props) {
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const showResults = !!poll.my_option || poll.is_closed;

  const submit = async () => {
    if (!picked) return;
    setBusy(true);
    setError(null);
    try {
      await onVote(picked);
    } catch (e) {
      setError(pollError(e, 'Your vote did not go through. Check your internet and try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      {poll.is_hidden && <InlineNotice tone="error" text="Hidden by the Campus Connect team. Other students cannot see this poll." />}
      <View style={styles.meta}>
        <AppText variant="small" color={colors.textMuted} numberOfLines={1} style={styles.flex}>
          {poll.author_name ?? 'Anonymous student'}, {shortDate(poll.created_at)}
        </AppText>
        <View style={[styles.pill, poll.is_closed && styles.pillClosed]}>
          <AppText variant="caption" color={poll.is_closed ? colors.textMuted : colors.successText}>
            {closesLabel(poll.closes_at)}
          </AppText>
        </View>
      </View>

      <AppText variant="heading">{poll.question}</AppText>
      {!!poll.description && <AppText color={colors.textMuted}>{poll.description}</AppText>}

      <View style={styles.options} accessibilityRole={showResults ? undefined : 'radiogroup'}>
        {poll.options.map((o) =>
          showResults ? (
            <Result key={o.id} label={o.label} votes={o.votes ?? 0} total={poll.total_votes} mine={o.id === poll.my_option} />
          ) : (
            <Pressable
              key={o.id}
              onPress={() => setPicked(o.id)}
              disabled={busy}
              accessibilityRole="radio"
              accessibilityState={{ checked: picked === o.id }}
              style={[styles.option, picked === o.id && styles.optionOn]}>
              <View style={[styles.radio, picked === o.id && styles.radioOn]} />
              <AppText style={styles.flex}>{o.label}</AppText>
            </Pressable>
          ),
        )}
      </View>

      {!showResults && (
        <>
          {!!error && <InlineNotice tone="error" text={error} />}
          <Button label="Vote" onPress={submit} loading={busy} disabled={!picked} accessibilityHint="Votes cannot be changed later" />
        </>
      )}

      <View style={styles.foot}>
        <AppText variant="small" color={colors.textMuted} style={styles.flex}>
          {poll.total_votes} {poll.total_votes === 1 ? 'vote' : 'votes'}
          {!showResults ? '. Results show after you vote.' : ''}
        </AppText>
        <Pressable
          onPress={poll.is_mine ? onDelete : onReport}
          accessibilityRole="button"
          hitSlop={8}
          style={styles.action}>
          <Feather name={poll.is_mine ? 'trash-2' : 'flag'} size={14} color={colors.textMuted} />
          <AppText variant="smallMedium" color={colors.textMuted}>{poll.is_mine ? 'Delete' : 'Report'}</AppText>
        </Pressable>
      </View>
    </View>
  );
}

function Result({ label, votes, total, mine }: { label: string; votes: number; total: number; mine: boolean }) {
  const pct = percent(votes, total);
  return (
    <View
      style={styles.result}
      accessible
      accessibilityLabel={`${label}: ${pct} percent, ${votes} ${votes === 1 ? 'vote' : 'votes'}${mine ? '. Your vote' : ''}`}>
      <View style={[styles.bar, mine && styles.barMine, { width: `${pct}%` }]} />
      <View style={styles.resultText}>
        {mine && <Feather name="check-circle" size={15} color={colors.navy} />}
        <AppText variant={mine ? 'bodyMedium' : 'body'} style={styles.flex}>{label}</AppText>
        <AppText variant="bodyMedium">{pct}%</AppText>
      </View>
    </View>
  );
}

export function PollCardSkeleton() {
  return (
    <View style={styles.card}>
      <Skeleton width="45%" height={12} />
      <Skeleton width="85%" height={18} />
      {[0, 1, 2].map((i) => <Skeleton key={i} height={46} round={radius.md} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: space.sm + 2, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  pill: { paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: colors.successTint },
  pillClosed: { backgroundColor: colors.surfaceMuted },
  options: { gap: space.sm, marginTop: space.xs },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    minHeight: layout.minTouch,
    paddingHorizontal: space.md - 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  optionOn: { borderColor: colors.navy, backgroundColor: colors.blueTint },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: colors.borderStrong },
  radioOn: { borderColor: colors.navy, borderWidth: 6 },
  result: { minHeight: layout.minTouch, justifyContent: 'center', borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surfaceMuted },
  bar: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: colors.border },
  barMine: { backgroundColor: colors.blueTint },
  resultText: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md - 4 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.xs },
  action: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32 },
});
