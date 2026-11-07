import { useState } from 'react';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { SwitchRow } from '@/components/SwitchRow';
import { TextField } from '@/components/TextField';
import { respondTeammate, withdrawTeammate } from '@/services/teammateService';
import type { TeammateRequest } from '@/types/database';
import { colors } from '@/theme';
import { TeamBadge, TeamCard, requestLabels } from './TeammateUI';

export function TeammateRequestCard({ request: r, busy, run, showPostTitle = false }: { request: TeammateRequest; busy: boolean; run: (action: () => Promise<unknown>) => Promise<boolean>; showPostTitle?: boolean }) {
  const [accepting, setAccepting] = useState(false);
  const [contact, setContact] = useState('');
  const [consent, setConsent] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  return <TeamCard>
    <ConfirmDialog visible={withdrawing} title="Withdraw this request?" message="This ends future in-app access to shared contacts. You cannot request this same post again. Contact details already copied cannot be recalled." confirmLabel="Withdraw request" destructive busy={busy} onCancel={() => { if (!busy) setWithdrawing(false); }} onConfirm={async () => { await run(() => withdrawTeammate(r.id)); setWithdrawing(false); }} />
    {showPostTitle && <AppText variant="heading">{r.post_title}</AppText>}
    <AppText variant="bodyMedium">{r.incoming ? r.requester_name : `Your request to ${r.owner_name}`}</AppText>
    {r.incoming && <AppText variant="small" color={colors.textMuted}>{r.course} · Year {r.year}</AppText>}
    <AppText>{r.message}</AppText>
    <TeamBadge text={requestLabels[r.status]} positive={r.status === 'accepted'} />
    {r.status === 'pending' && !r.post_open && <AppText variant="small" color={colors.textMuted}>This post is closed or expired.</AppText>}
    {!!r.contact && <>
      <AppText variant="label">{r.incoming ? `${r.requester_name}'s contact` : `${r.owner_name}'s contact`}</AppText>
      <AppText selectable color={colors.blueText}>{r.contact}</AppText>
      <AppText variant="caption" color={colors.textMuted}>Shared with you after acceptance. Please keep it private.</AppText>
    </>}
    {r.incoming && r.status === 'pending' && r.post_open && (accepting ? <>
      <TextField label="Your contact to share" value={contact} onChangeText={setContact} maxLength={100} autoCapitalize="none" placeholder="An Instagram handle, email or other contact" />
      <SwitchRow label={`Share this contact with ${r.requester_name}`} hint="Accepting will also reveal the contact they chose to share with you." value={consent} onChange={setConsent} disabled={busy} />
      <Button label="Accept and share contact" disabled={!consent || contact.trim().length < 3 || busy} loading={busy} onPress={async () => {
        if (await run(() => respondTeammate(r.id, true, contact, consent))) { setAccepting(false); setContact(''); setConsent(false); }
      }} />
      <Button label="Cancel" variant="ghost" disabled={busy} onPress={() => setAccepting(false)} />
    </> : <>
      <Button label="Accept request" disabled={busy} onPress={() => setAccepting(true)} />
      <Button label="Decline" variant="secondary" disabled={busy} onPress={() => run(() => respondTeammate(r.id, false))} />
    </>)}
    {!r.incoming && (r.status === 'pending' || r.status === 'accepted') &&
      <Button label="Withdraw request" variant="ghost" disabled={busy} onPress={() => setWithdrawing(true)} />}
  </TeamCard>;
}
