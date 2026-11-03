// Ask Me with AI. AI keys live only in Supabase secrets (GROQ_API_KEY, optional CEREBRAS_API_KEY / GEMINI_API_KEY), never in the app.
// Flow: check the student is signed in and under today's limit -> search the team's verified answers
// (with AI help to read slang / Hindi / typos when unsure) -> AI writes the reply from those answers only.
// Free tiers have per-minute limits, so providers are tried in turn. If all fail, { kind: 'fallback' }
// tells the app to use plain search.
import { createClient } from 'npm:@supabase/supabase-js@2';

import { answerPrompt, factsMessage, pickLang, readJson, scrub, tidy, UNDERSTAND_PROMPT, withTease, type Fact } from './prompts.ts';

const MIN_SCORE = 0.3; // looser than plain search: the AI still refuses facts that do not fit
const SURE_SCORE = 0.6; // a match this good needs no AI help to understand the question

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
  // Last: best wording but slow (about 20-30 s when busy), so it gets a longer timeout.
  { url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', key: 'GEMINI_API_KEY', model: Deno.env.get('GEMINI_MODEL') ?? 'gemini-3.5-flash-lite', timeout: 30_000 },
];

async function groq(system: string, user: string): Promise<string | undefined> {
  for (const p of PROVIDERS) {
    const key = Deno.env.get(p.key)?.trim();
    if (!key) {
      console.log(`ai: ${p.key} not set`);
      continue;
    }
    try {
      const r = await fetch(p.url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout('timeout' in p ? p.timeout : 10_000),
        body: JSON.stringify({
          model: p.model, temperature: 0, max_tokens: 700, response_format: { type: 'json_object' },
          ...(p.model.includes('gpt-oss') || p.model.startsWith('gemini') ? { reasoning_effort: 'low' } : {}),
          messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        }),
      });
      if (r.ok) return (await r.json()).choices?.[0]?.message?.content;
      console.log(`ai: ${p.model} HTTP ${r.status}`); // status only; never the question or the key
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
  const question = scrub(String(body?.question ?? ''));
  if (question.length < 2) return json({ kind: 'fallback' });

  try {
    const { data: allowed, error: quotaError } = await db.rpc('ai_take_quota');
    if (quotaError) return json({ error: 'not signed in' }, 401);
    if (!allowed) return json({ kind: 'fallback' });
    if (!PROVIDERS.some((p) => Deno.env.get(p.key))) {
      // Names only, never values: tells the team which Supabase secret is missing.
      console.log(`ai: no key. set: ${[...new Set(PROVIDERS.map((p) => p.key))].map((k) => `${k}=${Deno.env.get(k) ? 'yes' : 'no'}`).join(' ')}`);
      return json({ kind: 'fallback' });
    }

    // Search with the student's own words first. Only if that is unsure, ask the AI to read the
    // question (slang, typos, Hindi) and search again with its English words. Saves about half the tokens.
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
    let lang = pickLang(question, body?.lang);
    if (Math.max(0, ...[...found.values()].map((r) => r.score)) < SURE_SCORE) {
      const understood = readJson<{ lang?: string; search?: string }>(await groq(UNDERSTAND_PROMPT, question)) ?? {};
      lang = pickLang(question, understood.lang ?? body?.lang);
      await search(scrub(understood.search ?? ''));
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

    const reply = readJson<{ found?: boolean; answer?: string; tease?: string; fact?: number }>(await groq(answerPrompt(lang), factsMessage(question, facts)));
    if (!reply?.found || !reply.answer) return json({ kind: 'unknown', lang });
    const used = top[(reply.fact ?? 1) - 1] ?? top[0];
    return json({ kind: 'answer', lang, text: tidy(withTease(reply.answer, reply.tease)), placeId: used.place_id });
  } catch (e) {
    console.log(`ai: fallback, ${(e as Error).message}`);
    return json({ kind: 'fallback' });
  }
});
