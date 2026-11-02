import { router, type Href } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { NavRow } from '@/components/NavRow';
import { Skeleton } from '@/components/Skeleton';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadAdminPlaces } from '@/services/adminService';
import { placeAddress, placeIcon } from '@/services/placeService';
import { colors, radius } from '@/theme';

const openPlace = (id: string) => router.push(`/admin/place/${id}` as Href);

export default function AdminPlacesScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadAdminPlaces);
  useReloadOnFocus(reload);

  return (
    <FormScreen
      title="Places"
      subtitle="Add a place only after someone from the team has checked it in person."
      back={{ label: 'Admin', fallback: '/admin' as Href }}
      refreshing={refreshing}
      onRefresh={refresh}
      footer={<Button label="Add a place" onPress={() => openPlace('new')} />}>
      {loading ? (
        [0, 1, 2].map((i) => <Skeleton key={i} height={64} round={radius.lg} />)
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !data?.length ? (
        <AppText color={colors.textMuted}>No places yet.</AppText>
      ) : (
        data.map((p) => (
          <NavRow
            key={p.id}
            icon={placeIcon(p.category)}
            title={p.name}
            subtitle={`${p.category}${placeAddress(p) ? `, ${placeAddress(p)}` : ''}${p.is_published ? '' : ', hidden'}`}
            muted={!p.is_published}
            onPress={() => openPlace(p.id)}
          />
        ))
      )}
    </FormScreen>
  );
}
