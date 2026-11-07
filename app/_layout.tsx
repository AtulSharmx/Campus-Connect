import { useFonts } from 'expo-font';
import { Stack, router, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { OpeningAnimation } from '@/components/OpeningAnimation';
import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
import { isClubEmail } from '@/features/auth/validation';
import { isSupabaseConfigured } from '@/lib/supabase';
import { IS_ADMIN_WEB } from '@/lib/platform';
import { canUsePhonePush, enablePhonePush, pushDestination, setPushUser, watchPhonePush } from '@/services/pushNotifications';
import { colors, fonts, layout, space } from '@/theme';

SplashScreen.preventAutoHideAsync();

// Any screen that crashes shows a calm "Something went wrong" with Try again.
export { CrashScreen as ErrorBoundary } from '@/components/CrashScreen';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    [fonts.regular]: require('../assets/fonts/GeneralSans-Regular.otf'),
    [fonts.medium]: require('../assets/fonts/GeneralSans-Medium.otf'),
    [fonts.semibold]: require('../assets/fonts/GeneralSans-Semibold.otf'),
    [fonts.bold]: require('../assets/fonts/GeneralSans-Bold.otf'),
  });

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider>{fontsLoaded ? <RootNavigator /> : null}</AuthProvider>
    </SafeAreaProvider>
  );
}

function RootNavigator() {
  const { ready, session, profile, profileReady } = useAuth();
  const isAdmin = profile?.role === 'admin';
  // Club tools live in the phone app and only for club heads (presidents). Admin tools exist only on
  // the website; an admin account in the app sees the plain student app.
  const isClubHead = profile?.role === 'club_head';
  const isWeb = IS_ADMIN_WEB;
  // A club account's first login: no profile yet, so the president fills in their details first.
  const clubSetup = !!session && !isWeb && !profile && isClubEmail(session.user.email);
  const app = !!session && !isWeb && !clubSetup;
  const adminWeb = !!session && isWeb && isAdmin;
  const teamOnly = !!session && isWeb && !isAdmin;
  // Where a blocked screen sends you. Explicit paths, because group names like "(auth)" are not URLs on the web.
  const home: Href = !session ? '/login' : clubSetup ? ('/club-setup' as Href) : !isWeb ? '/' : isAdmin ? ('/admin' as Href) : ('/team-only' as Href);
  const [opening, setOpening] = useState(true);
  const finishOpening = useCallback(() => setOpening(false), []);
  const contentReady = ready && profileReady;
  const pushUser = app ? profile?.id ?? null : null;
  const [pushCheckedFor, setPushCheckedFor] = useState<string | null>(null);
  const pushReady = !canUsePhonePush || !pushUser || pushCheckedFor === pushUser;

  useEffect(() => {
    setPushUser(pushUser);
    if (!pushUser || !canUsePhonePush) return;
    let live = true;
    const timeout = setTimeout(() => { if (live) setPushCheckedFor(pushUser); }, 12000);
    // Account/profile creation has completed. Permission denial never blocks access.
    void enablePhonePush(pushUser, true).finally(() => { clearTimeout(timeout); if (live) setPushCheckedFor(pushUser); });
    const stop = watchPhonePush(pushUser, data => {
      const destination = pushDestination(data, pushUser);
      if (destination) router.push(destination as Href);
    });
    return () => { live = false; clearTimeout(timeout); setPushUser(null); stop(); };
  }, [pushUser]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!isSupabaseConfigured) return <SetupMissing />;
  // The role (and whether a club account still needs setup) decides the first screen.

  return (
    <View style={styles.fill}>
      {ready && !profileReady && <View style={[styles.fill, styles.center]}><ActivityIndicator color={colors.navy} /></View>}
      {contentReady && (
        <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: colors.background } }}>
          <Stack.Protected guard={app} redirectTo={home}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="club/[id]" />
            <Stack.Screen name="notice/[id]" />
            <Stack.Screen name="places/index" />
            <Stack.Screen name="place/[id]" />
            <Stack.Screen name="polls/index" />
            <Stack.Screen name="polls/new" />
            <Stack.Screen name="profile" />
            <Stack.Screen name="privacy" />
            <Stack.Screen name="change-password" />
            <Stack.Screen name="voice" />
            <Stack.Screen name="teammates/index" />
            <Stack.Screen name="teammates/post" />
            <Stack.Screen name="teammates/requests" />
            <Stack.Screen name="teammates/[id]" />
            <Stack.Screen name="most-asked" />
            <Stack.Screen name="lost-found/index" />
            <Stack.Screen name="lost-found/new" />
            <Stack.Screen name="lost-found/[id]" />
            <Stack.Protected guard={isClubHead}>
              <Stack.Screen name="manage" />
            </Stack.Protected>
          </Stack.Protected>
          <Stack.Protected guard={clubSetup} redirectTo={home}>
            <Stack.Screen name="club-setup" />
          </Stack.Protected>
          <Stack.Protected guard={adminWeb} redirectTo={home}>
            <Stack.Screen name="admin" />
          </Stack.Protected>
          <Stack.Protected guard={teamOnly} redirectTo={home}>
            <Stack.Screen name="team-only" />
          </Stack.Protected>
          <Stack.Protected guard={!session} redirectTo={home}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
        </Stack>
      )}
      {/* Plays over the first screen; finishes only once the session check is done. */}
      {!opening && !pushReady && <View style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: colors.background }]}><ActivityIndicator color={colors.navy} /></View>}
      {opening && <OpeningAnimation ready={contentReady && pushReady} onDone={finishOpening} />}
    </View>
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
  fill: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center' },
  setup: { flex: 1, justifyContent: 'center', padding: layout.screenPadding, gap: space.sm, backgroundColor: colors.background },
});
