import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ErrorState } from '@/components/ErrorState';
import { InlineNotice } from '@/components/InlineNotice';
import { statusLabel } from '@/components/StatusDot';
import {
  AdminButton, AdminPage, Badge, Cell, EmptyState, LoadingRows, Panel, Row, SearchBox, Table, Tabs, Toolbar, type Column,
} from '@/features/admin/AdminUI';
import { relativeDay, shortDate } from '@/lib/dates';
import { friendlyError, useLoader } from '@/lib/useLoader';
import { loadQueue, reviewClubEdit, reviewNotice, type QueueEdit, type QueueNotice } from '@/services/adminService';
import type { RecruitmentStatus } from '@/types/database';
import { colors, radius, space } from '@/theme';

const FIELD_LABELS: Record<string, string> = {
  recruitment_status: 'Recruitment status',
  what_you_do: 'What members do',
  time_commitment: 'Time needed',
  eligibility: 'Who can join',
  selection_process: 'How selection works',
  recruitment_note: 'When they recruit',
  recruitment_last_date: 'Last date to apply',
  instagram_url: 'Instagram link',
  register_url: 'Registration link',
  place_id: 'Place',
};

function show(field: string, v: unknown): string {
  if (v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length)) return 'Not set';
  if (field === 'recruitment_status') return statusLabel[v as RecruitmentStatus] ?? String(v);
  if (field === 'place_id') return 'Changed';
  if (Array.isArray(v)) return v.join('; ');
  return String(v);
}

type Target = { kind: 'notice' | 'edit'; id: string; title: string };
type TabKey = 'notices' | 'edits';

const NOTICE_COLS: Column[] = [
  { label: 'Notice', flex: 3 },
  { label: 'From', flex: 1.2 },
  { label: 'Event', width: 130 },
  { label: 'Sent', width: 110 },
  { label: 'Actions', width: 92, align: 'right' },
];
const EDIT_COLS: Column[] = [
  { label: 'Club', flex: 1.2 },
  { label: 'Changes', flex: 3.5 },
  { label: 'Sent', width: 110 },
  { label: 'Actions', width: 92, align: 'right' },
];

const has = (q: string, ...parts: (string | null | undefined)[]) => parts.some((p) => p?.toLowerCase().includes(q));

export default function QueueScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadQueue);
  const [rejecting, setRejecting] = useState<Target | null>(null);
  const [reason, setReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [picked, setPicked] = useState<TabKey | null>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  const act = async (t: Target, approve: boolean, why?: string) => {
    setBusyId(t.id);
    setActionError(null);
    try {
      if (t.kind === 'notice') await reviewNotice(t.id, approve, why);
      else await reviewClubEdit(t.id, approve, why);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setRejecting(null);
      setReason('');
      await reload();
    } catch (e) {
      setActionError(friendlyError(e));
    } finally {
      setBusyId(null);
    }
  };

  const notices = data?.notices ?? [];
  const edits = data?.edits ?? [];
  // Open on the tab that has work if the admin has not picked one.
  const tab: TabKey = picked ?? (!notices.length && edits.length ? 'edits' : 'notices');
  const q = query.trim().toLowerCase();
  const shownNotices = q ? notices.filter((n) => has(q, n.title, n.body, n.source)) : notices;
  const shownEdits = q ? edits.filter((e) => has(q, e.clubName, ...Object.keys(e.changes).map((f) => FIELD_LABELS[f] ?? f))) : edits;
  const empty = data && !notices.length && !edits.length;

  const actions = (t: Target) => (
    <View style={styles.rowActions}>
      <AdminButton iconOnly icon="x" variant="danger" label={`Reject ${t.title}`} onPress={() => setRejecting(t)} disabled={busyId === t.id} />
      <AdminButton iconOnly icon="check" variant="primary" label={`Approve ${t.title}`} onPress={() => act(t, true)} loading={busyId === t.id} />
    </View>
  );

  const noMatch = q
    ? <EmptyState icon="search" title="No matches" text="Try a different search." />
    : <EmptyState icon="check-circle" title="Nothing waiting here" />;

  return (
    <AdminPage
      title="Approvals"
      description="Club notices and club detail changes waiting for the team."
      crumbs={[{ label: 'Dashboard', href: '/admin' }]}
      refreshing={refreshing}
      onRefresh={refresh}>
      {!!actionError && <InlineNotice tone="error" text={actionError} />}

      {error && !data ? (
        <ErrorState message={error} onRetry={retry} />
      ) : (
        <Panel flush>
          <View style={styles.toolbar}>
            <Toolbar>
              <Tabs
                value={tab}
                onChange={(k) => { setPicked(k); setOpen(null); }}
                items={[
                  { key: 'notices', label: 'Notices', count: data ? notices.length : undefined },
                  { key: 'edits', label: 'Club changes', count: data ? edits.length : undefined },
                ]}
              />
              <SearchBox value={query} onChange={setQuery} placeholder={tab === 'notices' ? 'Search notices' : 'Search clubs or fields'} />
            </Toolbar>
          </View>

          {loading ? (
            <LoadingRows />
          ) : empty ? (
            <EmptyState icon="check-circle" title="All caught up" text="Nothing is waiting for approval." />
          ) : tab === 'notices' ? (
            <Table columns={NOTICE_COLS} empty={noMatch}>
              {shownNotices.map((n) => (
                <NoticeRow key={n.id} n={n} open={open === n.id} onToggle={() => setOpen(open === n.id ? null : n.id)}
                  actions={actions({ kind: 'notice', id: n.id, title: n.title })} />
              ))}
            </Table>
          ) : (
            <>
              <Table columns={EDIT_COLS} empty={noMatch}>
                {shownEdits.map((e) => (
                  <EditRow key={e.id} e={e} actions={actions({ kind: 'edit', id: e.id, title: e.clubName })} />
                ))}
              </Table>
              <View style={styles.footnote}>
                <Feather name="info" size={14} color={colors.textMuted} />
                <AppText variant="caption" color={colors.textMuted}>Approving also marks the club as confirmed by its president, dated today.</AppText>
              </View>
            </>
          )}
        </Panel>
      )}

      <ConfirmDialog
        visible={!!rejecting}
        title="Reject this?"
        message={`"${rejecting?.title ?? ''}" will not be published. The club head will see your reason.`}
        confirmLabel="Reject"
        destructive
        busy={!!rejecting && busyId === rejecting.id}
        input={{ placeholder: 'Short reason (optional)', value: reason, onChange: setReason }}
        onCancel={() => { setRejecting(null); setReason(''); }}
        onConfirm={() => rejecting && act(rejecting, false, reason)}
      />
    </AdminPage>
  );
}

