import { useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { DateField } from '@/components/DateField';
import { InlineNotice } from '@/components/InlineNotice';
import { SelectField } from '@/components/SelectField';
import { TextField } from '@/components/TextField';
import { saveTeammate, type TeammateDraft } from '@/services/teammateService';
import type { TeammatePost } from '@/types/database';

export function TeammatePostForm({ initial, onDone }: { initial?: TeammatePost; onDone: (id: string) => void }) {
  const [form, setForm] = useState<TeammateDraft>(() => initial ?? { kind: 'find_team', title: '', details: '', setting: 'campus', location: '', skills: '', slots: 1, event_date: null });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false);
  const set = <K extends keyof TeammateDraft>(k: K, value: TeammateDraft[K]) => setForm(f => ({ ...f, [k]: value }));
  const submit = async () => {
    if (lock.current) return;
    if (form.title.trim().length < 3 || form.details.trim().length < 10 || form.location.trim().length < 2 || form.skills.trim().length < 2) { setError('Add an event name, a few details, location and skills needed.'); return; }
    lock.current = true; setBusy(true); setError(null);
    try { onDone(await saveTeammate(form, initial?.id ?? null)); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not save. Please try again.'); }
    finally { setBusy(false); lock.current = false; }
  };
  return <>
    {!!error && <InlineNotice tone="error" text={error} />}
    <SelectField label="What do you need?" value={form.kind} options={[{ value: 'find_team', label: 'A team or partner' }, { value: 'find_members', label: 'Members for my team' }]} onChange={v => { if (v) set('kind', v); }} />
    <TextField label="Event or opportunity" value={form.title} onChangeText={v => set('title', v)} maxLength={100} placeholder="For example: a hackathon or competition" />
    <TextField label="Tell students about it" value={form.details} onChangeText={v => set('details', v)} multiline maxLength={1000} hint="What are you planning, and how can someone help?" />
    <SelectField label="Where is it?" value={form.setting} options={[{ value: 'campus', label: 'On campus' }, { value: 'external', label: 'Outside campus' }, { value: 'online', label: 'Online' }]} onChange={v => { if (v) set('setting', v); }} />
    <TextField label={form.setting === 'online' ? 'Platform or organiser' : 'Location or venue'} value={form.location} onChangeText={v => set('location', v)} maxLength={120} />
    <DateField label="Event date" value={form.event_date} onChange={v => set('event_date', v)} hint="Posts close after 7 days or the event day, whichever comes first." />
    <TextField label="Skills or interests needed" value={form.skills} onChangeText={v => set('skills', v)} maxLength={120} placeholder="Design, coding, presentation, or anyone interested" />
    <SelectField label="People needed" searchable={false} value={form.slots} options={Array.from({ length: 10 }, (_, i) => ({ value: i + 1, label: `${i + 1} ${i ? 'people' : 'person'}` }))} onChange={v => { if (v) set('slots', v); }} />
    <InlineNotice text="Your first name, course and year appear with your post. Keep contact details out of the post; you can share them privately after accepting a request." />
    <Button label={initial ? 'Save changes' : 'Publish post'} onPress={submit} loading={busy} />
  </>;
}
