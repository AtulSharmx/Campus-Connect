import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';

import { AppText } from '@/components/AppText';
import { ErrorState } from '@/components/ErrorState';
import { NoticeImage } from '@/components/NoticeImage';
import { Skeleton } from '@/components/Skeleton';
import { AdminPage, Badge, Panel } from '@/features/admin/AdminUI';
import { NoticeForm } from '@/features/admin/NoticeForm';
import { useLoader } from '@/lib/useLoader';
import { loadAdminNotice } from '@/services/adminService';

export default function AdminNoticeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, loading, error, retry } = useLoader(useCallback(() => loadAdminNotice(id), [id]));
  return (
    <AdminPage narrow title="Edit notice" description="Review the attachment and update the content. Approval status is preserved." crumbs={[{ label: 'Notices', href: '/admin/notices' }]}>
      {loading ? <Skeleton height={240} /> : error ? <ErrorState message={error} onRetry={retry} /> : !data ? <Panel><AppText>This notice is no longer available.</AppText></Panel> : (
        <>
          <Panel title={data.title} actions={<Badge label={data.status === 'approved' ? 'Live' : data.status === 'pending' ? 'Waiting for approval' : 'Rejected'} />}>
            <AppText selectable>{data.body}</AppText>
            {!!data.image_url && <NoticeImage key={data.image_url} uri={data.image_url} title={data.title} />}
          </Panel>
          <Panel title="Notice details"><NoticeForm key={data.id} mode="university" initialNotice={data} onDone={() => router.back()} /></Panel>
        </>
      )}
    </AdminPage>
  );
}
