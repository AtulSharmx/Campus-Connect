import { router } from 'expo-router';

import { AdminPage, Panel } from '@/features/admin/AdminUI';
import { NoticeForm } from '@/features/admin/NoticeForm';

export default function NewUniversityNoticeScreen() {
  return (
    <AdminPage
      narrow
      title="New university notice"
      description="Published straight away for every student."
      crumbs={[{ label: 'Notices', href: '/admin/notices' }]}>
      <Panel>
        <NoticeForm mode="university" onDone={() => router.back()} />
      </Panel>
    </AdminPage>
  );
}
