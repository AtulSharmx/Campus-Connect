import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { DateField } from '@/components/DateField';
import { ErrorState } from '@/components/ErrorState';
import { InlineNotice } from '@/components/InlineNotice';
import { SelectField, type Option } from '@/components/SelectField';
import { Skeleton } from '@/components/Skeleton';
import { statusOptions } from '@/components/StatusDot';
import { SwitchRow } from '@/components/SwitchRow';
import { TextField } from '@/components/TextField';
import { todayIST } from '@/lib/dates';
import { friendlyError, useLoader } from '@/lib/useLoader';
import { linkClubHead, loadAdminClub, saveClub, type AdminClub } from '@/services/adminService';
import { loadPlaceOptions } from '@/services/portalService';
import type { DataLabel, RecruitmentStatus } from '@/types/database';
import { AdminPage, Panel } from '@/features/admin/AdminUI';
import { colors, radius, space } from '@/theme';

const labelOptions: Option<DataLabel>[] = [
  { value: 'confirmed_by_president', label: 'Confirmed by president' },
  { value: 'university_list', label: 'From university list' },
  { value: 'info_coming', label: 'Info coming' },
];

const urlOk = (v: string) => !v.trim() || /^https:\/\/\S+$/.test(v.trim());

export default function AdminClubScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const { data, error, loading, retry, reload } = useLoader(useCallback(async () => (isNew ? null : loadAdminClub(id)), [id, isNew]));

  return (
    <AdminPage narrow title={isNew ? 'Add a club' : data?.club.name ?? 'Club'} crumbs={[{ label: 'Clubs', href: '/admin/clubs' }]}>
      <Panel>
      {loading ? (
        <Skeleton height={400} round={radius.lg} />
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : (
        <ClubEditor existing={data} onSaved={(newId) => (isNew ? router.replace(`/admin/club/${newId}` as Href) : reload())} />
      )}
      </Panel>
    </AdminPage>
  );
}

