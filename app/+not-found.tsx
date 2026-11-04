import { router, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { MessageCard } from '@/components/MessageCard';
import { useAuth } from '@/features/auth/AuthProvider';
import { IS_ADMIN_WEB } from '@/lib/platform';
import { colors, layout } from '@/theme';

// Any mistyped or old link lands here. Logged out, the way back is the login page.
export default function NotFoundScreen() {
  const { session, profile } = useAuth();
  const home: Href = !session ? '/login' : IS_ADMIN_WEB ? (profile?.role === 'admin' ? ('/admin' as Href) : ('/team-only' as Href)) : '/';

  return (
    <View style={styles.root}>
      <View style={styles.box}>
        <MessageCard
          icon="compass"
          title="This page does not exist"
          text="The link may be mistyped or out of date.">
          <Button label={session ? 'Go to home' : 'Go to login'} onPress={() => router.replace(home)} />
        </MessageCard>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: layout.screenPadding, backgroundColor: colors.background },
  box: { width: '100%', maxWidth: 520 },
});
