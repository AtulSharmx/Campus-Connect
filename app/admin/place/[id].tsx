import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { DateField } from '@/components/DateField';
import { ErrorState } from '@/components/ErrorState';
import { InlineNotice } from '@/components/InlineNotice';
import { Skeleton } from '@/components/Skeleton';
import { SwitchRow } from '@/components/SwitchRow';
import { TextField } from '@/components/TextField';
import { todayIST } from '@/lib/dates';
import { friendlyError, useLoader } from '@/lib/useLoader';
import { deletePlace, loadAdminPlace, savePlace } from '@/services/adminService';
import type { Place } from '@/types/database';
import { AdminPage, Panel } from '@/features/admin/AdminUI';
import { colors, radius, space } from '@/theme';

export default function AdminPlaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const { data, error, loading, retry } = useLoader(useCallback(async () => (isNew ? null : loadAdminPlace(id)), [id, isNew]));

  return (
    <AdminPage narrow title={isNew ? 'Add a place' : data?.name ?? 'Place'} crumbs={[{ label: 'Places', href: '/admin/places' }]}>
      <Panel>
      {loading ? <Skeleton height={300} round={radius.lg} /> : error ? <ErrorState message={error} onRetry={retry} /> : <PlaceEditor place={data} />}
      </Panel>
    </AdminPage>
  );
}

function PlaceEditor({ place }: { place: Place | null }) {
  const [name, setName] = useState(place?.name ?? '');
  const [category, setCategory] = useState(place?.category ?? '');
  const [block, setBlock] = useState(place?.block ?? '');
  const [floor, setFloor] = useState(place?.floor ?? '');
  const [room, setRoom] = useState(place?.room ?? '');
  const [directions, setDirections] = useState(place?.directions_note ?? '');
  const [hours, setHours] = useState(place?.opening_hours ?? '');
  const [checked, setChecked] = useState<string | null>(place?.data_checked_at ?? todayIST());
  const [published, setPublished] = useState(place?.is_published ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const save = async () => {
    if (!name.trim() || !category.trim()) return setError('Enter a name and a category.');
    setBusy(true);
    setError(null);
    try {
      await savePlace(place?.id ?? null, {
        name: name.trim(),
        category: category.trim(),
        block: block.trim() || null,
        floor: floor.trim() || null,
        room: room.trim() || null,
        directions_note: directions.trim() || null,
        opening_hours: hours.trim() || null,
        data_checked_at: checked,
        is_published: published,
        is_sample: place?.is_sample ?? false,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (e) {
      setError(friendlyError(e));
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!place) return;
    setBusy(true);
    try {
      await deletePlace(place.id);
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
      {place?.is_sample && <InlineNotice tone="warning" text="This is a sample row for testing. Delete it once real places are added." />}
      <TextField label="Name" value={name} onChangeText={setName} placeholder="For example: Central Library" />
      <TextField label="Category" value={category} onChangeText={setCategory} placeholder="For example: Library, Admin, Canteen, Hostel" hint="Places with the same category are grouped together." />
      <View style={styles.row}>
        <View style={styles.flex}><TextField label="Block" value={block} onChangeText={setBlock} /></View>
        <View style={styles.flex}><TextField label="Floor" value={floor} onChangeText={setFloor} /></View>
        <View style={styles.flex}><TextField label="Room" value={room} onChangeText={setRoom} /></View>
      </View>
      <TextField label="How to get there" value={directions} onChangeText={setDirections} multiline textAlignVertical="top" style={styles.tall} />
      <TextField label="Opening hours" value={hours} onChangeText={setHours} placeholder="Leave empty if not known" />
      <DateField label="Checked on" value={checked} onChange={setChecked} />
      <View style={styles.card}>
        <SwitchRow label="Published" hint="Students can see this place." value={published} onChange={setPublished} />
      </View>
      <Button label={place ? 'Save changes' : 'Add place'} onPress={save} loading={busy} />
      {place && <Button variant="ghost" label="Delete place" onPress={() => setConfirmDelete(true)} />}
      <ConfirmDialog
        visible={confirmDelete}
        title="Delete this place?"
        message="Clubs and notices that point to it will lose their location."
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
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: space.sm },
  tall: { minHeight: 90 },
  card: { padding: space.md - 4, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
});
