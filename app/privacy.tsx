import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { FormScreen } from '@/components/FormScreen';
import { colors, radius, space } from '@/theme';

type Section = { icon: ComponentProps<typeof Feather>['name']; title: string; points: string[] };

// Keep this true to what the app and database actually do. Update it when that changes.
const SECTIONS: Section[] = [
  {
    icon: 'database',
    title: 'What we keep',
    points: [
      'Your name, registration number, course, year and mobile number, from sign up.',
      'Your password is stored encrypted. Nobody on the team can read it.',
      'The clubs you follow, your poll votes, events you mark as going, and what you send in Campus Voice and Lost & Found.',
      'Everything is stored on Supabase servers in Mumbai, India.',
    ],
  },
  {
    icon: 'eye-off',
    title: 'Who can see what',
    points: [
      'Other students never see your registration number or mobile number.',
      'Nobody sees how you voted in a poll. Others only see the totals.',
      'If you create a poll, your name shows only if you choose "Show my name".',
      'The clubs you follow are private to you.',
      'Campus Voice messages go only to the team, and the team never sees who sent them.',
      'Lost & Found shows only your first name. Photos of ID cards and wallets are not allowed.',
      'The Campus Connect team sees names, courses and roles, to run the app. Not your mobile number.',
    ],
  },
  {
    icon: 'message-circle',
    title: 'Ask Me',
    points: [
      'Questions are sent without your name, registration number or mobile number. Anything that looks like a phone number or email is removed first.',
      'To understand Hindi and Hinglish, questions go to an AI service (Groq, Cerebras or Google Gemini). It only answers from information checked by the team.',
      'When Ask Me does not know, you can send the question to the team. It is saved without your name.',
    ],
  },
  {
    icon: 'sliders',
    title: 'Your choices',
    points: [
      'You can change your name, course and year in Profile.',
      'Unfollow a club or delete a poll you made at any time.',
      'To delete your account and all your data, tell the Campus Connect team.',
    ],
  },
];

export default function PrivacyScreen() {
  return (
    <FormScreen title="Your privacy" subtitle="In plain words: what Campus Connect keeps, and who can see it." back={{ label: 'Me', fallback: '/me' }}>
      {SECTIONS.map((s, i) => (
        <Animated.View key={s.title} entering={FadeInDown.duration(260).delay(50 * i)} style={styles.card}>
          <View style={styles.head}>
            <View style={styles.icon}><Feather name={s.icon} size={17} color={colors.navy} /></View>
            <AppText variant="heading" accessibilityRole="header">{s.title}</AppText>
          </View>
          {s.points.map((p) => (
            <View key={p} style={styles.point}>
              <View style={styles.dot} />
              <AppText color={colors.textMuted} style={styles.flex}>{p}</AppText>
            </View>
          ))}
        </Animated.View>
      ))}
      <AppText variant="caption" color={colors.textFaint} style={styles.footer}>
        Campus Connect is a student project made by SGT students. It is not an official SGT University app.
      </AppText>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.sm + 2, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2, marginBottom: 2 },
  icon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint },
  point: { flexDirection: 'row', gap: space.sm + 2 },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 9, backgroundColor: colors.borderStrong },
  flex: { flex: 1 },
  footer: { textAlign: 'center', marginTop: space.xs },
});
