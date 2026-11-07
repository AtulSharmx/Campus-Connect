import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, layout, radius, space } from '@/theme';
import { AppText } from './AppText';

/** Full attachments keep their proportions, so a poster's venue and date never get cropped. */
export function NoticeImage({ uri, title }: { uri: string; title: string }) {
  const [ratio, setRatio] = useState(1);
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const fitWidth = Math.min(viewport.width, viewport.height * ratio);
  const close = () => { setOpen(false); setZoom(1); };

  return (
    <View style={styles.wrap}>
      {failed ? (
        <Pressable accessibilityRole="button" onPress={() => { setFailed(false); setAttempt((n) => n + 1); }} style={styles.retry}>
          <AppText color={colors.blueText}>Photo could not load. Tap to retry.</AppText>
        </Pressable>
      ) : (
        <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`Open full image: ${title}`}>
          <Image key={attempt} source={uri} style={[styles.image, { aspectRatio: ratio }]} contentFit="contain"
            onLoad={({ source }) => { if (source.width > 0 && source.height > 0) setRatio(source.width / source.height); }}
            onError={() => setFailed(true)} transition={150} accessibilityLabel={title} />
          <View style={styles.caption}><Feather name="maximize-2" size={14} color={colors.blueText} /><AppText variant="smallMedium" color={colors.blueText}>View full image</AppText></View>
        </Pressable>
      )}
      <Modal visible={open} animationType="fade" onRequestClose={close}>
        <SafeAreaView style={styles.viewer}>
          <View style={styles.toolbar}>
            <AppText variant="bodyMedium" style={styles.title} numberOfLines={2}>{title}</AppText>
            <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Close image" style={styles.control}><Feather name="x" size={24} color={colors.navy} /></Pressable>
          </View>
          <View style={styles.canvas} onLayout={({ nativeEvent }) => setViewport(nativeEvent.layout)}>
            {viewport.width > 0 && viewport.height > 0 && (
              <ScrollView horizontal contentContainerStyle={{ minWidth: viewport.width }}>
                <ScrollView style={{ width: Math.max(viewport.width, fitWidth * zoom) }} contentContainerStyle={[styles.imageArea, { minHeight: viewport.height }]}>
                  <Image source={uri} style={{ width: fitWidth * zoom, height: fitWidth * zoom / ratio }} contentFit="contain" accessibilityLabel={title} />
                </ScrollView>
              </ScrollView>
            )}
          </View>
          <View style={styles.zoom}>
            <Pressable disabled={zoom === 1} onPress={() => setZoom((n) => n - 1)} accessibilityRole="button" accessibilityLabel="Zoom out" accessibilityState={{ disabled: zoom === 1 }} style={[styles.control, zoom === 1 && styles.disabled]}><Feather name="minus" size={22} color={colors.navy} /></Pressable>
            <AppText variant="smallMedium">{zoom}×</AppText>
            <Pressable disabled={zoom === 3} onPress={() => setZoom((n) => n + 1)} accessibilityRole="button" accessibilityLabel="Zoom in" accessibilityState={{ disabled: zoom === 3 }} style={[styles.control, zoom === 3 && styles.disabled]}><Feather name="plus" size={22} color={colors.navy} /></Pressable>
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface },
  image: { width: '100%' },
  caption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, minHeight: layout.minTouch },
  retry: { padding: space.lg, minHeight: 120, justifyContent: 'center' },
  viewer: { flex: 1, backgroundColor: colors.background },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: layout.screenPadding, paddingVertical: space.sm },
  title: { flex: 1 },
  control: { width: layout.minTouch, height: layout.minTouch, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, backgroundColor: colors.surface },
  canvas: { flex: 1, overflow: 'hidden' },
  imageArea: { alignItems: 'center', justifyContent: 'center' },
  zoom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.lg, padding: space.md },
  disabled: { opacity: 0.35 },
});
