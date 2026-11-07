// Owner clarification follow-up: preview by default, --apply to save.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
const plan = JSON.parse(fs.readFileSync('supabase/data/campus-directions-2026-11-07.json', 'utf8'));
const names = ['Punjab National Bank ATM', 'B Canteen (hospital side)', 'Courier pickup (PNB / ATM steps)'];
const targets = names.map(name => plan.places.find(p => p.name === name));
assert.ok(targets.every(Boolean));
if (!process.argv.includes('--apply')) {
  console.log(JSON.stringify(targets, null, 2));
  process.exit(0);
}
for (const f of ['.env', '.env.admin.local']) process.loadEnvFile(f);
const db = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const [{ data: places, error: pe }, { data: faqs, error: fe }] = await Promise.all([
  db.from('places').select('*'), db.from('faq_cards').select('*'),
]);
if (pe || fe) throw pe || fe;
fs.mkdirSync('private/research', { recursive: true });
fs.writeFileSync(`private/research/pnb-clarifications-backup-${Date.now()}.json`, JSON.stringify({ places, faqs }, null, 2));
const changedIds = new Set();
const saved = new Map();
for (const { aliases = [], ...fields } of targets) {
  const matches = places.filter(p => [fields.name, ...aliases].includes(p.name));
  assert.ok(matches.length <= 1, `Ambiguous name: ${fields.name}`);
  const old = matches[0];
  const value = { ...fields, is_published: true, is_sample: false };
  let query = old ? db.from('places').update(value).eq('id', old.id) : db.from('places').insert(value);
  if (old) for (const key of Object.keys(value)) query = old[key] === null ? query.is(key, null) : query.eq(key, old[key]);
  const { data, error } = await query.select('*').single();
  if (error) throw error;
  for (const [k, v] of Object.entries(value)) assert.deepEqual(data[k], v);
  changedIds.add(data.id);
  saved.set(data.name, data.id);
}
const food = faqs.find(f => f.question_en === 'Where can I eat on campus?');
assert.ok(food);
const addition = 'B Canteen is a separate hospital-side canteen, distinct from the Chocolate Room cafeteria.';
const updates = [
  { question_en: food.question_en, answer: food.answer.includes(addition) ? food.answer : `${food.answer}\n${addition}`, place_id: food.place_id, category: food.category },
  { question_en: 'Where can I collect my courier or parcel?', question_hi: 'अपना कूरियर या पार्सल कहाँ से लें?', question_hinglish: 'Courier parcel kahan se collect karna hai?', answer: 'Collect online-delivery parcels from the steps at the PNB bank / ATM location by the public-road crossing between the A/E side and the medical-campus side. This is a pickup spot managed by delivery handlers, not a separate courier shop.', place_id: saved.get('Courier pickup (PNB / ATM steps)'), category: 'Services' },
];
for (const fields of updates) {
  const matches = faqs.filter(f => f.question_en === fields.question_en);
  assert.ok(matches.length <= 1, `Ambiguous FAQ: ${fields.question_en}`);
  const old = matches[0];
  const value = { ...fields, is_published: true, is_sample: false, data_checked_at: '2026-11-07' };
  const query = old ? db.from('faq_cards').update(value).eq('id', old.id).eq('answer', old.answer) : db.from('faq_cards').insert(value);
  const { data, error } = await query.select('*').single();
  if (error) throw error;
  for (const [k, v] of Object.entries(value)) assert.deepEqual(data[k], v);
}
const { data: after, error } = await db.from('places').select('*');
if (error) throw error;
for (const old of places.filter(p => !changedIds.has(p.id))) assert.deepEqual(after.find(p => p.id === old.id), old);
fs.writeFileSync('private/research/pnb-clarifications-results.json', JSON.stringify({ checkedAt: new Date().toISOString(), savedPlaces: names, savedFaqs: updates.map(f => f.question_en), unrelatedPlacesUnchanged: true }, null, 2));
console.log('Verified ATM update, separate B Canteen, courier pickup and two FAQ answers; unrelated places unchanged.');
