// Ask Me with AI. AI keys live only in Supabase secrets (GROQ_API_KEY, optional CEREBRAS_API_KEY / GEMINI_API_KEY), never in the app.
// Flow: signed in and under today's limit -> search the team's verified answers with the student's words
// (if unsure, the AI first reads the message for slang / Hindi / follow-ups) -> the AI replies in a random
// tone, chatting freely but stating campus facts only from those answers.
// Free tiers have per-minute limits, so providers are tried in turn. If all fail, { kind: 'fallback' }
// tells the app to use plain search.
import { createClient } from 'npm:@supabase/supabase-js@2';

import { cleanHistory, isDistress, pickLang, pickTone, readJson, replyMessage, replyPrompt, scrub, tidy, UNDERSTAND_PROMPT, type Fact, type ReplyType } from './prompts.ts';

const MIN_SCORE = 0.3; // looser than plain search: the AI still refuses facts that do not fit
const SURE_SCORE = 0.6; // a match this good needs no AI help to understand the message

// The web build (admin website, dev preview) calls from a browser, which needs CORS headers.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

// Tried in order. When one is at its limit (429), down or slow, the next one answers.
// Each Groq model has its own free limit; Cerebras and Gemini are used only if their keys are set.
const PROVIDERS = [
  { url: 'https://api.groq.com/openai/v1/chat/completions', key: 'GROQ_API_KEY', model: Deno.env.get('GROQ_MODEL') ?? 'openai/gpt-oss-20b' },
  { url: 'https://api.groq.com/openai/v1/chat/completions', key: 'GROQ_API_KEY', model: 'qwen/qwen3.8-27b' },
  { url: 'https://api.cerebras.ai/v1/chat/completions', key: 'CEREBRAS_API_KEY', model: Deno.env.get('CEREBRAS_MODEL') ?? 'gpt-oss-120b' },
  // Best wording and Hindi, so it writes the replies first (see WRITER_ORDER); Groq reads the messages.
  { url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', key: 'GEMINI_API_KEY', model: Deno.env.get('GEMINI_MODEL') ?? 'gemini-3.5-flash-lite', timeout: 12_000 },
];
// Replies: Gemini first, then the Groq models, then Cerebras. If Gemini is busy (503) or slow, the next one answers.
const WRITER_ORDER = [PROVIDERS[3], PROVIDERS[0], PROVIDERS[1], PROVIDERS[2]];

async function ai(system: string, user: string, temperature: number, order = PROVIDERS): Promise<string | undefined> {
  for (const p of order) {
    const key = Deno.env.get(p.key)?.trim();
    if (!key) continue;
    try {
      const r = await fetch(p.url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout('timeout' in p ? p.timeout : 10_000),
        body: JSON.stringify({
          model: p.model, temperature, max_tokens: 700, response_format: { type: 'json_object' },
          ...(p.model.includes('gpt-oss') || p.model.startsWith('gemini') ? { reasoning_effort: 'low' } : {}),
          messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        }),
      });
      if (r.ok) return (await r.json()).choices?.[0]?.message?.content;
      console.log(`ai: ${p.model} HTTP ${r.status}`); // status only; never the message or the key
    } catch (e) {
      console.log(`ai: ${p.model} ${(e as Error).name}`); // timeout or network: try the next one
    }
  }
  throw new Error('no AI provider available');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const auth = req.headers.get('Authorization');
  if (!auth) return json({ error: 'not signed in' }, 401);

  // Acts as the student, so database rules decide what they can read.
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  });

  const body = await req.json().catch(() => ({}));
  // Cut before scrubbing: the scrub regexes get slow on very long input. The app sends at most 300.
  const question = scrub(String(body?.question ?? '').slice(0, 1000));
  const history = cleanHistory(body?.history);
  if (question.length < 1) return json({ kind: 'fallback' });

  try {
    // Keys first, so a missing secret never uses up a student's daily AI answers.
    if (!PROVIDERS.some((p) => Deno.env.get(p.key))) {
      // Names only, never values: tells the team which Supabase secret is missing.
      console.log(`ai: no key. set: ${[...new Set(PROVIDERS.map((p) => p.key))].map((k) => `${k}=${Deno.env.get(k) ? 'yes' : 'no'}`).join(' ')}`);
      return json({ kind: 'fallback' });
    }
    const { data: allowed, error: quotaError } = await db.rpc('ai_take_quota');
    if (quotaError) return json({ error: 'not signed in' }, 401);
    if (!allowed) return json({ kind: 'fallback' });

    type Row = { kind: string; id: string; score: number; title: string; answer: string | null; place_id: string | null };
    const found = new Map<string, Row>();
    const search = async (q: string) => {
      if (q.length < 2) return;
      const { data } = await db.rpc('ask_search', { p_query: q });
      for (const row of (data ?? []) as Row[]) {
        if (row.score >= MIN_SCORE && (found.get(row.id)?.score ?? 0) < row.score) found.set(row.id, row);
      }
    };
    await search(question);
    const hint = typeof body?.lang === 'string' ? body.lang : undefined;
    let lang = pickLang(question, undefined, hint);
    let smallTalk = false;
    if (Math.max(0, ...[...found.values()].map((r) => r.score)) < SURE_SCORE) {
      const context = history.filter((t) => t.role === 'user').slice(-2).map((t) => `Earlier: ${t.text}`).join('\n');
      const u = readJson<{ lang?: string; small_talk?: boolean; search?: string }>(
        await ai(UNDERSTAND_PROMPT, `${context}\nNow: ${question}`.trim(), 0),
      ) ?? {};
      lang = pickLang(question, u.lang, hint);
      smallTalk = !!u.small_talk;
      if (smallTalk) found.clear(); // greetings and jokes need no campus facts
      else await search(scrub(u.search ?? ''));
    }
    // Stress, ragging, feeling unsafe: always bring the counselling and helpline facts, never small talk.
    const distress = isDistress(question);
    if (distress) {
      smallTalk = false;
      await search('counselling support helpline counsellor');
      if (/ragging|harass|bully|threat|रैगिंग/i.test(question)) await search('ragging helpline complaint grievance');
    }
    const top = [...found.values()].sort((a, b) => b.score - a.score).slice(0, distress ? 4 : 3);

    const facts: Fact[] = [];
    for (const r of top) {
      if (r.kind === 'faq') {
        facts.push({ title: r.title, text: r.answer ?? '' });
      } else {
        const { data: p } = await db.from('places').select('name, category, block, floor, room, directions_note, opening_hours').eq('id', r.id).maybeSingle();
        const where = p ? [p.block && `Block ${p.block}`, p.floor && `Floor ${p.floor}`, p.room && `Room ${p.room}`].filter(Boolean).join(', ') : '';
        facts.push({ title: `Place: ${r.title}`, text: [where, p?.directions_note, p?.opening_hours && `Hours: ${p.opening_hours}`].filter(Boolean).join('. ') || 'Location details are being checked.' });
      }
    }

    // ponytail: tone is random per reply and the temperature is warmer for variety; facts stay pinned by the prompt.
    const tone = pickTone(Math.random() * 1000);
    const reply = readJson<{ type?: ReplyType; reply?: string; fact?: number; followups?: unknown }>(
      await ai(replyPrompt(lang, tone), replyMessage(question, facts, history, smallTalk), 0.8, WRITER_ORDER),
    );
    if (!reply?.reply) return json({ kind: 'fallback' });
    const type: ReplyType = smallTalk ? 'chat' : reply.type === 'answer' && top.length ? 'answer' : reply.type === 'unknown' ? 'unknown' : 'chat';
    // Only a valid fact number links a place; a guess could point at the wrong one.
    const i = Number(reply.fact);
    const used = type === 'answer' && Number.isInteger(i) && i >= 1 && i <= top.length ? top[i - 1] : null;
    const followups = distress || !Array.isArray(reply.followups) ? [] : reply.followups
      .filter((f): f is string => typeof f === 'string' && f.trim().length > 2)
      .map((f) => f.trim().slice(0, 80))
      .slice(0, 2);
    return json({ kind: type, lang, text: tidy(reply.reply), placeId: used?.place_id ?? null, followups });
  } catch (e) {
    console.log(`ai: fallback, ${(e as Error).message}`);
    return json({ kind: 'fallback' });
  }
});
