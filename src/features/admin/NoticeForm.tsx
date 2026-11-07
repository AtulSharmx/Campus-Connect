import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { DateField } from '@/components/DateField';
import { ImageField } from '@/components/ImageField';
import { InlineNotice } from '@/components/InlineNotice';
import { MessageCard } from '@/components/MessageCard';
import { SelectField, type Option } from '@/components/SelectField';
import { SwitchRow } from '@/components/SwitchRow';
import { TextField } from '@/components/TextField';
import { friendlyError } from '@/lib/useLoader';
import { createNotice, editClubNotice, loadPlaceOptions } from '@/services/portalService';
import { updateNotice } from '@/services/adminService';
import type { Announcement } from '@/types/database';
import { space } from '@/theme';

type Props =
  | { mode: 'club'; clubId: string; initialNotice?: Announcement; onDone: () => void }
  | { mode: 'university'; initialNotice?: Announcement; onDone: () => void };

/** New notice or event. Club heads and admins publish notices directly. */
export function NoticeForm(props: Props) {
  const existing = props.initialNotice;
  const [title, setTitle] = useState(existing?.title ?? '');
  const [body, setBody] = useState(existing?.body ?? '');
  const [imageUri, setImageUri] = useState<string | null>(existing?.image_url ?? null);
  const [eventDate, setEventDate] = useState<string | null>(existing?.event_date ?? null);
  const [placeId, setPlaceId] = useState<string | null>(existing?.place_id ?? null);
  const [pinned, setPinned] = useState(existing?.is_pinned ?? false);
  const [places, setPlaces] = useState<Option<string>[]>([]);
  const [errors, setErrors] = useState<{ title?: string; body?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    loadPlaceOptions()
      .then((rows) => setPlaces(rows.map((p) => ({ value: p.id, label: p.block ? `${p.name} (${p.block})` : p.name }))))
      .catch(() => setPlaces([]));
  }, []);

  const submit = async () => {
    const e = {
      title: title.trim().length < 2 ? 'Write a short title.' : title.trim().length > 140 ? 'Keep the title under 140 characters.' : undefined,
      body: !body.trim() ? 'Write what students need to know.' : undefined,
    };
    setErrors(e);
    if (e.title || e.body) return;
    setBusy(true);
    try {
      if (existing) {
        const save = props.mode === 'club' ? editClubNotice : updateNotice;
        await save(existing.id, { title, body, imageUri, eventDate, placeId, pinned }, existing.image_url);
      } else await createNotice({
        scope: props.mode,
        clubId: props.mode === 'club' ? props.clubId : null,
        title,
        body,
        imageUri,
        eventDate,
        placeId,
        pinned,
        publish: props.mode === 'university',
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSent(true);
    } catch (err) {
      setErrors({ form: friendlyError(err) });
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <MessageCard
        tone="success"
        title={existing ? 'Changes saved' : 'Notice published'}
        text={existing ? 'Your changes are live now.' : props.mode === 'club'
          ? 'Students can see your notice now. You can edit or delete it from Posts & edits.'
          : 'Students can see it in Notices now.'}>
        <Button label={props.mode === 'club' ? 'Manage posts' : 'Done'} onPress={props.onDone} />
      </MessageCard>
    );
  }

  return (
    <View style={styles.form}>
      {!!errors.form && <InlineNotice tone="error" text={errors.form} />}
      <TextField label="Title" value={title} onChangeText={setTitle} maxLength={140} error={errors.title} />
      <TextField
        label="Details"
        value={body}
        onChangeText={setBody}
        multiline
        maxLength={5000}
        style={styles.body}
        textAlignVertical="top"
        error={errors.body}
        hint="What is happening, who it is for, and what students should do."
      />
      <DateField label="Event date" value={eventDate} onChange={setEventDate} hint="Set this for events, so they show in 'Today and this week'." />
      {places.length > 0 && (
        <SelectField label="Place" value={placeId} options={places} onChange={setPlaceId} optional placeholder="No place" />
      )}
      <ImageField label="Photo" uri={imageUri} onChange={setImageUri} />
      {props.mode === 'university' && (!existing || existing.status === 'approved') && (
        <SwitchRow label="Pin as important" hint="Pinned notices show at the top of Home (up to 2)." value={pinned} onChange={setPinned} />
      )}
      {props.mode === 'club' && <InlineNotice text="Your notice publishes immediately. You can edit or delete it later in Posts & edits." />}
      <Button label={existing ? 'Save changes' : 'Publish notice'} onPress={submit} loading={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.md },
  body: { minHeight: 140 },
});
