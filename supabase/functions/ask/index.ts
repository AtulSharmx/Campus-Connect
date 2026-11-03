// Ask Me with AI (Groq). The Groq key lives only in Supabase secrets (GROQ_API_KEY), never in the app.
// Flow: check the student is signed in and under today's limit -> AI reads the question (any of
// English / Hindi / Hinglish) -> search the team's verified answers -> AI writes the reply from
// those answers only. Any failure returns { kind: 'fallback' } and the app uses plain search.
import { createClient } from 'npm:@supabase/supabase-js@2';

import { answerPrompt, factsMessage, pickLang, readJson, scrub, tidy, UNDERSTAND_PROMPT, type Fact } from './prompts.ts';

const MODEL = Deno.env.get('GROQ_MODEL') ?? 'openai/gpt-oss-20b';
const MIN_SCORE = 0.3; // looser than plain search: the AI still refuses facts that do not fit

// The web build (admin website, dev preview) calls from a browser, which needs CORS headers.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

async function groq(system: string, user: string): Promise<string | undefined> {
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${Deno.env.get('GROQ_API_KEY')}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(12_000),
    body: JSON.stringify({
      model: MODEL, temperature: 0, max_tokens: 700, reasoning_effort: 'low', response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    }),
  });
  if (!r.ok) throw new Error(`groq ${r.status}`);
  return (await r.json()).choices?.[0]?.message?.content;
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
  const question = scrub(String(body?.question ?? ''));
  if (question.length < 2) return json({ kind: 'fallback' });

  try {
    const { data: allowed, error: quotaError } = await db.rpc('ai_take_quota');
    if (quotaError) return json({ error: 'not signed in' }, 401);
    if (!allowed || !Deno.env.get('GROQ_API_KEY')) return json({ kind: 'fallback' });

    const understood = readJson<{ lang?: string; search?: string }>(await groq(UNDERSTAND_PROMPT, question)) ?? {};
    const lang = pickLang(question, understood.lang);

    // Search with the student's words and with the AI's English search words; keep the best of both.
    const queries = [question, scrub(understood.search ?? '')].filter((q) => q.length >= 2);
    const found = new Map<string, { kind: string; id: string; score: number; title: string; answer: string | null; place_id: string | null }>();
    for (const q of queries) {
      const { data } = await db.rpc('ask_search', { p_query: q });
      for (const row of data ?? []) {
        if (row.score >= MIN_SCORE && (found.get(row.id)?.score ?? 0) < row.score) found.set(row.id, row);
      }
    }
    const top = [...found.values()].sort((a, b) => b.score - a.score).slice(0, 3);
    if (!top.length) return json({ kind: 'unknown', lang });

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

    const reply = readJson<{ found?: boolean; answer?: string; fact?: number }>(await groq(answerPrompt(lang), factsMessage(question, facts)));
    if (!reply?.found || !reply.answer) return json({ kind: 'unknown', lang });
    const used = top[(reply.fact ?? 1) - 1] ?? top[0];
    return json({ kind: 'answer', lang, text: tidy(reply.answer), placeId: used.place_id });
  } catch {
    return json({ kind: 'fallback' });
  }
});
