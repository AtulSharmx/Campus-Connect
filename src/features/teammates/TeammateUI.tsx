import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import type { TeammateRequestStatus } from '@/types/database';
import { colors, radius, space } from '@/theme';

export const requestLabels: Record<TeammateRequestStatus, string> = {
  pending: 'Awaiting reply', accepted: 'Accepted', declined: 'Declined', withdrawn: 'Withdrawn', closed: 'Post closed',
};
export const settings = { campus: 'On campus', external: 'Outside campus', online: 'Online' };
export const kinds = { find_team: 'Looking for a team or partner', find_members: 'Looking for members' };
export { postStatus, isOpen, postAvailability } from '@/lib/teammatePresentation';
export function useTeammateClock() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
export function TeamCard({ children }: { children: ReactNode }) { return <View style={teamStyles.card}>{children}</View>; }
export function TeamBadge({ text, positive = false }: { text: string; positive?: boolean }) {
  return <View style={[teamStyles.badge, positive && teamStyles.positive]}><AppText variant="caption" color={positive ? colors.successText : colors.navy}>{text}</AppText></View>;
}
export function TeamTabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { value: T; label: string }[] }) {
  return <View style={teamStyles.tabs}>{items.map(i => <Pressable key={i.value} accessibilityRole="tab" accessibilityState={{ selected: value === i.value }} onPress={() => onChange(i.value)} style={[teamStyles.tab, value === i.value && teamStyles.tabOn]}><AppText variant="smallMedium" color={value === i.value ? colors.navy : colors.textMuted}>{i.label}</AppText></Pressable>)}</View>;
}
export const teamStyles = StyleSheet.create({
  card: { padding: space.md, gap: space.sm, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.sm },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.blueTint },
  positive: { backgroundColor: colors.successTint },
  tabs: { flexDirection: 'row', backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: 4, gap: 4 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 44, padding: 7, borderRadius: radius.sm },
  tabOn: { backgroundColor: colors.surface },
  section: { gap: space.sm },
});
