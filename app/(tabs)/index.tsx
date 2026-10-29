import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { useAuth } from '@/features/auth/AuthProvider';
import { firstName } from '@/features/auth/validation';
import { colors } from '@/theme';

export default function HomeScreen() {
  const { profile } = useAuth();
  return (
    <Screen>
      <AppText variant="title" accessibilityRole="header">
        {profile ? `Hi, ${firstName(profile.full_name)}` : 'Hi'}
      </AppText>
      <AppText color={colors.textMuted}>Home sections arrive in stage 2.</AppText>
    </Screen>
  );
}
