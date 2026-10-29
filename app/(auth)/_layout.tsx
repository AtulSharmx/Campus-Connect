import { Stack } from 'expo-router';

import { colors } from '@/theme';

// Open on login when the auth group is entered (e.g. after logout).
export const unstable_settings = { initialRouteName: 'login' };

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: 'slide_from_right' }}
    />
  );
}
