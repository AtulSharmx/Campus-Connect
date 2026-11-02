import { router, useLocalSearchParams } from 'expo-router';

import { FormScreen } from '@/components/FormScreen';
import { NoticeForm } from '@/features/admin/NoticeForm';

export default function ClubNoticeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <FormScreen title="New notice or event" subtitle="Students see it once an admin approves it." back={{ label: 'My club', fallback: '/me' }}>
      <NoticeForm mode="club" clubId={id} onDone={() => router.back()} />
    </FormScreen>
  );
}
