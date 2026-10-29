import { AppText } from './AppText';
import { Screen } from './Screen';
import { colors } from '@/theme';

// Temporary tab body until the feature's stage is built. Delete when the stage lands.
export function ComingInStage({ title, note }: { title: string; note: string }) {
  return (
    <Screen>
      <AppText variant="title" accessibilityRole="header">{title}</AppText>
      <AppText color={colors.textMuted}>{note}</AppText>
    </Screen>
  );
}
