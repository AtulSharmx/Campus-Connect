import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/Button';
import { DateField } from '@/components/DateField';
import { FormScreen } from '@/components/FormScreen';
import { ImageField } from '@/components/ImageField';
import { InlineNotice } from '@/components/InlineNotice';
import { SelectField } from '@/components/SelectField';
import { TextField } from '@/components/TextField';
import { scrub } from '@/features/ask/askText';
import { useAuth } from '@/features/auth/AuthProvider';
import { communityError, LF_CATEGORIES, NO_PHOTO, postLostFound } from '@/services/communityService';
import type { LfCategory } from '@/types/database';

export default function NewLostFoundScreen() {
  const { kind: kindParam } = useLocalSearchParams<{ kind?: string }>();
  const kind = kindParam === 'found' ? 'found' : 'lost';
  const { session } = useAuth();
  const [category, setCategory] = useState<LfCategory | null>(null);
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [place, setPlace] = useState('');
  const [date, setDate] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ category?: string; title?: string }>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const noPhoto = !!category && NO_PHOTO.includes(category);

  const submit = async () => {
    const e = {
      category: category ? undefined : 'Choose what kind of item it is.',
      title: title.trim().length < 3 ? 'Give it a short name, like "Black boAt earphones".' : undefined,
    };
    setErrors(e);
    if (e.category || e.title || !session) return;
    setBusy(true);
    setFailure(null);
    try {
      // Numbers and emails are removed from the text: contact happens through the app, then in person.
      await postLostFound(
        { kind, category: category!, title: scrub(title), details: scrub(details), place: scrub(place), date, photoUri: noPhoto ? null : photo },
        session.user.id,
      );
      router.back();
    } catch (err) {
      setFailure(communityError(err, 'It could not be posted. Check your internet and try again.'));
      setBusy(false);
    }
  };

  return (
    <FormScreen
      title={kind === 'lost' ? 'I lost something' : 'I found something'}
      subtitle={kind === 'lost' ? 'Students who find it can tell you through the app.' : 'The owner can tell you through the app. Keep the item safe until then.'}
      back={{ label: 'Lost & Found', fallback: '/lost-found' as Href }}
      footer={<Button label="Post" onPress={submit} loading={busy} />}>
      {!!failure && <InlineNotice tone="error" text={failure} />}
      <SelectField label="What is it?" value={category} options={LF_CATEGORIES.map(({ value, label }) => ({ value, label }))} onChange={setCategory} placeholder="Choose a type" error={errors.category} />
      <TextField label="Short name" value={title} onChangeText={setTitle} placeholder="Blue steel bottle" maxLength={80} error={errors.title} />
      <TextField
        label="Details (optional)"
        value={details}
        onChangeText={setDetails}
        placeholder={kind === 'lost' ? 'Colour, brand, a sticker, anything that helps' : 'What it looks like. Keep one detail back so the owner can prove it is theirs.'}
        multiline
        maxLength={500}
        hint="Do not write phone numbers here."
      />
      <TextField label="Where (optional)" value={place} onChangeText={setPlace} placeholder="E Block library, near the lift" maxLength={120} />
      <DateField label="When" value={date} onChange={setDate} hint="Leave empty for today." />
      {noPhoto ? (
        <InlineNotice text="No photos for ID cards and wallets, because they show names and numbers. A short description is enough, like 'ID card, name starts with A'." />
      ) : (
        <ImageField label="Photo (optional)" uri={photo} onChange={setPhoto} />
      )}
    </FormScreen>
  );
}
