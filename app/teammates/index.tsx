import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { MessageCard } from '@/components/MessageCard';
import { Skeleton } from '@/components/Skeleton';
import { TextField } from '@/components/TextField';
import { TeamBadge, TeamCard, TeamTabs, kinds, settings, postStatus, postAvailability, isOpen, useTeammateClock } from '@/features/teammates/TeammateUI';
import { shortDate } from '@/lib/dates';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadTeammates } from '@/services/teammateService';
import { colors } from '@/theme';

export default function TeammatesScreen() {
  const [tab, setTab] = useState<'open' | 'mine'>('open');
  const [query, setQuery] = useState('');
  const now = useTeammateClock();
  const load = useCallback(() => loadTeammates(tab === 'mine'), [tab]);
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(load);
  useReloadOnFocus(reload);
  const q = query.trim().toLowerCase();
  const rows = (data ?? []).filter(p => (tab === 'mine' || isOpen(p, now)) && `${p.title} ${p.skills} ${p.location}`.toLowerCase().includes(q));
  return <FormScreen title="Find teammates" subtitle="A partner for an event. A member for your team." back={{ label: 'Home', fallback: '/' }} refreshing={refreshing} onRefresh={refresh}>
    <Button label="Create a post" onPress={() => router.push('/teammates/post')} />
    <Button label="My requests" variant="secondary" onPress={() => router.push('/teammates/requests')} />
    <TeamTabs value={tab} onChange={setTab} items={[{ value: 'open', label: 'Explore' }, { value: 'mine', label: 'My posts' }]} />
    <TextField label="Search" placeholder="Event, skill or location" value={query} onChangeText={setQuery} />
    {loading ? <Skeleton height={180} /> : error ? <ErrorState message={error} onRetry={retry} /> : !rows.length ?
      <MessageCard title={q ? 'No matching posts' : tab === 'mine' ? 'Your posts will appear here' : 'Start the first team'} text={q ? 'Try another event or skill.' : 'Need a partner or a team member? Share what you are planning.'} /> : rows.map(p => <TeamCard key={p.id}>
        <TeamBadge text={kinds[p.kind]} />
        <AppText variant="heading">{p.title}</AppText>
        <AppText variant="small" color={colors.textMuted}>{p.author_name} · {p.course}, year {p.year}</AppText>
        <AppText numberOfLines={3}>{p.details}</AppText>
        <AppText variant="small" color={colors.blueText}>{p.skills}</AppText>
        <AppText variant="small" color={colors.textMuted}>{settings[p.setting]} · {p.location}{p.event_date ? ` · ${shortDate(p.event_date)}` : ''}</AppText>
        <TeamBadge text={postStatus(p, now)} positive={postStatus(p, now) === 'Open'} />
        <AppText variant="small" color={colors.textMuted}>{postAvailability(p, now)}</AppText>
        <Button label={p.is_mine ? 'Manage post' : 'View post'} variant="secondary" onPress={() => router.push({ pathname: '/teammates/[id]', params: { id: p.id } })} />
      </TeamCard>)}
  </FormScreen>;
}
