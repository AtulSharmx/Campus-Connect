import Feather from '@expo/vector-icons/Feather';
import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { BackBar } from '@/components/BackBar';
import { ErrorState } from '@/components/ErrorState';
import { InlineNotice } from '@/components/InlineNotice';
import { Skeleton } from '@/components/Skeleton';
import { shortDate } from '@/lib/dates';
import { useLoader } from '@/lib/useLoader';
import { loadPlace, placeIcon } from '@/services/placeService';
import { colors, layout, radius, space } from '@/theme';

export default function PlaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, retry } = useLoader(useCallback(() => loadPlace(id), [id]));

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.root}>
      <BackBar label="Back" fallback="/places" />
      {loading ? (
        <View style={styles.body}>
          <Skeleton width={56} height={56} round={16} />
          <Skeleton width="70%" height={26} />
          <Skeleton height={84} round={radius.lg} />
        </View>
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !data ? (
        <View style={styles.body}>
          <AppText variant="title">Place not found</AppText>
          <AppText color={colors.textMuted}>It may have been removed or is still being checked.</AppText>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.icon}><Feather name={placeIcon(data.category)} size={26} color={colors.navy} /></View>
          <View style={styles.titleBlock}>
            <AppText variant="display" accessibilityRole="header">{data.name}</AppText>
            <AppText color={colors.textMuted}>{data.category}</AppText>
          </View>

          {data.is_sample && <InlineNotice tone="warning" text="Sample place for testing. Real places are added after the team checks them." />}

          {!!(data.block || data.floor || data.room) && <View style={styles.grid}>
            {([['Block', data.block], ['Floor', data.floor], ['Room', data.room]] as const).filter(([, value]) => !!value).map(([label, value]) => (
              <View key={label} style={styles.cell}>
                <AppText variant="caption" color={colors.textMuted}>{label}</AppText>
                <AppText variant="heading" color={value ? colors.text : colors.textFaint}>{value ?? 'Info coming'}</AppText>
              </View>
            ))}
          </View>}

          {!!data.directions_note && (
            <View style={styles.section}>
              <AppText variant="heading">{/^(Email|Toll-free|Placements\.)/i.test(data.directions_note) ? 'About this place' : 'Location and directions'}</AppText>
              <AppText>{data.directions_note}</AppText>
            </View>
          )}

          {!!data.opening_hours && (
            <View style={styles.row}>
              <Feather name="clock" size={17} color={colors.navy} />
              <AppText style={styles.flex}>{data.opening_hours}</AppText>
            </View>
          )}

          {!!data.data_checked_at && (
            <View style={styles.checked}>
              <Feather name="info" size={15} color={colors.textMuted} />
              <AppText variant="small" color={colors.textMuted}>
                Location info updated {shortDate(data.data_checked_at)} {data.data_checked_at.slice(0, 4)}
              </AppText>
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  body: { paddingHorizontal: layout.screenPadding, paddingBottom: space.xl, gap: space.md },
  icon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint },
  titleBlock: { gap: 2 },
  grid: { flexDirection: 'row', gap: space.sm },
  cell: { flex: 1, gap: 2, padding: space.md - 4, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  section: { gap: space.xs + 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2, padding: space.md - 4, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  checked: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md - 4, borderRadius: radius.md, backgroundColor: colors.surfaceMuted },
});
