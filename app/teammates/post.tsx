import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback } from 'react';
import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { Skeleton } from '@/components/Skeleton';
import { TeammatePostForm } from '@/features/teammates/TeammatePostForm';
import { useLoader } from '@/lib/useLoader';
import { loadTeammate } from '@/services/teammateService';

export default function TeammatePostScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = useCallback(() => id ? loadTeammate(id) : Promise.resolve(null), [id]);
  const { data, loading, error, retry } = useLoader(load);
  return <FormScreen title={id ? 'Edit your post' : 'Find your people'} back={{ label: 'Find teammates', fallback: '/teammates' as Href }}>
    {loading ? <Skeleton height={180} /> : error ? <ErrorState message={error} onRetry={retry} /> : id && (!data || !data.is_mine) ? <ErrorState message="You can only edit your own post." onRetry={retry} /> :
      <TeammatePostForm key={id ?? 'new'} initial={data ?? undefined} onDone={postId => router.replace({ pathname: '/teammates/[id]', params: { id: postId } })} />}
  </FormScreen>;
}
