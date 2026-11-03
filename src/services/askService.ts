// Ask Me matching lives here. First the "ask" server function (AI reads the question and words the
// reply, using only the team's verified answers). If it is unavailable, plain search below answers.
import { detectLang, isGreeting, REPLIES, scrub, type Lang } from '@/features/ask/askText';
import { ASK_MATCH_THRESHOLD } from '@/lib/config';
import { unwrap } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import { placeAddress } from './placeService';

export type AskReply =
  | { kind: 'answer'; lang: Lang; intro: string; text: string; placeId: string | null }
  | { kind: 'unknown'; lang: Lang; text: string; question: string };

type AiReply = { kind: 'answer'; lang: Lang; text: string; placeId: string | null } | { kind: 'unknown'; lang: Lang } | { kind: 'fallback' };

export async function ask(question: string): Promise<AskReply> {
  if (isGreeting(question)) {
    const lang = detectLang(question);
    return { kind: 'answer', lang, intro: '', text: REPLIES[lang].greeting, placeId: null };
  }
  const { data } = await supabase.functions.invoke<AiReply>('ask', { body: { question: scrub(question), lang: detectLang(question) } }).catch(() => ({ data: null }));
  if (data?.kind === 'answer') return { ...data, intro: REPLIES[data.lang].intro };
  if (data?.kind === 'unknown') return { kind: 'unknown', lang: data.lang, text: REPLIES[data.lang].dontKnow, question };
  return askPlain(question);
}

async function askPlain(question: string): Promise<AskReply> {
  const lang = detectLang(question);
  const r = REPLIES[lang];
  const results = await supabase.rpc('ask_search', { p_query: question }).then(unwrap);
  const best = results[0];

  if (!best || best.score < ASK_MATCH_THRESHOLD) {
    return { kind: 'unknown', lang, text: r.dontKnow, question };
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
