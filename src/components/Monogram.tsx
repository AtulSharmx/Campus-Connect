import { StyleSheet, View } from 'react-native';

import { fonts, hueFor } from '@/theme';
import { AppText } from './AppText';

// Coloured initial tile used in place of club logos.
export function Monogram({ name, size = 40 }: { name: string; size?: number }) {
  const hue = hueFor(name);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={[styles.tile, { width: size, height: size, borderRadius: size * 0.3, backgroundColor: hue.bg }]}>
      <AppText style={{ fontFamily: fonts.semibold, fontSize: size * 0.42, lineHeight: size * 0.52 }} color={hue.fg}>
        {name.trim()[0]?.toUpperCase()}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center' },
});
