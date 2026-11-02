import { router } from 'expo-router';

import { FormScreen } from '@/components/FormScreen';
import { NoticeForm } from '@/features/admin/NoticeForm';

export default function NewUniversityNoticeScreen() {
  return (
    <FormScreen title="New university notice" subtitle="Published straight away for every student." back={{ label: 'Notices', fallback: '/me' }}>
      <NoticeForm mode="university" onDone={() => router.back()} />
    </FormScreen>
  );
}
