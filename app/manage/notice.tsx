import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';

import { ErrorState } from '@/components/ErrorState';
import { FormScreen } from '@/components/FormScreen';
import { Skeleton } from '@/components/Skeleton';
import { NoticeForm } from '@/features/admin/NoticeForm';
import { useLoader } from '@/lib/useLoader';
import { loadMyClub, loadMyClubNotice } from '@/services/portalService';

export default function ClubNoticeScreen() {
  const { id, noticeId } = useLocalSearchParams<{ id?: string; noticeId?: string }>();
  const load = useCallback(async () => ({ club: await loadMyClub(), notice: noticeId ? await loadMyClubNotice(noticeId) : null }), [noticeId]);
  const { data, error, loading, retry } = useLoader(load);
  return (
    <FormScreen title={noticeId ? 'Edit notice or event' : 'New notice or event'} subtitle="Publish immediately. You can edit or delete your post anytime." back={{ label: 'My club', fallback: '/manage' }}>
      {loading ? <Skeleton height={180} /> : error ? <ErrorState message={error} onRetry={retry} />
        : !data?.club || (id && id !== data.club.id) || (noticeId && !data.notice)
          ? <ErrorState message="This notice or club is unavailable." onRetry={retry} />
          : <NoticeForm mode="club" clubId={data.club.id} initialNotice={data.notice ?? undefined} onDone={() => router.replace('/manage/submissions')} />}
    </FormScreen>
  );
}
