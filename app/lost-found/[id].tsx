import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { InlineNotice } from '@/components/InlineNotice';
import { Skeleton } from '@/components/Skeleton';
import { TextField } from '@/components/TextField';
import { scrub } from '@/features/ask/askText';
import { shortDate, timeAgo } from '@/lib/dates';
import { friendlyError, useLoader } from '@/lib/useLoader';
import {
  claimLostFound, closeLostFound, communityError, HANDOVER_PLACE, lfCategory, loadClaims, loadLostFound, loadMatch, reportLostFound, respondClaim,
} from '@/services/communityService';
import { colors, radius, space } from '@/theme';

async function loadDetail(id: string) {
  const item = (await loadLostFound()).find((i) => i.id === id) ?? null;
  if (!item) return null;
  const [claims, match] = await Promise.all([
    item.is_mine ? loadClaims(id) : Promise.resolve([]),
    !item.is_mine && item.my_claim === 'accepted' ? loadMatch(id) : Promise.resolve(null),
  ]);
  return { item, claims, match };
}

export default function LostFoundItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, retry, reload } = useLoader(useCallback(() => loadDetail(id), [id]));
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null);
  const [confirm, setConfirm] = useState<'close' | 'report' | null>(null);

  const run = async (fn: () => Promise<void>, done: string) => {
    setBusy(true);
    setNotice(null);
    try {
      await fn();
      setNotice({ tone: 'info', text: done });
      await reload();
    } catch (e) {
      setNotice({ tone: 'error', text: communityError(e, friendlyError(e)) });
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const item = data?.item;
  const lost = item?.kind === 'lost';
  const claimLabel = lost ? 'I found it' : 'This is mine';

  return (
    <FormScreen title={item?.title ?? 'Lost & Found'} back={{ label: 'Lost & Found', fallback: '/lost-found' as Href }}>
      {loading ? (
        <Skeleton height={200} round={radius.lg} />
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !item ? (
        <AppText color={colors.textMuted}>This post is closed or no longer available.</AppText>
      ) : (
        <>
          {notice && <InlineNotice tone={notice.tone} text={notice.text} />}
          <View style={styles.meta}>
            <View style={[styles.kind, lost ? styles.kindLost : styles.kindFound]}>
              <AppText variant="smallMedium" color={lost ? colors.danger : colors.successText}>{lost ? 'Lost' : 'Found'}</AppText>
            </View>
            <AppText variant="small" color={colors.textMuted}>{lfCategory(item.category).label} · posted {timeAgo(item.created_at)} by {item.is_mine ? 'you' : item.poster}</AppText>
          </View>
          {!!item.photo_url && <Image source={item.photo_url} style={styles.photo} contentFit="cover" transition={200} accessibilityLabel={`Photo of ${item.title}`} />}
          <View style={styles.card}>
            {!!item.details && <AppText>{item.details}</AppText>}
            <Fact icon="map-pin" text={item.place_text ?? 'Place not given'} />
            <Fact icon="calendar" text={`${lost ? 'Lost' : 'Found'} on ${shortDate(item.happened_on)}`} />
          </View>

          {item.is_mine ? (
            <>
              <AppText variant="heading" style={styles.section}>Replies</AppText>
              {!data.claims.length && (
                <AppText color={colors.textMuted}>No replies yet. Check back later; students who {lost ? 'find it' : 'own it'} can reply here.</AppText>
              )}
              {data.claims.map((c) => (
                <View key={c.id} style={styles.card}>
                  <AppText variant="bodyMedium">{c.name} · <AppText variant="small" color={colors.textMuted}>{timeAgo(c.created_at)}</AppText></AppText>
                  {!!c.message && <AppText color={colors.textMuted}>{c.message}</AppText>}
                  {c.status === 'pending' ? (
                    <View style={styles.row}>
                      <View style={styles.flex}><Button variant="secondary" label="Not them" disabled={busy} onPress={() => run(() => respondClaim(c.id, false), 'Declined.')} /></View>
                      <View style={styles.flex}><Button label="Accept" loading={busy} onPress={() => run(() => respondClaim(c.id, true), `Accepted. Meet ${c.name} at ${HANDOVER_PLACE}.`)} /></View>
                    </View>
                  ) : (
                    <AppText variant="small" color={c.status === 'accepted' ? colors.successText : colors.textMuted}>
                      {c.status === 'accepted' ? `Accepted. Meet ${c.name} at ${HANDOVER_PLACE}.` : 'Declined.'}
                    </AppText>
                  )}
                </View>
              ))}
              {item.status === 'open' && <Button variant="secondary" label={lost ? 'I got it back, close this post' : 'Returned, close this post'} onPress={() => setConfirm('close')} />}
            </>
          ) : item.my_claim === 'accepted' ? (
            <InlineNotice text={`${data.match ?? 'The poster'} accepted. Meet at ${HANDOVER_PLACE}. Check the item together before you hand it over.`} />
          ) : item.my_claim ? (
            <InlineNotice text={item.my_claim === 'pending' ? `Sent. ${item.poster} will see your reply.` : `${item.poster} said it is not a match.`} />
          ) : item.status === 'open' ? (
            <View style={styles.claim}>
              <AppText variant="heading">{claimLabel}?</AppText>
              <AppText variant="small" color={colors.textMuted}>
                {lost ? 'Tell them where it is now.' : 'Describe one detail only the owner would know.'} You meet in person at {HANDOVER_PLACE}. Your phone number is never shared.
              </AppText>
              <TextField
                label="Short note (optional)"
                value={message}
                onChangeText={setMessage}
                placeholder={lost ? 'It was at the E Block library desk' : 'It has a red sticker on the cap'}
                maxLength={200}
                multiline
                hint="Numbers and emails are removed before it is sent."
              />
              <Button label={claimLabel} loading={busy} onPress={() => run(() => claimLostFound(item.id, scrub(message).slice(0, 200)), 'Sent.')} />
            </View>
          ) : null}

          {!item.is_mine && item.status === 'open' && (
            <Pressable onPress={() => setConfirm('report')} accessibilityRole="button" style={styles.report} hitSlop={8}>
              <Feather name="flag" size={14} color={colors.textMuted} />
              <AppText variant="smallMedium" color={colors.textMuted}>Report this post</AppText>
            </Pressable>
          )}

          <ConfirmDialog
            visible={!!confirm}
            title={confirm === 'close' ? 'Close this post?' : 'Report this post?'}
            message={confirm === 'close' ? 'It leaves the Lost & Found list.' : 'Report posts that are fake, rude or share personal details. The team will look at it.'}
            confirmLabel={confirm === 'close' ? 'Close post' : 'Report'}
            destructive={confirm === 'report'}
            busy={busy}
            onCancel={() => setConfirm(null)}
            onConfirm={() =>
              confirm === 'close'
                ? run(async () => { await closeLostFound(item.id); router.back(); }, 'Closed.')
                : run(() => reportLostFound(item.id), 'Thanks. The team will look at it.')
            }
          />
        </>
      )}
    </FormScreen>
  );
}

function Fact({ icon, text }: { icon: 'map-pin' | 'calendar'; text: string }) {
  return (
    <View style={styles.fact}>
      <Feather name={icon} size={15} color={colors.textMuted} />
      <AppText variant="small" color={colors.textMuted}>{text}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  section: { marginTop: space.sm },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
  kind: { paddingHorizontal: space.sm + 2, paddingVertical: 2, borderRadius: radius.pill },
  kindLost: { backgroundColor: colors.dangerTint },
  kindFound: { backgroundColor: colors.successTint },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.lg, backgroundColor: colors.skeleton },
  card: { gap: space.sm, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  fact: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  row: { flexDirection: 'row', gap: space.sm },
  claim: { gap: space.sm + 2, marginTop: space.sm },
  report: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', paddingVertical: space.md },
});
