import Feather from '@expo/vector-icons/Feather';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { FormScreen } from '@/components/FormScreen';
import { InlineNotice } from '@/components/InlineNotice';
import { SwitchRow } from '@/components/SwitchRow';
import { TextField } from '@/components/TextField';
import { DURATIONS, MAX_OPTIONS, validatePoll, type PollErrors } from '@/features/polls/pollRules';
import { createPoll, pollError } from '@/services/pollService';
import { colors, layout, radius, space } from '@/theme';

export default function NewPollScreen() {
  const [question, setQuestion] = useState('');
  const [description, setDescription] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [hours, setHours] = useState<number>(72);
  const [showName, setShowName] = useState(false);
  const [errors, setErrors] = useState<PollErrors>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const setOption = (i: number, v: string) => setOptions((o) => o.map((x, j) => (j === i ? v : x)));

  const submit = async () => {
    const e = validatePoll(question, options);
    setErrors(e);
    if (e.question || e.options) return;
    setBusy(true);
    setFailure(null);
    try {
      await createPoll({ question, description, options, hours, showName });
      router.back();
    } catch (err) {
      setFailure(pollError(err, 'The poll could not be posted. Check your internet and try again.'));
      setBusy(false);
    }
  };

  return (
    <FormScreen
      title="Create a poll"
      subtitle="Keep it about campus life. Polls that target a person are removed."
      back={{ label: 'Polls', fallback: '/polls' as Href }}
      footer={<Button label="Post poll" onPress={submit} loading={busy} />}>
      <TextField
        label="Question"
        value={question}
        onChangeText={setQuestion}
        placeholder="Which canteen has the best chai?"
        maxLength={200}
        multiline
        error={errors.question}
      />

      <View style={styles.group}>
        <AppText variant="bodyMedium">Answers</AppText>
        {options.map((o, i) => (
          <View key={i} style={styles.optionRow}>
            <View style={styles.flex}>
              <TextField label={`Answer ${i + 1}`} value={o} onChangeText={(v) => setOption(i, v)} maxLength={80} />
            </View>
            {options.length > 2 && (
              <Pressable
                onPress={() => setOptions((all) => all.filter((_, j) => j !== i))}
                accessibilityRole="button"
                accessibilityLabel={`Remove answer ${i + 1}`}
                hitSlop={8}
                style={styles.remove}>
                <Feather name="x" size={20} color={colors.textMuted} />
              </Pressable>
            )}
          </View>
        ))}
        {!!errors.options && <AppText variant="small" color={colors.danger}>{errors.options}</AppText>}
        {options.length < MAX_OPTIONS && (
          <Button variant="ghost" label="Add another answer" onPress={() => setOptions((o) => [...o, ''])} />
        )}
      </View>

      <TextField
        label="More detail (optional)"
        value={description}
        onChangeText={setDescription}
        maxLength={500}
        multiline
      />

      <View style={styles.group}>
        <AppText variant="bodyMedium">Open for</AppText>
        <View style={styles.durations} accessibilityRole="radiogroup">
          {DURATIONS.map((d) => {
            const on = d.value === hours;
            return (
              <Pressable
                key={d.value}
                onPress={() => setHours(d.value)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={[styles.duration, on && styles.durationOn]}>
                <AppText variant="smallMedium" color={on ? colors.onPrimary : colors.text}>{d.label}</AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.card}>
        <SwitchRow
          label="Show my name"
          hint={showName ? 'Students will see your name on this poll.' : 'Students will see "Anonymous student".'}
          value={showName}
          onChange={setShowName}
        />
      </View>
      <AppText variant="small" color={colors.textMuted}>
        Nobody can see who voted for what. You can create up to 3 polls a day, and votes cannot be changed.
      </AppText>
      {!!failure && <InlineNotice tone="error" text={failure} />}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  group: { gap: space.sm },
  optionRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  remove: { width: layout.minTouch, height: layout.minTouch, alignItems: 'center', justifyContent: 'center' },
  durations: { flexDirection: 'row', gap: space.sm },
  duration: { flex: 1, minHeight: layout.minTouch, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface },
  durationOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  card: { padding: space.md - 4, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
});
