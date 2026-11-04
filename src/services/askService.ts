// Ask Me matching lives here. First the "ask" server function (AI reads the question and words the
// reply, using only the team's verified answers). If it is unavailable, plain search below answers.
import { detectLang, isDistress, isGreeting, isSmallTalk, pickOne, REPLIES, scrub, stripName, type Lang } from '@/features/ask/askText';
import { ASK_MATCH_THRESHOLD } from '@/lib/config';
import { unwrap } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import { placeAddress } from './placeService';

export type AskReply =
  | { kind: 'answer'; lang: Lang; intro: string; text: string; placeId: string | null; followups?: string[] }
  | { kind: 'unknown'; lang: Lang; text: string; question: string };

/** Earlier turns, so the AI understands follow-ups ("aur uska time?"). */
export type AskTurn = { role: 'user' | 'bot'; text: string };

type AiReply = { kind: 'answer' | 'chat' | 'unknown'; lang: Lang; text: string; placeId: string | null; followups?: string[] } | { kind: 'fallback' };

/** Replies may contain {name}; the chat screen fills it in on the phone. The student's own name is removed before sending. */
export async function ask(question: string, history: AskTurn[] = [], fullName = ''): Promise<AskReply> {
  const clean = (t: string) => scrub(stripName(t, fullName));
  const { data } = await supabase.functions
    .invoke<AiReply>('ask', {
      body: { question: clean(question), lang: detectLang(question), history: history.slice(-6).map((t) => ({ role: t.role, text: clean(t.text) })) },
    })
    .catch(() => ({ data: null }));
  if (data && data.kind !== 'fallback') {
    if (data.kind === 'unknown') return { kind: 'unknown', lang: data.lang, text: data.text, question };
    return { kind: 'answer', lang: data.lang, intro: '', text: data.text, placeId: data.placeId, followups: data.followups };
  }
  // AI unavailable. Distress always gets real help; greetings and small talk get a varied reply.
  const lang = detectLang(question);
  if (isDistress(question)) return { kind: 'answer', lang, intro: '', text: REPLIES[lang].distress, placeId: null };
  if (isGreeting(question)) return { kind: 'answer', lang, intro: '', text: pickOne(REPLIES[lang].greetings), placeId: null };
  if (isSmallTalk(question)) return { kind: 'answer', lang, intro: '', text: pickOne(REPLIES[lang].smallTalk), placeId: null };
  return askPlain(question);
}

async function askPlain(question: string): Promise<AskReply> {
  const lang = detectLang(question);
  const r = REPLIES[lang];
  const results = await supabase.rpc('ask_search', { p_query: question }).then(unwrap);
  const best = results[0];

  if (!best || best.score < ASK_MATCH_THRESHOLD) {
    return { kind: 'unknown', lang, text: pickOne(r.dontKnow), question };
  }
  if (best.kind === 'faq') {
    return { kind: 'answer', lang, intro: r.intro, text: best.answer ?? '', placeId: best.place_id };
  }
  // A place matched: describe where it is.
  const place = await supabase.from('places').select('name, block, floor, room, directions_note').eq('id', best.id).maybeSingle().then(unwrap);
  const where = place ? [placeAddress(place), place.directions_note].filter(Boolean).join('. ') : '';
  return {
    kind: 'answer',
    lang,
    intro: r.placeIntro(best.title),
    text: where || 'Exact location details are being checked by the team.',
    placeId: best.id,
  };
}

export async function reportQuestion(question: string): Promise<string> {
  const lang = detectLang(question);
  await supabase.rpc('report_unanswered', { p_text: scrub(question) }).then(unwrap);
  return REPLIES[lang].reported;
}

/** Admin-picked "Most asked" questions (max 8). */
export async function loadMostAsked(): Promise<string[]> {
  const rows = await supabase.from('faq_cards').select('question_en').eq('is_most_asked', true).limit(8).then(unwrap);
  return rows.map((r) => r.question_en);
}
