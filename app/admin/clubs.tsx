import { router, type Href } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { NavRow } from '@/components/NavRow';
import { Skeleton } from '@/components/Skeleton';
import { statusLabel } from '@/components/StatusDot';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadAdminClubs } from '@/services/adminService';
import { colors, radius } from '@/theme';

const openClub = (id: string) => router.push(`/admin/club/${id}` as Href);

export default function AdminClubsScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadAdminClubs);
  useReloadOnFocus(reload);

  return (
    <FormScreen
      title="Clubs"
      subtitle={data ? `${data.length} clubs, ${data.filter((c) => c.is_published).length} published` : undefined}
      back={{ label: 'Admin', fallback: '/admin' as Href }}
      refreshing={refreshing}
      onRefresh={refresh}
      footer={<Button label="Add a club" onPress={() => openClub('new')} />}>
      {loading ? (
        [0, 1, 2, 3].map((i) => <Skeleton key={i} height={64} round={radius.lg} />)
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !data?.length ? (
        <AppText color={colors.textMuted}>No clubs yet.</AppText>
      ) : (
        data.map((c) => (
          <NavRow
            key={c.id}
            title={c.name}
            subtitle={`${c.is_published ? 'Published' : 'Hidden'}, ${statusLabel[c.recruitment_status]}${c.data_label === 'confirmed_by_president' ? ', confirmed' : ''}`}
            muted={!c.is_published}
            onPress={() => openClub(c.id)}
          />
        ))
      )}
    </FormScreen>
  );
}
