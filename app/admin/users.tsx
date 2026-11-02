import type { Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { InlineNotice } from '@/components/InlineNotice';
import { SelectField } from '@/components/SelectField';
import { Skeleton } from '@/components/Skeleton';
import { useAuth } from '@/features/auth/AuthProvider';
import { yearLabel } from '@/features/auth/options';
import { friendlyError, useLoader } from '@/lib/useLoader';
import { loadUsers, setUserRole } from '@/services/adminService';
import type { UserRole } from '@/types/database';
import { colors, radius, space, type as typeScale } from '@/theme';

const ROLES: { value: UserRole; label: string }[] = [
  { value: 'student', label: 'Student' },
  { value: 'club_head', label: 'Club head' },
  { value: 'admin', label: 'Admin' },
];
const roleName = (r: UserRole) => ROLES.find((x) => x.value === r)!.label;

// Shows only name, course, year and role. Phone and registration numbers are never sent to this screen.
export default function UsersScreen() {
  const { profile } = useAuth();
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadUsers);
  const [query, setQuery] = useState('');
  const [pending, setPending] = useState<{ id: string; name: string; role: UserRole } | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data ?? []).filter((u) => !q || `${u.full_name} ${u.course}`.toLowerCase().includes(q));
  }, [data, query]);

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
    <FormScreen
      title="Users"
      subtitle={data ? `${data.length} accounts` : undefined}
      back={{ label: 'Admin', fallback: '/admin' as Href }}
      refreshing={refreshing}
      onRefresh={refresh}>
      {!!actionError && <InlineNotice tone="error" text={actionError} />}
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search by name or course"
        placeholderTextColor={colors.textFaint}
        accessibilityLabel="Search users"
        style={styles.search}
      />
      <InlineNotice text="To make someone a club head for a specific club, use Clubs, then 'Link as club head'." />
      {loading ? (
        [0, 1, 2].map((i) => <Skeleton key={i} height={110} round={radius.lg} />)
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : (
        shown.map((u) => (
          <View key={u.id} style={styles.card}>
            <AppText variant="bodyMedium">{u.full_name}{u.id === profile?.id ? ' (you)' : ''}</AppText>
            <AppText variant="small" color={colors.textMuted}>{u.course}, {yearLabel(u.course, u.year)}</AppText>
            {u.id === profile?.id ? (
              <AppText variant="small" color={colors.textMuted}>Role: {roleName(u.role)}. You cannot change your own role.</AppText>
            ) : (
              <SelectField
                label="Role"
                value={u.role}
                options={ROLES}
                onChange={(r) => r && r !== u.role && setPending({ id: u.id, name: u.full_name, role: r })}
              />
            )}
          </View>
        ))
      )}
      <ConfirmDialog
        visible={!!pending}
        title="Change role?"
        message={pending ? `${pending.name} will become ${roleName(pending.role).toLowerCase()}.${pending.role === 'admin' ? ' Admins can change everything in the app.' : ''}` : ''}
        confirmLabel="Change role"
        busy={busy}
        onCancel={() => setPending(null)}
        onConfirm={confirm}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  search: { ...typeScale.body, color: colors.text, minHeight: 48, paddingHorizontal: space.md - 2, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  card: { gap: space.xs + 2, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
});
