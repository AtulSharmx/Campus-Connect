import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { InlineNotice } from '@/components/InlineNotice';
import { MessageCard } from '@/components/MessageCard';
import { Skeleton } from '@/components/Skeleton';
import { SwitchRow } from '@/components/SwitchRow';
import { TextField } from '@/components/TextField';
import { TeammateRequestCard } from '@/features/teammates/TeammateRequestCard';
import { TeamBadge, TeamCard, isOpen, kinds, postStatus, postAvailability, settings, useTeammateClock } from '@/features/teammates/TeammateUI';
import { shortDate } from '@/lib/dates';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadTeammate, loadTeammateRequests, manageTeammate, reportTeammate, requestTeammate } from '@/services/teammateService';
import { colors } from '@/theme';

export default function TeammateDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(async () => { const [post, requests] = await Promise.all([loadTeammate(id), loadTeammateRequests(id)]); return { post, requests }; }, [id]);
  const { data, loading, error, refreshing, refresh, retry, reload } = useLoader(load);
  useReloadOnFocus(reload);
  const now = useTeammateClock();
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState('');
  const run = async (action: () => Promise<unknown>): Promise<boolean> => {
    if (lock.current) return false;
    lock.current = true; setBusy(true); setActionError(null); setSuccess(null);
    try { await action(); await reload(); return true; }
    catch (err) { setActionError(err instanceof Error ? err.message : 'Could not save. Please try again.'); return false; }
    finally { lock.current = false; setBusy(false); }
  };
  const post = data?.post;
  const open = post ? isOpen(post, now) : false;
  const myRequest = data?.requests.find(r => !r.incoming);
  return <FormScreen title="Find teammates" showTitle={false} back={{ label: 'Find teammates', fallback: '/teammates' as Href }} refreshing={refreshing} onRefresh={refresh}>
    <ConfirmDialog visible={deleting} title="Delete this post?" message="The post, requests and stored shared contacts will be removed. This cannot be undone." confirmLabel="Delete post" destructive busy={busy} onCancel={() => { if (!busy) setDeleting(false); }} onConfirm={async () => {
      if (await run(() => manageTeammate(id, 'delete'))) { setDeleting(false); router.replace('/teammates' as Href); }
      else setDeleting(false);
    }} />
    {!!actionError && <InlineNotice tone="error" text={actionError} />}
    {!!success && <InlineNotice text={success} />}
    {loading ? <Skeleton height={200} /> : error ? <ErrorState message={error} onRetry={retry} /> : !post ?
      <MessageCard title="This post is unavailable" text="It may have been deleted or removed by the team." /> : <>
        <TeamCard>
          <TeamBadge text={kinds[post.kind]} />
          <AppText variant="title">{post.title}</AppText>
          <AppText variant="small" color={colors.textMuted}>{post.author_name} · {post.course}, year {post.year}</AppText>
          <TeamBadge text={postStatus(post, now)} positive={open} />
          <AppText>{post.details}</AppText>
          <AppText variant="bodyMedium">{post.skills}</AppText>
          <AppText color={colors.textMuted}>{settings[post.setting]} · {post.location}</AppText>
          {!!post.event_date && <AppText variant="small">Event: {shortDate(post.event_date)}</AppText>}
          <AppText variant="small" color={colors.textMuted}>{postAvailability(post, now)}{open ? ` · Closes ${shortDate(post.expires_at)}` : ''}</AppText>
        </TeamCard>
        {post.is_mine ? <>
          <Button label="Edit post" variant="secondary" disabled={busy} onPress={() => router.push({ pathname: '/teammates/post', params: { id } })} />
          {open ? <Button label="Team complete" disabled={busy} onPress={() => run(() => manageTeammate(id, 'close'))} /> : !post.is_hidden && Date.parse(post.expires_at) > now && post.accepted < post.slots ? <Button label="Reopen post" disabled={busy} onPress={() => run(() => manageTeammate(id, 'reopen'))} /> : null}
          <Button label="Delete post" variant="ghost" disabled={busy} onPress={() => setDeleting(true)} />
          <AppText variant="heading">Interest requests</AppText>
          {!data.requests.length ? <MessageCard title="No requests yet" text={open ? 'Students who are interested can send you a short message. Their contact stays private until you accept.' : 'No students sent a request for this post. It is not currently taking requests.'} /> :
            data.requests.map(r => <TeammateRequestCard key={r.id} request={{ ...r, post_open: r.post_open && open }} busy={busy} run={run} />)}
        </> : <>
          {myRequest ? <TeammateRequestCard request={myRequest} busy={busy} run={run} /> : open ? <TeamCard>
            <AppText variant="heading">Interested?</AppText>
            <TextField label="A short introduction" value={message} onChangeText={setMessage} maxLength={300} multiline placeholder="What can you bring to the team?" />
            <TextField label="Contact to share if accepted" value={contact} onChangeText={setContact} maxLength={100} autoCapitalize="none" placeholder="An Instagram handle, email or other contact" hint="Your signup mobile and registration number are never filled in automatically." />
            <SwitchRow label="Share this contact only if I am accepted" hint="Only this post's owner will see it. You will see their chosen contact after acceptance." value={consent} onChange={setConsent} disabled={busy} />
            <Button label="I'm interested" loading={busy} disabled={!consent || message.trim().length < 5 || contact.trim().length < 3} onPress={async () => {
              if (await run(() => requestTeammate(id, message, contact, consent))) { setMessage(''); setContact(''); setConsent(false); setSuccess('Request sent. You can follow it in My requests.'); }
            }} />
          </TeamCard> : <InlineNotice text="This post is no longer taking requests." />}
          {reporting ? <TeamCard>
            <TextField label="Why are you reporting this post?" value={reason} onChangeText={setReason} multiline maxLength={300} placeholder="Spam, misleading details or inappropriate content" />
            <Button label="Send report" loading={busy} disabled={reason.trim().length < 5} onPress={async () => {
              if (await run(() => reportTeammate(id, reason))) { setReporting(false); setReason(''); setSuccess('Report sent to the team. The post owner cannot see who reported it.'); }
            }} />
            <Button label="Cancel" variant="ghost" disabled={busy} onPress={() => setReporting(false)} />
          </TeamCard> : <Button label="Report this post" variant="ghost" disabled={busy} onPress={() => setReporting(true)} />}
        </>}
      </>}
  </FormScreen>;
}
