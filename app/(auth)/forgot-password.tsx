import { router } from 'expo-router';

import { AppText } from '@/components/AppText';
import { AuthHeader } from '@/components/AuthHeader';
import { Button } from '@/components/Button';
import { InlineNotice } from '@/components/InlineNotice';
import { Screen } from '@/components/Screen';
import { SUPPORT_CONTACT } from '@/lib/config';
import { colors } from '@/theme';

// A self-service reset needs a real OTP checked on the server. With the pilot test code
// (123456) anyone could reset anyone's password, so in the pilot the team resets it.
// See README > Decisions > Forgot password.
export default function ForgotPasswordScreen() {
  return (
    <Screen scroll>
      <AuthHeader back title="Reset your password" />
      <InlineNotice tone="info" text="During the pilot, passwords are reset by the Campus Connect team." />
      <AppText>
        Contact the Campus Connect team with your full name and registration number. We will set a temporary
        password, which you can change from Me after logging in.
      </AppText>
      {!!SUPPORT_CONTACT && <AppText variant="bodyMedium">{SUPPORT_CONTACT}</AppText>}
      <AppText variant="small" color={colors.textMuted}>
        Self-service reset by SMS code will be added once real SMS is set up.
      </AppText>
      <Button variant="secondary" label="Back to login" onPress={() => router.back()} />
    </Screen>
  );
}
