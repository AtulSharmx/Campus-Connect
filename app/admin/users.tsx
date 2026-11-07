import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ErrorState } from '@/components/ErrorState';
import { InlineNotice } from '@/components/InlineNotice';
import { SelectField } from '@/components/SelectField';
import {
  AdminPage, Badge, Cell, EmptyState, LoadingRows, Panel, Row, SearchBox, Table, Tabs, Toolbar, type Column, type Tone,
} from '@/features/admin/AdminUI';
import { useAuth } from '@/features/auth/AuthProvider';
import { yearLabel } from '@/features/auth/options';
import { friendlyError, useLoader } from '@/lib/useLoader';
import { loadUsers, setUserRole } from '@/services/adminService';
import type { UserRole } from '@/types/database';
import { colors, space } from '@/theme';

const ROLES: { value: UserRole; label: string; tone: Tone }[] = [
  { value: 'student', label: 'Student', tone: 'neutral' },
  { value: 'club_head', label: 'Club head', tone: 'info' },
  { value: 'admin', label: 'Admin', tone: 'warning' },
];
const role = (r: UserRole) => ROLES.find((x) => x.value === r)!;

const COLS = {
  name: { label: 'Name', flex: 2.5 },
  course: { label: 'Course', flex: 2 },
  year: { label: 'Year', width: 110 },
  role: { label: 'Role', width: 120 },
  change: { label: 'Change role', width: 200 },
} satisfies Record<string, Column>;

type Filter = 'all' | UserRole;

// Shows only name, course, year and role. Phone and registration numbers are never sent to this screen.
export default function UsersScreen() {
  const { profile } = useAuth();
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadUsers);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [pending, setPending] = useState<{ id: string; name: string; role: UserRole } | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data ?? []).filter((u) => (filter === 'all' || u.role === filter) && (!q || `${u.full_name} ${u.course}`.toLowerCase().includes(q)));
  }, [data, query, filter]);
  const count = (r: Filter) => data?.filter((u) => r === 'all' || u.role === r).length;

  const confirm = async () => {
    if (!pending) return;
    setBusy(true);
    setActionError(null);
    try {
      await setUserRole(pending.id, pending.role);
      setPending(null);
      await reload();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : friendlyError(e));
      setPending(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminPage
      title="Users"
      description="Names, courses and roles. Phone and registration numbers are never shown here. To link a club head to a club, open the club."
      refreshing={refreshing}
      onRefresh={refresh}>
      {!!actionError && <InlineNotice tone="error" text={actionError} />}
      <Panel flush>
        <View style={styles.toolbar}>
          <Toolbar>
            <SearchBox value={query} onChange={setQuery} placeholder="Search by name or course" />
            <Tabs<Filter>
              value={filter}
              onChange={setFilter}
              items={[{ key: 'all', label: 'All', count: count('all') }, ...ROLES.map((r) => ({ key: r.value, label: r.label, count: count(r.value) }))]}
            />
          </Toolbar>
        </View>
        {loading ? (
          <LoadingRows />
        ) : error ? (
          <View style={styles.pad}><ErrorState message={error} onRetry={retry} /></View>
        ) : (
          <Table columns={Object.values(COLS)} empty={<EmptyState icon="user" title="No users match" text="Try another name or role." />}>
            {shown.map((u) => {
              const r = role(u.role);
              const me = u.id === profile?.id;
              return (
                <Row key={u.id} accessibilityLabel={`${u.full_name}, ${u.course}, ${r.label}`}>
                  <Cell {...COLS.name}>
                    <View style={styles.name}>
                      <View style={styles.avatar}><AppText variant="caption" color={colors.navy}>{u.full_name.trim()[0]?.toUpperCase()}</AppText></View>
                      <AppText variant="smallMedium" numberOfLines={1} style={styles.flex}>{u.full_name}{me ? ' (you)' : ''}</AppText>
                    </View>
                  </Cell>
                  <Cell {...COLS.course}><AppText variant="small" color={colors.textMuted} numberOfLines={1}>{u.course}</AppText></Cell>
                  <Cell {...COLS.year}><AppText variant="small" color={colors.textMuted}>{u.role === 'admin' ? '—' : yearLabel(u.course, u.year)}</AppText></Cell>
                  <Cell {...COLS.role}><Badge label={r.label} tone={r.tone} /></Cell>
                  <Cell {...COLS.change}>
                    {me ? (
                      <AppText variant="caption" color={colors.textFaint}>You cannot change your own role.</AppText>
                    ) : (
                      <SelectField
                        label=""
                        title={`Role for ${u.full_name}`}
                        value={u.role}
                        options={ROLES.map(({ value, label }) => ({ value, label }))}
                        onChange={(next) => next && next !== u.role && setPending({ id: u.id, name: u.full_name, role: next })}
                      />
                    )}
                  </Cell>
                </Row>
              );
            })}
          </Table>
        )}
      </Panel>
      <ConfirmDialog
        visible={!!pending}
        title="Change role?"
        message={pending ? `${pending.name} will become ${role(pending.role).label.toLowerCase()}.${pending.role === 'admin' ? ' Admins can change everything in the app.' : ''}` : ''}
        confirmLabel="Change role"
        busy={busy}
        onCancel={() => setPending(null)}
        onConfirm={confirm}
      />
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  toolbar: { padding: space.md - 4, borderBottomWidth: 1, borderBottomColor: colors.border },
  pad: { padding: space.lg - 4 },
  name: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2 },
  avatar: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint },
});
