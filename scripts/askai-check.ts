// Run: npm run check:ai   (needs GROQ_API_KEY in .env; sends a few test questions to Groq)
// Uses made-up TEST facts only, to check language handling, formatting and "no guessing".
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { answerPrompt, pickLang, factsMessage, readJson, tidy, withTease, UNDERSTAND_PROMPT, type Fact, type Lang } from '../supabase/functions/ask/prompts.ts';

const env = fs.readFileSync('.env', 'utf8');
const MODEL = process.env.MODEL ?? 'openai/gpt-oss-20b'; // MODEL=qwen/qwen3.8-27b npm run check:ai tests the backup

// MODEL=gemini-3.5-flash-lite uses Google's OpenAI-compatible endpoint with GEMINI_API_KEY.
const gemini = MODEL.startsWith('gemini');
const key = env.match(new RegExp(`^${gemini ? 'GEMINI' : 'GROQ'}_API_KEY=(.+)$`, 'm'))?.[1]?.trim();
if (!key) throw new Error('API key missing in .env');
const URL = gemini ? 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions' : 'https://api.groq.com/openai/v1/chat/completions';

async function chat(system: string, user: string) {
  const r = await fetch(URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL, temperature: 0, max_tokens: 700, ...(MODEL.includes('gpt-oss') || gemini ? { reasoning_effort: 'low' } : {}), response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    }),
  });
  assert.equal(r.status, 200, await r.clone().text());
  return (await r.json()).choices[0].message.content as string;
}

const FACTS: Fact[] = [
  { title: 'TEST: Library timings', text: 'TEST library is open 8 am to 8 pm, Monday to Saturday. Closed on Sundays.' },
  { title: 'TEST: Washroom in E Block', text: 'There is a washroom on every floor of TEST block.' },
  { title: 'TEST: How to join a club', text: 'Open the club page in Campus Connect. Tap Register and fill the form. The club head contacts you.' },
];

const cases: { q: string; lang: Lang; known: boolean; must?: RegExp }[] = [
  { q: 'bhai library kab tak khuli rehti h', lang: 'hinglish', known: true, must: /8/ },
  { q: 'लाइब्रेरी कब बंद होती है?', lang: 'hi', known: true, must: /8|रविवार/ },
  { q: 'how do i join a club', lang: 'en', known: true, must: /Register/i },
  { q: 'hostel fees kitni hai', lang: 'hinglish', known: false },
  { q: 'bhai washroom kahan hai', lang: 'hinglish', known: true, must: /floor/i },
];

for (const c of cases) {
  await new Promise((r) => setTimeout(r, 12_000)); // free tier: 8k tokens a minute
  const t = Date.now();
  const u = readJson<{ lang: Lang; search: string }>(await chat(UNDERSTAND_PROMPT, c.q));
  assert.ok(u, 'understand step returned JSON');
  const lang = pickLang(c.q, u.lang);
  const a = readJson<{ found: boolean; answer?: string; tease?: string }>(await chat(answerPrompt(lang), factsMessage(c.q, FACTS)));
  assert.ok(a, 'answer step returned JSON');
  console.log(`\n${c.q}\n  lang=${lang} search="${u.search}" (${Date.now() - t}ms)\n  ${a.found ? tidy(withTease(a.answer ?? '', a.tease)).replace(/\n/g, '\n  ') : '[not found]'}`);
  assert.equal(lang, c.lang, 'language');
  assert.equal(a.found, c.known, 'answers only from facts');
  if (c.must) assert.match(a.answer ?? '', c.must);
}
console.log('\nASK AI CHECK OK');
