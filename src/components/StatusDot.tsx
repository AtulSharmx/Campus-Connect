import { StyleSheet, View } from 'react-native';

import type { RecruitmentStatus } from '@/types/database';
import { colors, space } from '@/theme';
import { AppText } from './AppText';

export const statusLabel: Record<RecruitmentStatus, string> = {
  recruiting_now: 'Recruiting now',
  opens_soon: 'Opens soon',
  open_all_year: 'Open all year',
  closed: 'Closed',
  info_coming: 'Info coming',
};

export const statusOptions = (Object.keys(statusLabel) as RecruitmentStatus[]).map((s) => ({ value: s, label: statusLabel[s] }));

export function StatusDot({ status }: { status: RecruitmentStatus }) {
  const c = colors.status[status];
  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: c.dot }]} />
      <AppText variant="caption" color={c.fg}>{statusLabel[status]}</AppText>
    </View>
  );
}

export function StatusPill({ status }: { status: RecruitmentStatus }) {
  const c = colors.status[status];
  return (
    <View style={[styles.pill, { backgroundColor: c.bg }]}>
      <View style={[styles.dot, { backgroundColor: c.dot }]} />
      <AppText variant="caption" color={c.fg}>{statusLabel[status]}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    alignSelf: 'flex-start',
    paddingHorizontal: space.sm + 2,
    paddingVertical: space.xs,
    borderRadius: 999,
  },
});