function NoticeRow({ n, open, onToggle, actions }: { n: QueueNotice; open: boolean; onToggle: () => void; actions: React.ReactNode }) {
  const [c0, c1, c2, c3, c4] = NOTICE_COLS;
  return (
    <Row>
      {/* The row's main area expands the notice; the action buttons stay outside it so a
          button is never rendered inside another button on the web. */}
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={`${n.title}. ${open ? 'Hide' : 'Show'} full notice`}
        style={({ hovered }) => [styles.summary, hovered && styles.summaryHover]}>
        <Cell {...c0}>
          <View style={styles.stack}>
            <AppText variant="smallMedium" numberOfLines={open ? undefined : 1}>{n.title}</AppText>
            <AppText variant="small" color={colors.textMuted} numberOfLines={open ? undefined : 2}>{n.body}</AppText>
            {open && n.image_url && <Image source={n.image_url} style={styles.image} contentFit="cover" />}
            {!open && n.image_url && <AppText variant="caption" color={colors.textFaint}>Has an image. Click to see it.</AppText>}
          </View>
        </Cell>
        <Cell {...c1}><Badge label={n.source} /></Cell>
        <Cell {...c2}>
          {n.event_date ? <Badge label={relativeDay(n.event_date)} tone="info" /> : <AppText variant="small" color={colors.textFaint}>None</AppText>}
        </Cell>
        <Cell {...c3}><AppText variant="small" color={colors.textMuted}>{shortDate(n.created_at)}</AppText></Cell>
      </Pressable>
      <Cell {...c4}>{actions}</Cell>
    </Row>
  );
}

function EditRow({ e, actions }: { e: QueueEdit; actions: React.ReactNode }) {
  const [c0, c1, c2, c3] = EDIT_COLS;
  const fields = Object.entries(e.changes);
  return (
    <Row>
      <Cell {...c0}>
        <View style={styles.stack}>
          <AppText variant="smallMedium" numberOfLines={1}>{e.clubName}</AppText>
          <AppText variant="caption" color={colors.textMuted}>{fields.length} {fields.length === 1 ? 'field' : 'fields'}</AppText>
        </View>
      </Cell>
      <Cell {...c1}>
        <View style={styles.changes}>
          {fields.map(([field, next]) => (
            <View key={field} style={styles.change}>
              <AppText variant="caption" color={colors.textMuted} style={styles.field} numberOfLines={1}>{FIELD_LABELS[field] ?? field}</AppText>
              <AppText variant="small" color={colors.textMuted} style={[styles.value, styles.strike]}>
                {show(field, e.current ? (e.current as Record<string, unknown>)[field] : null)}
              </AppText>
              <Feather name="arrow-right" size={13} color={colors.textFaint} style={styles.arrow} />
              <AppText variant="smallMedium" color={colors.successText} style={styles.value}>{show(field, next)}</AppText>
            </View>
          ))}
        </View>
      </Cell>
      <Cell {...c2}><AppText variant="small" color={colors.textMuted}>{shortDate(e.created_at)}</AppText></Cell>
      <Cell {...c3}>{actions}</Cell>
    </Row>
  );
}

const styles = StyleSheet.create({
  toolbar: { paddingHorizontal: space.lg - 4, paddingVertical: space.md - 4, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowActions: { flexDirection: 'row', gap: space.xs + 2 },
  summary: { flex: 1, flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', minWidth: 0 },
  summaryHover: { backgroundColor: colors.rowHover },
  stack: { gap: 2 },
  image: { width: '100%', maxWidth: 360, aspectRatio: 16 / 10, borderRadius: radius.sm, marginTop: space.xs },
  changes: { gap: space.xs + 2 },
  change: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  field: { width: 140, paddingTop: 2 },
  value: { flex: 1, minWidth: 0 },
  arrow: { paddingTop: 3 },
  strike: { textDecorationLine: 'line-through' },
  footnote: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, paddingHorizontal: space.lg - 4, paddingVertical: space.sm + 2 },
});
