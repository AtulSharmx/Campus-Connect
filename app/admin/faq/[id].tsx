import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { DateField } from '@/components/DateField';
import { ErrorState } from '@/components/ErrorState';
import { InlineNotice } from '@/components/InlineNotice';
import { SelectField, type Option } from '@/components/SelectField';
import { Skeleton } from '@/components/Skeleton';
import { SwitchRow } from '@/components/SwitchRow';
import { TextField } from '@/components/TextField';
import { todayIST } from '@/lib/dates';
import { friendlyError, useLoader } from '@/lib/useLoader';
import { deleteFaq, loadFaq, saveFaq } from '@/services/adminService';
import { loadPlaceOptions } from '@/services/portalService';
import type { FaqCard } from '@/types/database';
import { AdminPage, Panel } from '@/features/admin/AdminUI';
import { colors, radius, space } from '@/theme';

export default function AdminFaqScreen() {
  // From the inbox: ?question=...&from=<unanswered id> pre-fills a new card.
  const { id, question, from } = useLocalSearchParams<{ id: string; question?: string; from?: string }>();
  const isNew = id === 'new';
  const { data, error, loading, retry } = useLoader(useCallback(async () => (isNew ? null : loadFaq(id)), [id, isNew]));

  return (
    <AdminPage narrow title={isNew ? 'Add an answer' : 'Edit answer'} crumbs={[{ label: 'Ask Me answers', href: '/admin/faqs' }]}>
      <Panel>
      {loading ? (
        <Skeleton height={320} round={radius.lg} />
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : (
        <FaqEditor card={data?.card ?? null} aliases={data?.aliases ?? (question ? [question] : [])} fromQuestionId={from} />
      )}
      </Panel>
    </AdminPage>
  );
}

function FaqEditor({ card, aliases, fromQuestionId }: { card: FaqCard | null; aliases: string[]; fromQuestionId?: string }) {
  const [category, setCategory] = useState(card?.category ?? '');
  const [en, setEn] = useState(card?.question_en ?? '');
  const [hi, setHi] = useState(card?.question_hi ?? '');
  const [hinglish, setHinglish] = useState(card?.question_hinglish ?? '');
  const [answer, setAnswer] = useState(card?.answer ?? '');
  const [other, setOther] = useState(aliases.join('\n'));
  const [placeId, setPlaceId] = useState<string | null>(card?.place_id ?? null);
  const [owner, setOwner] = useState(card?.owner ?? 'Campus Connect team');
  const [checked, setChecked] = useState<string | null>(card?.data_checked_at ?? todayIST());
  const [published, setPublished] = useState(card?.is_published ?? true);
  const [mostAsked, setMostAsked] = useState(card?.is_most_asked ?? false);
  const [places, setPlaces] = useState<Option<string>[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    loadPlaceOptions().then((rows) => setPlaces(rows.map((p) => ({ value: p.id, label: p.block ? `${p.name} (${p.block})` : p.name })))).catch(() => {});
  }, []);

  const save = async () => {
    if (!category.trim() || !en.trim() || !answer.trim()) return setError('Category, the English question and the answer are needed.');
    setBusy(true);
    setError(null);
    try {
      await saveFaq(
        card?.id ?? null,
        {
          category: category.trim(),
          question_en: en.trim(),
          question_hi: hi.trim() || null,
          question_hinglish: hinglish.trim() || null,
          answer: answer.trim(),
          place_id: placeId,
          owner: owner.trim() || null,
          data_checked_at: checked,
          is_published: published,
          is_most_asked: mostAsked,
          is_sample: card?.is_sample ?? false,
        },
        other.split('\n'),
        fromQuestionId,
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (e) {
      setError(friendlyError(e));
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!card) return;
    setBusy(true);
    try {
      await deleteFaq(card.id);
      router.back();
    } catch (e) {
      setError(friendlyError(e));
      setBusy(false);
      setConfirmDelete(false);
    }
  };

  return (
    <>
      {!!error && <InlineNotice tone="error" text={error} />}
      {card?.is_sample && <InlineNotice tone="warning" text="Sample card for testing. Delete it once real answers are added." />}
      <TextField label="Category" value={category} onChangeText={setCategory} placeholder="For example: Library, Fees, Hostel" />
      <TextField label="Question in English" value={en} onChangeText={setEn} placeholder="Where is the library?" />
      <TextField label="Question in Hindi" value={hi} onChangeText={setHi} placeholder="लाइब्रेरी कहाँ है?" />
      <TextField label="Question in Hinglish" value={hinglish} onChangeText={setHinglish} placeholder="library kahan hai?" />
      <TextField
        label="Answer"
        value={answer}
        onChangeText={setAnswer}
        multiline
        textAlignVertical="top"
        style={styles.tall}
        hint="Short and exact. Only write what you have checked."
      />
      <TextField
        label="Other ways students ask"
        value={other}
        onChangeText={setOther}
        multiline
        textAlignVertical="top"
        style={styles.tall}
        hint="One per line, e.g. 'books kahan milti hain'. More phrasings mean better matches."
      />
      {places.length > 0 && <SelectField label="Place" value={placeId} options={places} onChange={setPlaceId} optional placeholder="No place" />}
      <TextField label="Who confirmed this" value={owner} onChangeText={setOwner} />
      <DateField label="Checked on" value={checked} onChange={setChecked} />
      <View style={styles.card}>
        <SwitchRow label="Published" hint="Ask Me can use this answer." value={published} onChange={setPublished} />
        <SwitchRow label="Most asked" hint="Shown as a suggestion when Ask Me opens (up to 8)." value={mostAsked} onChange={setMostAsked} />
      </View>
      <Button label={card ? 'Save changes' : 'Add answer'} onPress={save} loading={busy} />
      {card && <Button variant="ghost" label="Delete answer" onPress={() => setConfirmDelete(true)} />}
      <ConfirmDialog
        visible={confirmDelete}
        title="Delete this answer?"
        message="Ask Me will stop using it straight away."
        confirmLabel="Delete"
        destructive
        busy={busy}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={remove}
      />
    </>
  );
}

const styles = StyleSheet.create({
  tall: { minHeight: 100 },
  card: { gap: space.sm, padding: space.md - 4, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
});
