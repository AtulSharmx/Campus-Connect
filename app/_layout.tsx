import {
  IBMPlexSans_400Regular,
  IBMPlexSans_500Medium,
  IBMPlexSans_600SemiBold,
  useFonts,
} from '@expo-google-fonts/ibm-plex-sans';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
import { isSupabaseConfigured } from '@/lib/supabase';
import { colors, layout, space } from '@/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ IBMPlexSans_400Regular, IBMPlexSans_500Medium, IBMPlexSans_600SemiBold });

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider>{fontsLoaded ? <RootNavigator /> : null}</AuthProvider>
    </SafeAreaProvider>
  );
}

function RootNavigator() {
  const { ready, session } = useAuth();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!isSupabaseConfigured) return <SetupMissing />;
  if (!ready) return null;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Protected guard={!!session}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

// Developer-facing: only seen when .env is missing.
function SetupMissing() {
  return (
    <View style={styles.setup}>
      <AppText variant="heading">Supabase is not configured</AppText>
      <AppText color={colors.textMuted}>
        Copy .env.example to .env, add your Supabase URL and anon key, then restart with npx expo start -c.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  setup: { flex: 1, justifyContent: 'center', padding: layout.screenPadding, gap: space.sm, backgroundColor: colors.background },
});
