import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { InlineNotice } from '@/components/InlineNotice';
import { SelectField } from '@/components/SelectField';
import { Skeleton } from '@/components/Skeleton';
import { TextField } from '@/components/TextField';
import { scrub } from '@/features/ask/askText';
import { timeAgo } from '@/lib/dates';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { communityError, FEEDBACK_CATEGORIES, FEEDBACK_STATUS, loadMyFeedback, sendFeedback } from '@/services/communityService';
import type { FeedbackCategory } from '@/types/database';
import { colors, radius, space } from '@/theme';

const TONE = {
  neutral: { bg: colors.surfaceMuted, fg: colors.textMuted },
  info: { bg: colors.blueTint, fg: colors.blueText },
  warning: { bg: colors.warningTint, fg: colors.warningText },
  success: { bg: colors.successTint, fg: colors.successText },
};

export default function CampusVoiceScreen() {
  const { data, error, loading, reload, retry } = useLoader(loadMyFeedback);
  const [category, setCategory] = useState<FeedbackCategory | null>(null);
  const [body, setBody] = useState('');
  const [errors, setErrors] = useState<{ category?: string; body?: string }>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null);
  useReloadOnFocus(reload);

  const submit = async () => {
    const e = {
      category: category ? undefined : 'Choose what it is about.',
      body: body.trim().length < 5 ? 'Write a little more, at least 5 characters.' : undefined,
    };
    setErrors(e);
    if (e.category || e.body) return;
    setBusy(true);
    setNotice(null);
    try {
      // Phone numbers and emails are removed, so a message cannot point at a person by number.
      await sendFeedback(category!, scrub(body).slice(0, 1000));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setBody('');
      setCategory(null);
      setNotice({ tone: 'info', text: 'Sent. The team will read it. You can follow its status below.' });
      reload();
    } catch (err) {
      setNotice({ tone: 'error', text: communityError(err, 'It could not be sent. Check your internet and try again.') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormScreen
      title="Campus Voice"
      subtitle="Tell the team what should get better on campus. Your name is hidden on the team's screens."
      back={{ label: 'Home', fallback: '/' }}>
      {notice && <InlineNotice tone={notice.tone} text={notice.text} />}
      <SelectField label="About" value={category} options={FEEDBACK_CATEGORIES} onChange={setCategory} placeholder="Choose a topic" error={errors.category} />
      <TextField
        label="Your message"
        value={body}
        onChangeText={setBody}
        placeholder="For example: the water cooler on E Block 3rd floor is not working."
        multiline
        maxLength={1000}
        error={errors.body}
        hint="Be specific about the place or problem. Do not name or describe a person."
      />
      <Button label="Send to the team" onPress={submit} loading={busy} />

      <AppText variant="heading" style={styles.section}>Your messages</AppText>
      {loading ? (
        <Skeleton height={80} round={radius.lg} />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !data?.length ? (
        <AppText color={colors.textMuted}>Nothing sent yet. What you send shows here with its status.</AppText>
      ) : (
        data.map((f, i) => {
          const s = FEEDBACK_STATUS[f.status];
          const t = TONE[s.tone];
          return (
            <Animated.View key={f.id} entering={FadeInDown.duration(220).delay(Math.min(i, 5) * 30)} style={styles.card}>
              <View style={styles.row}>
                <AppText variant="caption" color={colors.textMuted} style={styles.flex}>
                  {FEEDBACK_CATEGORIES.find((c) => c.value === f.category)?.label}, {timeAgo(f.created_at)}
                </AppText>
                <View style={[styles.pill, { backgroundColor: t.bg }]}><AppText variant="caption" color={t.fg}>{s.label}</AppText></View>
              </View>
              <AppText>{f.body}</AppText>
              {!!f.team_reply && (
                <View style={styles.reply}>
                  <AppText variant="caption" color={colors.blueText}>Reply from the team</AppText>
                  <AppText variant="small">{f.team_reply}</AppText>
                </View>
              )}
            </Animated.View>
          );
        })
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  section: { marginTop: space.md },
  card: { gap: space.sm, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  pill: { paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.pill },
  reply: { gap: 2, padding: space.md - 4, borderRadius: radius.md, backgroundColor: colors.blueTint },
});
