import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { MessageCard } from '@/components/MessageCard';
import { signOut } from '@/services/authService';
import { colors, layout } from '@/theme';

// Web is only for the Campus Connect team. Students and club heads use the phone app.
export default function TeamOnlyScreen() {
  return (
    <View style={styles.root}>
      <View style={styles.box}>
        <MessageCard
          icon="smartphone"
          title="This website is for the Campus Connect team"
          text="Students and club heads use the Campus Connect app on their phone. Download it from the Campus Connect website, then log in there with the same registration number and password.">
          <Button variant="secondary" label="Log out" onPress={signOut} />
        </MessageCard>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: layout.screenPadding, backgroundColor: colors.background },
  box: { width: '100%', maxWidth: 520 },
});
