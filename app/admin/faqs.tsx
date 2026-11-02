import { router, type Href } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { NavRow } from '@/components/NavRow';
import { Skeleton } from '@/components/Skeleton';
import { useLoader, useReloadOnFocus } from '@/lib/useLoader';
import { loadFaqs } from '@/services/adminService';
import { colors, radius } from '@/theme';

const openFaq = (id: string) => router.push(`/admin/faq/${id}` as Href);

export default function AdminFaqsScreen() {
  const { data, error, loading, refreshing, refresh, retry, reload } = useLoader(loadFaqs);
  useReloadOnFocus(reload);

  return (
    <FormScreen
      title="Ask Me answers"
      subtitle="Ask Me only answers from these cards. Write answers you have checked."
      back={{ label: 'Admin', fallback: '/admin' as Href }}
      refreshing={refreshing}
      onRefresh={refresh}
      footer={<Button label="Add an answer" onPress={() => openFaq('new')} />}>
      {loading ? (
        [0, 1, 2].map((i) => <Skeleton key={i} height={64} round={radius.lg} />)
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !data?.length ? (
        <AppText color={colors.textMuted}>No answers yet.</AppText>
      ) : (
        data.map((f) => (
          <NavRow
            key={f.id}
            icon={f.is_most_asked ? 'star' : 'message-circle'}
            title={f.question_en}
            subtitle={`${f.category}${f.is_published ? '' : f.is_sample ? ', sample' : ', hidden'}${f.is_most_asked ? ', most asked' : ''}`}
            muted={!f.is_published}
            onPress={() => openFaq(f.id)}
          />
        ))
      )}
    </FormScreen>
  );
}
