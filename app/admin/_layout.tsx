import { Stack } from 'expo-router';

import { AdminShell } from '@/features/admin/AdminUI';
import { colors } from '@/theme';

// Every admin page sits inside the same shell: sidebar on the left, the page on the right.
export default function Layout() {
  return (
    <AdminShell>
      <Stack screenOptions={{ headerShown: false, animation: 'none', contentStyle: { backgroundColor: colors.adminCanvas } }} />
    </AdminShell>
  );
}
