import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { colors, fonts } from '@/theme';

const MIN_SHOW_MS = 650; // whole sequence stays under 2 s on a normal start

type Props = { ready: boolean; onDone: () => void };

// Logo settles in, wordmark follows, then the overlay fades to reveal the app.
export function OpeningAnimation({ ready, onDone }: Props) {
  const reduce = useReducedMotion();
  const logo = useSharedValue(0);
  const word = useSharedValue(0);
  const veil = useSharedValue(1);
  const [minElapsed, setMinElapsed] = useState(false);

  useEffect(() => {
    const ease = Easing.bezier(0.23, 1, 0.32, 1);
    logo.set(withTiming(1, { duration: reduce ? 0 : 280, easing: ease }));
    word.set(withDelay(reduce ? 0 : 100, withTiming(1, { duration: reduce ? 0 : 260, easing: ease })));
    const t = setTimeout(() => setMinElapsed(true), reduce ? 250 : MIN_SHOW_MS);
    return () => clearTimeout(t);
  }, [logo, word, reduce]);

  useEffect(() => {
    if (!ready || !minElapsed) return;
    veil.set(withTiming(0, { duration: reduce ? 100 : 220, easing: Easing.bezier(0.23, 1, 0.32, 1) }));
    const t = setTimeout(onDone, reduce ? 120 : 240);
    return () => clearTimeout(t);
  }, [ready, minElapsed, veil, onDone, reduce]);

  const veilStyle = useAnimatedStyle(() => ({ opacity: veil.get() }));
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logo.get(),
    transform: [{ scale: reduce ? 1 : 0.96 + logo.get() * 0.04 }],
  }));
  const wordStyle = useAnimatedStyle(() => ({
    opacity: word.get(),
    transform: [{ translateY: reduce ? 0 : (1 - word.get()) * 5 }],
  }));

  return (
    <Animated.View style={[styles.veil, veilStyle]} accessibilityLabel="Campus Connect is opening">
      <Animated.View style={[styles.markFrame, logoStyle]}>
        <Image source={require('../../assets/images/logo-mark.png')} style={styles.logo} contentFit="contain" />
      </Animated.View>
      <Animated.View style={wordStyle}>
        <Text style={styles.word}>
          <Text style={styles.wordBold}>Campus</Text> Connect
        </Text>
        <Text style={styles.tagline}>Made by students, for students.</Text>
      </Animated.View>
      <View style={styles.signature} accessible={false} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  veil: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  markFrame: { width: 112, height: 112, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 80, height: 96 },
  tagline: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, color: colors.textMuted, textAlign: 'center', marginTop: 8 },
  signature: { width: 28, height: 3, borderRadius: 2, backgroundColor: colors.blue, marginTop: 8 },
  word: { fontFamily: fonts.regular, fontSize: 26, letterSpacing: -0.6, color: colors.navy },
  wordBold: { fontFamily: fonts.bold },
});
