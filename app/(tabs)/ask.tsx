import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Keyboard, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { TypingIndicator } from '@/features/ask/TypingIndicator';
import { friendlyError, useLoader } from '@/lib/useLoader';
import { ask, loadMostAsked, reportQuestion, type AskReply, type AskTurn } from '@/services/askService';
import { useAuth } from '@/features/auth/AuthProvider';
import { firstName } from '@/features/auth/validation';
import { personalize, stripName } from '@/features/ask/askText';
import { colors, layout, radius, space, type as typeScale } from '@/theme';

type Message =
  | { id: number; from: 'me'; text: string }
  | { id: number; from: 'bot'; pending: true }
  | { id: number; from: 'bot'; pending?: false; reply: AskReply; reported?: 'sending' | string }
  | { id: number; from: 'bot'; pending?: false; error: string; question?: string };

export default function AskScreen() {
  // focus: opened from the Home search bar. q + n: a question tapped on Home (n makes each tap new).
  const { focus, q, n } = useLocalSearchParams<{ focus?: string; q?: string; n?: string }>();
  const handled = useRef<string | undefined>(undefined);
  const { profile } = useAuth();
  const name = profile ? firstName(profile.full_name) : '';
  const fullName = profile?.full_name ?? '';
  const { data: suggestions } = useLoader(loadMostAsked);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const nextId = useRef(1);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const followLatest = useRef(true);
  const sending = useRef(false);

  // Opened from the Home search bar: put the cursor straight in the box.
  useFocusEffect(
    useCallback(() => {
      if (focus) setTimeout(() => input.current?.focus(), 250);
    }, [focus]),
  );

  const update = (id: number, m: Message) => setMessages((all) => all.map((x) => (x.id === id ? m : x)));

  const waiting = messages.some((m) => 'pending' in m && m.pending);

  const send = async (text = draft) => {
    const question = text.trim();
    // One question at a time, so the history sent with the next one includes this answer.
    if (question.length < 2 || sending.current) return;
    sending.current = true;
    followLatest.current = true;
    setDraft('');
    Haptics.selectionAsync();
    const me = nextId.current++;
    const bot = nextId.current++;
    // The last few turns go with the question so follow-ups make sense. Names are never sent.
    const history: AskTurn[] = messages.flatMap((m): AskTurn[] =>
      m.from === 'me' ? [{ role: 'user', text: m.text }] : 'reply' in m ? [{ role: 'bot', text: m.reply.text }] : [],
    );
    setMessages((all) => [...all, { id: me, from: 'me', text: question }, { id: bot, from: 'bot', pending: true }]);
    try {
      const reply = await ask(question, history, fullName);
      update(bot, { id: bot, from: 'bot', reply });
      AccessibilityInfo.announceForAccessibility(personalize(reply.text, name));
    } catch (e) {
      update(bot, { id: bot, from: 'bot', error: friendlyError(e), question });
    } finally {
      sending.current = false;
    }
  };

  useEffect(() => {
    if (!q || n === handled.current) return;
    handled.current = n;
    send(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per tapped question, not when send changes
  }, [q, n]);

  // The composer rises with the keyboard; keep the newest reply visible above it.
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => scroll.current?.scrollToEnd({ animated: true }));
    return () => sub.remove();
  }, []);

  const report = async (m: Extract<Message, { reply: AskReply }>) => {
    if (m.reply.kind !== 'unknown' || m.reported) return;
    update(m.id, { ...m, reported: 'sending' });
    try {
      update(m.id, { ...m, reported: await reportQuestion(stripName(m.reply.question, fullName)) });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      update(m.id, { ...m, reported: undefined });
      setMessages((all) => [...all, { id: nextId.current++, from: 'bot', error: friendlyError(e) }]);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      <View style={styles.head}>
        {/* Same width as the button, so the title stays optically centred. */}
        <View style={styles.headSide} />
        <AppText variant="largeTitle" accessibilityRole="header" style={styles.title}>Ask Me</AppText>
        <Pressable
          onPress={() => {
            Haptics.selectionAsync();
            router.push('/most-asked');
          }}
          accessibilityRole="button"
          accessibilityLabel="Most asked questions"
          hitSlop={4}
          style={({ pressed }) => [styles.headSide, styles.headButton, pressed && styles.headButtonPressed]}>
          <Feather name="trending-up" size={18} color={colors.navy} />
        </Pressable>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          ref={scroll}
          style={styles.flex}
          contentContainerStyle={styles.chat}
          keyboardShouldPersistTaps="handled"
          onScroll={({ nativeEvent: e }) => { followLatest.current = e.contentSize.height - e.layoutMeasurement.height - e.contentOffset.y < 80; }}
          scrollEventThrottle={100}
          onContentSizeChange={() => { if (followLatest.current && messages.length) scroll.current?.scrollToEnd({ animated: true }); }}>
          {messages.length === 0 && (
            <Animated.View entering={FadeIn.duration(300)} style={styles.empty}>
              <Image source={require('../../assets/images/logo-mark.png')} style={styles.logo} contentFit="contain" accessible={false} />
              <AppText variant="title" style={styles.center}>What do you need on campus?</AppText>
              <AppText variant="small" color={colors.textMuted} style={styles.center}>Places, timings, fees and clubs. Ask in English, Hindi or Hinglish.</AppText>
              <View style={styles.suggestions}>
                {(suggestions?.length ? suggestions.slice(0, 4) : ['Where is the library?', 'How do I join a club?', 'How do I pay my fees?']).map((question) => (
                  <Pressable key={question} onPress={() => send(question)} accessibilityRole="button" style={styles.suggestion}>
                    <AppText variant="smallMedium" style={styles.flex}>{question.replace(/^\[Sample\]\s*/, '')}</AppText>
                    <Feather name="arrow-up-right" size={16} color={colors.blueText} />
                  </Pressable>
                ))}
              </View>
            </Animated.View>
          )}

          {messages.map((m) => (
            <Animated.View key={m.id} entering={FadeInDown.duration(220)} style={m.from === 'me' ? styles.rowMe : styles.rowBot}>
              {m.from === 'me' ? (
                <View style={[styles.bubble, styles.bubbleMe]} accessible accessibilityLabel={`You: ${m.text}`}>
                  <AppText color={colors.onPrimary}>{m.text}</AppText>
                </View>
              ) : 'pending' in m && m.pending ? (
                <View style={[styles.bubble, styles.bubbleBot]} accessibilityLabel="Looking for an answer">
                  <TypingIndicator />
                </View>
              ) : 'error' in m ? (
                <View style={[styles.bubble, styles.bubbleBot]}>
                  <AppText color={colors.danger}>{m.error}</AppText>
                  {!!m.question && <Pressable disabled={waiting} onPress={() => send(m.question)} accessibilityRole="button" style={styles.action}><AppText variant="smallMedium" color={colors.blueText}>Try again</AppText></Pressable>}
                </View>
              ) : 'reply' in m ? (
                <BotReply message={m} name={name} onReport={() => report(m)} />
              ) : null}
            </Animated.View>
          ))}
        </ScrollView>

        <View style={styles.composerWrap}>
          <View style={styles.composer}>
            <TextInput
              ref={input}
              value={draft}
              onChangeText={setDraft}
              placeholder="Ask anything..."
              placeholderTextColor={colors.textFaint}
              accessibilityLabel="Your question"
              multiline
              maxLength={300}
              style={styles.input}
              onSubmitEditing={() => send()}
              blurOnSubmit
              returnKeyType="send"
            />
            <Pressable
              onPress={() => send()}
              disabled={draft.trim().length < 2 || waiting}
              accessibilityRole="button"
              accessibilityLabel="Send question"
              style={[styles.send, (draft.trim().length < 2 || waiting) && styles.sendOff]}>
              <Feather name="arrow-up" size={20} color={colors.onPrimary} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function BotReply({ message, name, onReport }: {
  message: Extract<Message, { reply: AskReply }>;
  name: string;
  onReport: () => void;
}) {
  const { reply, reported } = message;
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const copy = async () => {
    try {
      const success = await Clipboard.setStringAsync(personalize(reply.text, name));
      if (!success) throw new Error('Clipboard unavailable');
      setCopied(true); setCopyError(false);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
      AccessibilityInfo.announceForAccessibility('Answer copied');
    } catch { setCopyError(true); }
  };
  return (
    <Animated.View entering={FadeIn.duration(180)} style={[styles.bubble, styles.bubbleBot]} accessibilityLiveRegion="polite">
      {reply.kind === 'answer' ? (
        <>
          {!!reply.intro && <AppText variant="smallMedium" color={colors.textMuted}>{reply.intro}</AppText>}
          <AppText selectable>{personalize(reply.text, name)}</AppText>
          {reply.placeId && (
            <Pressable
              onPress={() => router.push({ pathname: '/place/[id]', params: { id: reply.placeId! } })}
              accessibilityRole="link"
              style={styles.action}>
              <Feather name="map-pin" size={15} color={colors.blueText} />
              <AppText variant="smallMedium" color={colors.blueText}>Show location</AppText>
            </Pressable>
          )}
        </>
      ) : (
        <>
          <AppText selectable>{personalize(reply.text, name)}</AppText>
          {reported && reported !== 'sending' ? (
            <AppText variant="small" color={colors.successText} style={styles.reported}>{reported}</AppText>
          ) : (
            <Pressable onPress={onReport} disabled={reported === 'sending'} accessibilityRole="button" style={styles.action}>
              <Feather name="send" size={15} color={colors.blueText} />
              <AppText variant="smallMedium" color={colors.blueText}>
                {reported === 'sending' ? 'Sending…' : 'Tell us this question'}
              </AppText>
            </Pressable>
          )}
        </>
      )}
      <Pressable onPress={copy} accessibilityRole="button" accessibilityLabel={copied ? 'Answer copied' : 'Copy answer'} style={styles.copy}>
        <Feather name={copied ? 'check' : 'copy'} size={13} color={colors.textMuted} />
        <AppText variant="caption" color={colors.textMuted}>{copied ? 'Copied' : 'Copy'}</AppText>
      </Pressable>
      {copyError && <AppText variant="caption" color={colors.danger}>Could not copy. Long press the answer to select it.</AppText>}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: layout.screenPadding,
    paddingTop: space.sm,
    paddingBottom: space.md - 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { flex: 1, textAlign: 'center' },
  headSide: { width: 40, height: 40 },
  headButton: { borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  headButtonPressed: { backgroundColor: colors.surfaceMuted },
  chat: { padding: layout.screenPadding, gap: space.sm + 2, flexGrow: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm, paddingVertical: space.lg },
  suggestions: { width: '100%', maxWidth: 420, gap: space.sm, marginTop: space.md },
  suggestion: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: layout.minTouch, padding: space.md - 4, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  logo: { width: 56, height: 56, marginBottom: space.sm },
  rowMe: { alignItems: 'flex-end' },
  rowBot: { alignItems: 'flex-start' },
  bubble: { maxWidth: '86%', paddingHorizontal: space.md - 2, paddingVertical: space.sm + 2, gap: 4 },
  bubbleMe: { backgroundColor: colors.navy, borderRadius: radius.lg, borderBottomRightRadius: 6 },
  bubbleBot: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, borderBottomLeftRadius: 6 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, marginTop: 4, paddingTop: space.sm, borderTopWidth: 1, borderTopColor: colors.border },
  reported: { marginTop: 4 },
  copy: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start', paddingRight: 12 },
  // Floating pill like a search bar: no top border, soft shadow, round send button inside on the right.
  composerWrap: { paddingHorizontal: layout.screenPadding, paddingTop: space.sm, paddingBottom: space.lg, backgroundColor: colors.background },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 58,
    paddingLeft: space.lg - 4,
    paddingRight: 7,
    paddingVertical: 7,
    borderRadius: 32,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.text,
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  input: { flex: 1, ...typeScale.body, color: colors.text, maxHeight: 110, paddingVertical: space.sm, outlineStyle: 'none' } as object,
  send: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.text },
  sendOff: { backgroundColor: colors.textFaint },
});
