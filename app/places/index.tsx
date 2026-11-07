import Feather from '@expo/vector-icons/Feather';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { BackBar } from '@/components/BackBar';
import { Button } from '@/components/Button';
import { ErrorState } from '@/components/ErrorState';
import { InlineNotice } from '@/components/InlineNotice';
import { Skeleton } from '@/components/Skeleton';
import { placeGroup, placeMatches, PLACE_GROUPS } from '@/features/places/directory';
import { useLoader } from '@/lib/useLoader';
import { loadPlaces, placeAddress, placeIcon } from '@/services/placeService';
import type { Place } from '@/types/database';
import { colors, layout, radius, space, type as typeScale } from '@/theme';

const CAMPUS_MAP_URL = 'https://sgtuniversity.ac.in/assets/docs/SGT-University-Map.pdf';
export default function PlacesScreen() {
  const { category } = useLocalSearchParams<{ category?: string }>();
  const { data, error, loading, refreshing, refresh, retry } = useLoader(loadPlaces);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState(category && PLACE_GROUPS.includes(category) ? category : 'All');
  const [block, setBlock] = useState<string | null>(null);
  const [mapError, setMapError] = useState(false);
  const blocks = useMemo(() => (data ?? []).filter(p => p.category === 'Blocks' && /^[A-E]$/i.test(p.block ?? '')).sort((a,b) => a.block!.localeCompare(b.block!)), [data]);
  const places = useMemo(() => (data ?? []).filter(p => p.category !== 'Blocks' && (!block || p.block === block) && (group === 'All' || placeGroup(p) === group) && placeMatches(p, query)), [data, block, group, query]);
  const filtered = !!query || !!block || group !== 'All';
  const selectedBlock = blocks.find(p => p.block === block);
  const clear = () => { setQuery(''); setBlock(null); setGroup('All'); };
  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.root}>
      <BackBar label="Home" fallback="/" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.navy} />}>
        <View style={styles.heading}>
          <AppText variant="largeTitle" accessibilityRole="header">Find a place</AppText>
          <AppText color={colors.textMuted}>Find the block, then the place you need.</AppText>
        </View>
        <View style={styles.search}>
          <Feather name="search" size={18} color={colors.textMuted} />
          <TextInput value={query} onChangeText={setQuery} placeholder="Library, fees, tea, Gate 3…" placeholderTextColor={colors.textMuted} accessibilityLabel="Search campus places" autoCorrect={false} style={styles.input} />
          {!!query && <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Clear search" style={styles.clear}><Feather name="x" size={18} color={colors.textMuted} /></Pressable>}
        </View>
        <Pressable style={styles.mapLink} accessibilityRole="link" onPress={async () => { setMapError(false); try { await Linking.openURL(CAMPUS_MAP_URL); } catch { setMapError(true); } }}>
          <Feather name="map" size={16} color={colors.blueText} /><AppText variant="smallMedium" color={colors.blueText}>Open campus map PDF</AppText><Feather name="external-link" size={14} color={colors.blueText} />
        </Pressable>
        {mapError && <InlineNotice tone="error" text="Could not open the map. Check your connection and try again." />}
        {loading && !data ? <><Skeleton height={66} round={16} /><Skeleton height={130} round={16} /></> : error && !data ? <ErrorState message={error} onRetry={retry} /> : <>
          {!!error && <InlineNotice tone="error" text="Could not refresh places. Showing the last loaded information." />}
          {!!blocks.length && <View style={styles.section}>
            <AppText variant="heading">Campus blocks</AppText>
            <View style={styles.blocks}>{blocks.map(p => {
              const active = block === p.block;
              return <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`Show places in Block ${p.block}`} accessibilityState={{ selected: active }} onPress={() => { setBlock(active ? null : p.block); setGroup('All'); }} style={[styles.block, active && styles.blockOn]}>
                <AppText variant="title" color={active ? colors.onPrimary : colors.navy}>{p.block}</AppText>
                <AppText variant="caption" color={active ? colors.onPrimary : colors.textMuted}>Block</AppText>
              </Pressable>;
            })}</View>
          </View>}
          {!!selectedBlock?.directions_note && <View style={styles.blockInfo}><AppText variant="smallMedium">About Block {block}</AppText><AppText variant="small" color={colors.textMuted}>{selectedBlock.directions_note}</AppText></View>}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.filters}>
            {PLACE_GROUPS.map(g => <Pressable key={g} accessibilityRole="button" accessibilityState={{ selected: group === g }} onPress={() => setGroup(g)} style={[styles.filter, group === g && styles.filterOn]}><AppText variant="smallMedium" color={group === g ? colors.onPrimary : colors.text}>{g}</AppText></Pressable>)}
          </ScrollView>
          <View style={styles.resultsHead}><AppText variant="heading">{block ? `In Block ${block}` : group === 'All' ? 'Places and directions' : group}</AppText>{filtered && <Pressable onPress={clear} accessibilityRole="button" style={styles.clear}><AppText variant="smallMedium" color={colors.blueText}>Reset</AppText></Pressable>}</View>
          {places.length ? <View style={styles.results}>{places.map(p => <PlaceRow key={p.id} place={p} />)}</View> : <View style={styles.empty}>
            <Feather name="map-pin" size={28} color={colors.navy} />
            <AppText variant="heading">{filtered ? 'No matching places' : 'Places are being added'}</AppText>
            <AppText color={colors.textMuted}>Try another block or search by a place name.</AppText>
            {filtered && <Button label="Show all places" variant="secondary" onPress={clear} />}
          </View>}
          <Pressable style={styles.ask} accessibilityRole="button" onPress={() => router.navigate({ pathname: '/ask', params: { q: query ? `Where is ${query.trim()}?` : 'Help me find a place on campus', n: String(Date.now()) } })}>
            <Feather name="message-circle" size={18} color={colors.navy} /><View style={styles.flex}><AppText variant="smallMedium">Need help finding somewhere?</AppText><AppText variant="caption" color={colors.textMuted}>Ask in English, Hindi or Hinglish</AppText></View><Feather name="arrow-right" size={17} color={colors.navy} />
          </Pressable>
        </>}
      </ScrollView>
    </SafeAreaView>
  );
}
function PlaceRow({ place: p }: { place: Place }) {
  const [open, setOpen] = useState(false);
  const extra = !!(p.floor || p.room || p.opening_hours);
  const location = [p.block && `Block ${p.block}`, placeGroup(p) === 'Nearby' && 'Outside campus'].filter(Boolean).join(' · ');
  return <View style={styles.place}>
    <View style={styles.placeHead}><View style={styles.icon}><Feather name={placeIcon(p.category)} size={18} color={colors.navy} /></View><View style={styles.flex}><AppText variant="bodyMedium">{p.name}</AppText>{!!location && <AppText variant="caption" color={colors.textMuted}>{location}</AppText>}</View></View>
    {!!p.directions_note && <AppText variant="small" color={colors.textMuted}>{p.directions_note}</AppText>}
    {extra && <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={styles.details}><AppText variant="smallMedium" color={colors.blueText}>{open ? 'Hide details' : 'Floor, room and timings'}</AppText><Feather name={open ? 'chevron-up' : 'chevron-down'} size={16} color={colors.blueText} /></Pressable>}
    {open && <View style={styles.more}>{!!(p.floor || p.room) && <AppText variant="small">{placeAddress(p)}</AppText>}{!!p.opening_hours && <View style={styles.hours}><Feather name="clock" size={15} color={colors.textMuted} /><AppText variant="small" style={styles.flex}>{p.opening_hours}</AppText></View>}</View>}
  </View>;
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background }, body: { paddingHorizontal: layout.screenPadding, paddingBottom: space.xl, gap: space.md },
  flex: { flex: 1 }, heading: { gap: 4, marginBottom: 4 }, search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, minHeight: 50, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.md, backgroundColor: colors.surface },
  input: { flex: 1, ...typeScale.body, color: colors.text, paddingVertical: 12 }, clear: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  mapLink: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, alignSelf: 'flex-start' }, section: { gap: 12 }, blocks: { flexDirection: 'row', gap: 8 },
  block: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 76, paddingVertical: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }, blockOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  bleed: { marginHorizontal: -layout.screenPadding }, filters: { gap: 8, paddingHorizontal: layout.screenPadding }, filter: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }, filterOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  resultsHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, results: { gap: 12 }, place: { gap: 10, padding: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg }, placeHead: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  icon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.blueTint, alignItems: 'center', justifyContent: 'center' }, details: { flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 44, alignSelf: 'flex-start' }, more: { gap: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border }, hours: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  blockInfo: { padding: 14, gap: 6, borderRadius: radius.md, backgroundColor: colors.blueTint },
  empty: { paddingVertical: 24, gap: 12, alignItems: 'center' }, ask: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 20 },
});
