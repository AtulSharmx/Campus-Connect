import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { Button } from '@/components/Button';
import { AppText } from '@/components/AppText';
import { DateField } from '@/components/DateField';
import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { InlineNotice } from '@/components/InlineNotice';
import { MessageCard } from '@/components/MessageCard';
import { SelectField, type Option } from '@/components/SelectField';
import { Skeleton } from '@/components/Skeleton';
import { statusOptions } from '@/components/StatusDot';
import { TextField } from '@/components/TextField';
import { friendlyError, useLoader } from '@/lib/useLoader';
import { loadMyClub, loadPlaceOptions, submitClubEdit, type ClubChanges } from '@/services/portalService';
import type { Club, RecruitmentStatus } from '@/types/database';
import { radius } from '@/theme';

const urlError = (v: string) => (v.trim() && !/^https:\/\/\S+$/.test(v.trim()) ? 'Paste the full link, starting with https://' : undefined);

export default function EditClubScreen() {
  const { data: club, error, loading, retry } = useLoader(loadMyClub);
  return (
    <FormScreen title="Edit club details" subtitle="Changes go live after an admin approves them." back={{ label: 'My club', fallback: '/me' }}>
      {loading ? (
        <Skeleton height={300} round={radius.lg} />
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : club ? (
        <EditForm club={club} />
      ) : (
        <MessageCard title="You are not linked to a club yet" />
      )}
    </FormScreen>
  );
}

function EditForm({ club }: { club: Club }) {
  const [status, setStatus] = useState<RecruitmentStatus | null>(club.recruitment_status);
  const [points, setPoints] = useState<string[]>([0, 1, 2].map((i) => club.what_you_do?.[i] ?? ''));
  const [time, setTime] = useState(club.time_commitment ?? '');
  const [eligibility, setEligibility] = useState(club.eligibility ?? '');
  const [selection, setSelection] = useState(club.selection_process ?? '');
  const [note, setNote] = useState(club.recruitment_note ?? '');
  const [lastDate, setLastDate] = useState<string | null>(club.recruitment_last_date);
  const [instagram, setInstagram] = useState(club.instagram_url ?? '');
  const [register, setRegister] = useState(club.register_url ?? '');
  const [placeId, setPlaceId] = useState<string | null>(club.place_id);
  const [places, setPlaces] = useState<Option<string>[]>([]);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [urlErrors, setUrlErrors] = useState<{ instagram?: string; register?: string }>({});

  useEffect(() => {
    loadPlaceOptions().then((rows) => setPlaces(rows.map((p) => ({ value: p.id, label: p.block ? `${p.name} (${p.block})` : p.name })))).catch(() => {});
  }, []);

  const submit = async () => {
    const u = { instagram: urlError(instagram), register: urlError(register) };
    setUrlErrors(u);
    if (u.instagram || u.register) return;

    // Send only what changed, so the admin sees a clear before/after.
    const next: ClubChanges = {
      recruitment_status: status ?? club.recruitment_status,
      what_you_do: points.map((p) => p.trim()).filter(Boolean),
      time_commitment: time.trim() || null,
      eligibility: eligibility.trim() || null,
      selection_process: selection.trim() || null,
      recruitment_note: note.trim() || null,
      recruitment_last_date: lastDate,
      instagram_url: instagram.trim() || null,
      register_url: register.trim() || null,
      place_id: placeId,
    };
    const changes = Object.fromEntries(
      Object.entries(next).filter(([k, v]) => JSON.stringify(v ?? null) !== JSON.stringify((club as Record<string, unknown>)[k] ?? (k === 'what_you_do' ? [] : null))),
    ) as ClubChanges;
    if (!Object.keys(changes).length) {
      setFormError('Nothing has changed yet.');
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      await submitClubEdit(club.id, changes);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSent(true);
    } catch (e) {
      setFormError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <MessageCard tone="success" title="Sent for approval" text="An admin will review your changes. Follow the status in My submissions.">
        <Button label="Done" onPress={() => router.back()} />
      </MessageCard>
    );
  }

  return (
    <>
      {!!formError && <InlineNotice tone="error" text={formError} />}
      <AppText variant="heading">Recruitment</AppText>
      <SelectField label="Recruitment status" value={status} options={statusOptions} onChange={setStatus} />
      <DateField label="Last date to apply" value={lastDate} onChange={setLastDate} hint="After this date the club shows as Closed automatically." />
      <TextField label="When you recruit" value={note} onChangeText={setNote} placeholder="For example: twice a year, after the fest" multiline />
      <AppText variant="heading">About the club</AppText>
      {points.map((p, i) => (
        <TextField
          key={i}
          label={i === 0 ? 'What members do (up to 3 points)' : `Point ${i + 1}`}
          value={p}
          onChangeText={(t) => setPoints((all) => all.map((x, j) => (j === i ? t : x)))}
          maxLength={120}
        />
      ))}
      <TextField label="Time needed" value={time} onChangeText={setTime} placeholder="For example: About 3-4 hours a week" />
      <TextField label="Who can join" value={eligibility} onChangeText={setEligibility} placeholder="For example: Open to anyone" />
      <TextField label="How selection works" value={selection} onChangeText={setSelection} placeholder="For example: Interview" />
      <AppText variant="heading">Links and location</AppText>
      <TextField label="Instagram link" value={instagram} onChangeText={setInstagram} autoCapitalize="none" keyboardType="url" placeholder="https://www.instagram.com/..." error={urlErrors.instagram} />
      <TextField label="Registration link" value={register} onChangeText={setRegister} autoCapitalize="none" keyboardType="url" placeholder="https://forms.gle/..." error={urlErrors.register} />
      {places.length > 0 && <SelectField label="Where to find you" value={placeId} options={places} onChange={setPlaceId} optional placeholder="No place" />}
      <Button label="Send for approval" onPress={submit} loading={busy} />
    </>
  );
}
