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
      'Supabase Auth stores a one-way hash of your password, not the readable password.',
      'Our SMS delivery provider receives your mobile number and verification message to deliver your code. Verification is handled on our server; provider credentials are not stored in the app.',
        'If you allow phone notifications, we store a device push token linked to your account. Expo and your phone platform process notification delivery. You can turn notifications off in phone settings.',
        'The clubs you follow, your poll votes, events you mark as going, and what you send in Campus Voice and Lost & Found.',
      'Teammate posts, interest requests, reports and the contact details you explicitly choose to exchange.',
      'Your account and app data are stored in our Supabase project in Mumbai, India. Ask Me also sends cleaned questions to the AI services described below.',
    ],
  },
  {
    icon: 'eye-off',
    title: 'Who can see what',
    points: [
      'We never automatically share your signup registration number or mobile number with other students.',
      'Students and the team’s app screens see poll totals, not individual votes. People with database access can inspect stored votes.',
      'If you create a poll, your name shows only if you choose "Show my name".',
      'Your followed clubs are not shown to other students. People with database access can inspect this data.',
      "Campus Voice messages go only to the team. The team's screens hide your name. Messages are linked to your account so you can follow their status; people with database access can identify the sender.",
      'Find teammates shows your first name, course, year and post. Interest messages are visible only to the sender and post owner. A contact you choose is shared only with the other participant after both agree and the request is accepted. People with database access can inspect stored data.',
      'Lost & Found shows only your first name. Photos of ID cards and wallets are not allowed.',
      'The admin website shows names, courses and roles. It hides mobile and registration numbers; people with database access can inspect stored account details.',
    ],
  },
  {
    icon: 'message-circle',
    title: 'Ask Me',
    points: [
      'Before sending a question to an AI service, the app tries to remove your profile name, registration number, phone numbers and email addresses. Automatic removal can miss details, so do not include private information.',
      'To understand Hindi and Hinglish, questions go to an AI service (Google Gemini, Groq or Cerebras). It is instructed to answer campus questions from information checked by the team.',
      'When Ask Me does not know, you can send the question to the team. It is saved without your name.',
    ],
  },
  {
    icon: 'sliders',
    title: 'Your choices',
    points: [
      'You can change your name, course and year in Profile.',
      'Unfollow a club or delete a poll you made at any time.',
      'Complete or delete a teammate post, or withdraw your request. Withdrawal stops future in-app contact access; it cannot recall contact details someone has already copied.',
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
