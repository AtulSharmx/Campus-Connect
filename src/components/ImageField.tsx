import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { friendlyError } from '@/lib/useLoader';
import { pickImage } from '@/services/storageService';
import { colors, layout, radius, space } from '@/theme';
import { AppText } from './AppText';

type Props = { label: string; uri: string | null; onChange: (uri: string | null) => void };

/** Optional photo. Picks and shrinks it on the phone; the form uploads it on submit. */
export function ImageField({ label, uri, onChange }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const choose = async () => {
    setBusy(true);
    setError(null);
    try {
      const picked = await pickImage();
      if (picked) onChange(picked);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <AppText variant="label">{label} <AppText variant="small" color={colors.textMuted}>(optional)</AppText></AppText>
      {uri ? (
        <View>
          <Image source={uri} style={styles.preview} contentFit="cover" transition={150} accessibilityLabel="Selected photo" />
          <View style={styles.actions}>
            <Pressable onPress={choose} accessibilityRole="button" style={styles.action}>
              <Feather name="refresh-cw" size={15} color={colors.blueText} />
              <AppText variant="smallMedium" color={colors.blueText}>Change</AppText>
            </Pressable>
            <Pressable onPress={() => onChange(null)} accessibilityRole="button" style={styles.action}>
              <Feather name="trash-2" size={15} color={colors.danger} />
              <AppText variant="smallMedium" color={colors.danger}>Remove</AppText>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          onPress={choose}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={`Add ${label.toLowerCase()}`}
          style={({ pressed }) => [styles.empty, pressed && styles.pressed]}>
          <Feather name="image" size={22} color={colors.textMuted} />
          <AppText variant="smallMedium" color={colors.textMuted}>{busy ? 'Preparing photo…' : 'Add a photo'}</AppText>
        </Pressable>
      )}
      {!!error && <AppText variant="small" color={colors.danger}>{error}</AppText>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs + 2 },
  preview: { width: '100%', aspectRatio: 16 / 10, borderRadius: radius.md, backgroundColor: colors.skeleton },
  actions: { flexDirection: 'row', gap: space.lg },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: layout.minTouch },
  empty: {
    minHeight: 96,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.surfaceMuted },
});
