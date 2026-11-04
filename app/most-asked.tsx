import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { BackBar } from '@/components/BackBar';
import { ErrorState } from '@/components/ErrorState';
import { PressableScale } from '@/components/PressableScale';
import { Skeleton } from '@/components/Skeleton';
import { useLoader } from '@/lib/useLoader';
import { loadMostAsked } from '@/services/askService';
import { colors, layout, radius, space } from '@/theme';

// n makes each tap a new question, even if the same one is asked twice.
const open = (q: string) => {
  Haptics.selectionAsync();
  router.navigate({ pathname: '/ask', params: { q, n: String(Date.now()) } });
};

export default function MostAskedScreen() {
  const { data, error, loading, refreshing, refresh, retry } = useLoader(loadMostAsked);

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      <BackBar label="Ask Me" fallback="/ask" />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.navy} colors={[colors.navy]} />}>
        <View style={styles.header}>
          <AppText variant="largeTitle" accessibilityRole="header" style={styles.center}>Most asked</AppText>
          <AppText color={colors.textMuted} style={styles.center}>Tap a question to ask it</AppText>
        </View>

        {loading ? (
          [0, 1, 2, 3].map((i) => <Skeleton key={i} height={56} round={radius.md} />)
        ) : error && !data ? (
          <ErrorState message={error} onRetry={retry} />
        ) : data?.length ? (
          <Animated.View entering={FadeIn.duration(250)} style={styles.list}>
            {data.map((q) => (
              <PressableScale key={q} onPress={() => open(q)} accessibilityLabel={`Ask: ${q}`} style={styles.row}>
                <AppText variant="bodyMedium" style={styles.flexShrink}>{q}</AppText>
                <Feather name="arrow-up-right" size={16} color={colors.blueText} />
              </PressableScale>
            ))}
          </Animated.View>
        ) : (
          <AppText color={colors.textMuted} style={[styles.center, styles.empty]}>
            No questions here yet. You can still ask anything on the Ask Me tab.
          </AppText>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: layout.screenPadding, paddingBottom: space.xl, gap: space.sm + 2 },
  header: { gap: space.xs, paddingTop: space.sm, paddingBottom: space.md },
  center: { textAlign: 'center' },
  flexShrink: { flexShrink: 1 },
  list: { gap: space.sm + 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md - 4,
    minHeight: layout.minTouch + 8,
    paddingHorizontal: space.md,
    paddingVertical: space.md - 4,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  empty: { paddingVertical: space.xl },
});
