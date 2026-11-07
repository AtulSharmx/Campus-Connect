import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Monogram } from '@/components/Monogram';
import { PressableScale } from '@/components/PressableScale';
import { Skeleton } from '@/components/Skeleton';
import { StatusPill } from '@/components/StatusDot';
import { isSparse } from '@/services/clubService';
import type { ClubPublic } from '@/types/database';
import { colors, radius, space } from '@/theme';

type Props = { club: ClubPublic; following: boolean; onPress: () => void };

export function ClubRow({ club, following, onPress }: Props) {
  const sparse = isSparse(club);
  const confirmed = club.data_label === 'confirmed_by_president';

  if (sparse) {
    return (
      <PressableScale onPress={onPress} accessibilityLabel={`${club.name}. Details coming soon`} style={[styles.card, styles.sparse]}>
        <View style={styles.faded}><Monogram name={club.name} size={44} /></View>
        <View style={styles.text}>
          <AppText variant="bodyMedium" color={colors.textMuted}>{club.name}</AppText>
          <AppText variant="small" color={colors.textFaint}>Details coming soon</AppText>
        </View>
      </PressableScale>
    );
  }

  return (
    <PressableScale
      onPress={onPress}
      accessibilityLabel={`${club.name}. ${club.short_description ?? ''}. ${confirmed ? 'Confirmed by the club.' : ''}`}
      style={styles.card}>
      <Monogram name={club.name} size={44} />
      <View style={styles.text}>
        <View style={styles.titleRow}>
          <AppText variant="bodyMedium" numberOfLines={1} style={styles.flexShrink}>{club.name}</AppText>
          {following && <Feather name="bookmark" size={13} color={colors.blueText} accessibilityLabel="Following" />}
        </View>
        <AppText variant="small" color={colors.textMuted} numberOfLines={1}>
          {[club.short_description, club.time_commitment?.replace(/^(About|Usually) /, '').toLowerCase()].filter(Boolean).join(', ')}
        </AppText>
        <View style={styles.meta}>
          {club.recruitment_status !== 'info_coming' && <StatusPill status={club.recruitment_status} />}
          {confirmed && (
            <View style={styles.label}>
              <Feather name="check-circle" size={12} color={colors.successText} />
              <AppText variant="caption" color={colors.successText}>Details checked</AppText>
            </View>
          )}
        </View>
      </View>
      <Feather name="chevron-right" size={18} color={colors.textFaint} />
    </PressableScale>
  );
}

export function ClubRowSkeleton() {
  return (
    <View style={styles.card}>
      <Skeleton width={44} height={44} round={13} />
      <View style={styles.text}>
        <Skeleton width="55%" height={15} />
        <Skeleton width="80%" height={12} />
        <Skeleton width={90} height={20} round={10} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md - 4,
    padding: space.md - 4,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sparse: { backgroundColor: 'transparent', borderStyle: 'dashed', borderColor: colors.borderStrong },
  faded: { opacity: 0.55 },
  text: { flex: 1, gap: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  flexShrink: { flexShrink: 1 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2, marginTop: 3 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
