import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { colors, fonts } from '@/theme';

const MIN_SHOW_MS = 1100; // whole sequence stays under 2 s on a normal start

type Props = { ready: boolean; onDone: () => void };

// Logo settles in, wordmark follows, then the overlay fades to reveal the app.
export function OpeningAnimation({ ready, onDone }: Props) {
  const reduce = useReducedMotion();
  const logo = useSharedValue(0);
  const word = useSharedValue(0);
  const veil = useSharedValue(1);
  const [minElapsed, setMinElapsed] = useState(false);

  useEffect(() => {
    const ease = Easing.out(Easing.cubic);
    logo.set(withTiming(1, { duration: reduce ? 0 : 560, easing: ease }));
    word.set(withDelay(reduce ? 0 : 180, withTiming(1, { duration: reduce ? 0 : 480, easing: ease })));
    const t = setTimeout(() => setMinElapsed(true), reduce ? 250 : MIN_SHOW_MS);
    return () => clearTimeout(t);
  }, [logo, word, reduce]);

  useEffect(() => {
    if (!ready || !minElapsed) return;
    veil.set(withTiming(0, { duration: 300, easing: Easing.inOut(Easing.quad) }));
    const t = setTimeout(onDone, 320);
    return () => clearTimeout(t);
  }, [ready, minElapsed, veil, onDone]);

  const veilStyle = useAnimatedStyle(() => ({ opacity: veil.get() }));
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logo.get(),
    transform: [{ scale: 0.9 + logo.get() * 0.1 }],
  }));
  const wordStyle = useAnimatedStyle(() => ({
    opacity: word.get(),
    transform: [{ translateY: (1 - word.get()) * 8 }],
  }));

  return (
    <Animated.View style={[styles.veil, veilStyle]} accessibilityLabel="Campus Connect is opening">
      <Animated.View style={logoStyle}>
        <Image source={require('../../assets/images/logo-mark.png')} style={styles.logo} contentFit="contain" />
      </Animated.View>
      <Animated.View style={wordStyle}>
        <Text style={styles.word}>
          <Text style={styles.wordBold}>Campus</Text> Connect
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  veil: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  logo: { width: 84, height: 101 },
  word: { fontFamily: fonts.regular, fontSize: 26, letterSpacing: -0.6, color: colors.navy },
  wordBold: { fontFamily: fonts.bold },
});