function ClubEditor({ existing, onSaved }: { existing: AdminClub | null; onSaved: (id: string) => void }) {
  const c = existing?.club;
  const [name, setName] = useState(c?.name ?? '');
  const [desc, setDesc] = useState(c?.short_description ?? '');
  const [category, setCategory] = useState(c?.category ?? '');
  const [status, setStatus] = useState<RecruitmentStatus | null>(c?.recruitment_status ?? 'info_coming');
  const [lastDate, setLastDate] = useState<string | null>(c?.recruitment_last_date ?? null);
  const [note, setNote] = useState(c?.recruitment_note ?? '');
  const [points, setPoints] = useState<string[]>([0, 1, 2].map((i) => c?.what_you_do?.[i] ?? ''));
  const [time, setTime] = useState(c?.time_commitment ?? '');
  const [eligibility, setEligibility] = useState(c?.eligibility ?? '');
  const [selection, setSelection] = useState(c?.selection_process ?? '');
  const [events, setEvents] = useState((c?.events ?? []).join(', '));
  const [instagram, setInstagram] = useState(c?.instagram_url ?? '');
  const [register, setRegister] = useState(c?.register_url ?? '');
  const [placeId, setPlaceId] = useState<string | null>(c?.place_id ?? null);
  const [label, setLabel] = useState<DataLabel | null>(c?.data_label ?? 'info_coming');
  const [checked, setChecked] = useState<string | null>(c?.data_checked_at ?? null);
  const [published, setPublished] = useState(c?.is_published ?? false);
  const [showPresident, setShowPresident] = useState(c?.show_president ?? false);
  const [president, setPresident] = useState(existing?.contact?.president_name ?? '');
  const [faculty, setFaculty] = useState(existing?.contact?.faculty_coordinator ?? '');
  const [places, setPlaces] = useState<Option<string>[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'error' | 'info'; text: string } | null>(null);

  const [headRegNo, setHeadRegNo] = useState('');
  const [linking, setLinking] = useState(false);

  useEffect(() => {
    loadPlaceOptions().then((rows) => setPlaces(rows.map((p) => ({ value: p.id, label: p.block ? `${p.name} (${p.block})` : p.name })))).catch(() => {});
  }, []);

  const save = async () => {
    if (name.trim().length < 2) return setMessage({ tone: 'error', text: 'Enter the club name.' });
    if (!urlOk(instagram) || !urlOk(register)) return setMessage({ tone: 'error', text: 'Links must be full addresses starting with https://' });
    setBusy(true);
    setMessage(null);
    try {
      const eventList = events.split(',').map((e) => e.trim()).filter(Boolean).slice(0, 6);
      const whatYouDo = points.map((p) => p.trim()).filter(Boolean);
      const id = await saveClub(
        c?.id ?? null,
        {
          name: name.trim(),
          short_description: desc.trim() || null,
          category: category.trim() || null,
          recruitment_status: status ?? 'info_coming',
          recruitment_last_date: lastDate,
          recruitment_note: note.trim() || null,
          what_you_do: whatYouDo.length ? whatYouDo : null,
          time_commitment: time.trim() || null,
          eligibility: eligibility.trim() || null,
          selection_process: selection.trim() || null,
          events: eventList.length ? eventList : null,
          instagram_url: instagram.trim() || null,
          register_url: register.trim() || null,
          place_id: placeId,
          data_label: label ?? 'info_coming',
          data_checked_at: checked,
          is_published: published,
          show_president: showPresident,
          logo_url: c?.logo_url ?? null,
        },
        { president_name: president.trim() || null, faculty_coordinator: faculty.trim() || null },
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setMessage({ tone: 'info', text: 'Saved.' });
      onSaved(id);
    } catch (e) {
      const msg = friendlyError(e);
      setMessage({ tone: 'error', text: /duplicate|unique/i.test(String(e)) ? 'A club with this name already exists.' : msg });
    } finally {
      setBusy(false);
    }
  };

  const link = async () => {
    if (!c || !headRegNo.trim()) return;
    setLinking(true);
    setMessage(null);
    try {
      const who = await linkClubHead(c.id, headRegNo);
      setHeadRegNo('');
      setMessage({ tone: 'info', text: `${who} is now the club head of ${c.name}.` });
      onSaved(c.id);
    } catch (e) {
      setMessage({ tone: 'error', text: e instanceof Error ? e.message : friendlyError(e) });
    } finally {
      setLinking(false);
    }
  };

  return (
    <>
      {message && <InlineNotice tone={message.tone} text={message.text} />}
      <TextField label="Club name" value={name} onChangeText={setName} />
      <TextField label="One-line description" value={desc} onChangeText={setDesc} placeholder="For example: Photography" />
      <TextField label="Category" value={category} onChangeText={setCategory} placeholder="For example: Music" />

      <AppText variant="heading" style={styles.section}>Recruitment</AppText>
      <SelectField label="Status" value={status} options={statusOptions} onChange={setStatus} />
      <DateField label="Last date to apply" value={lastDate} onChange={setLastDate} />
      <TextField label="When they recruit" value={note} onChangeText={setNote} />
      <TextField label="Time needed" value={time} onChangeText={setTime} />
      <TextField label="Who can join" value={eligibility} onChangeText={setEligibility} />
      <TextField label="How selection works" value={selection} onChangeText={setSelection} />

      <AppText variant="heading" style={styles.section}>Club page</AppText>
      {points.map((p, i) => (
        <TextField key={i} label={i === 0 ? 'What members do (up to 3)' : `Point ${i + 1}`} value={p}
          onChangeText={(t) => setPoints((all) => all.map((x, j) => (j === i ? t : x)))} />
      ))}
      <TextField label="Events this year" value={events} onChangeText={setEvents} hint="Separate with commas, up to 6." />
      <TextField label="Instagram link" value={instagram} onChangeText={setInstagram} autoCapitalize="none" keyboardType="url" />
      <TextField label="Registration link" value={register} onChangeText={setRegister} autoCapitalize="none" keyboardType="url" />
      {places.length > 0 && <SelectField label="Place" value={placeId} options={places} onChange={setPlaceId} optional placeholder="No place" />}

      <AppText variant="heading" style={styles.section}>Source and visibility</AppText>
      <SelectField label="Where the details came from" value={label} options={labelOptions} onChange={setLabel} />
      <DateField label="Checked on" value={checked} onChange={setChecked} />
      {!checked && <Button variant="ghost" label="Set to today" onPress={() => setChecked(todayIST())} />}
      <View style={styles.card}>
        <SwitchRow label="Published" hint="Students can see this club." value={published} onChange={setPublished} />
        <SwitchRow label="Show president and faculty" hint="Only if the club has agreed." value={showPresident} onChange={setShowPresident} />
      </View>
      <TextField label="President name" value={president} onChangeText={setPresident} />
      <TextField label="Faculty coordinator" value={faculty} onChangeText={setFaculty} />

      <Button label={c ? 'Save changes' : 'Add club'} onPress={save} loading={busy} />

      {c && (
        <View style={styles.card}>
          <AppText variant="heading">Club head</AppText>
          <AppText color={colors.textMuted}>
            {existing?.heads.length ? `Linked: ${existing.heads.join(', ')}` : 'No club head linked yet.'}
          </AppText>
          <InlineNotice tone="warning" text="Accounts are not verified. Confirm the student in person, for example with their ID card, before linking." />
          <TextField label="Student's registration number" value={headRegNo} onChangeText={setHeadRegNo} autoCapitalize="characters" autoCorrect={false} />
          <Button variant="secondary" label="Link as club head" onPress={link} loading={linking} disabled={!headRegNo.trim()} />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: space.sm },
  card: { gap: space.md - 4, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
});
