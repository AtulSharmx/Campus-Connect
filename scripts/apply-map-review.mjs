// Targeted review only: node scripts/apply-map-review.mjs [--apply]
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
const plan = JSON.parse(fs.readFileSync('supabase/data/campus-directions-2026-11-07.json', 'utf8'));
const names = ['Punjab National Bank ATM', 'Girls hostel', 'Mess', 'SGT Hospital', 'C.V. Raman P.G. Hostel', 'SGT University Gym'];
const snapshot = JSON.parse(fs.readFileSync('private/research/places-before-map-review.json', 'utf8'));
const fixedIds = ['c88ab59b-40eb-42fc-bf4c-fb48ea851be1', 'fa3a070b-75f4-4449-968c-4e952f8fbe20', 'f8aee1cc-21de-44ce-9845-5b1272e60ccf', '67147eb7-cbdc-4c23-b28a-4da1ae10711a'];
const targets = names.map((name, i) => {
  const old = snapshot.find(p => p.id === fixedIds[i]);
  const fields = plan.places.find(p => p.name === name || p.name === old?.name);
  assert.ok(fields, `Missing plan entry: ${name}`);
  return { old, fields };
});
if (!process.argv.includes('--apply')) {
  console.log(JSON.stringify(targets.map(t => t.fields), null, 2));
  process.exit(0);
}
for (const f of ['.env', '.env.admin.local']) process.loadEnvFile(f);
const db = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { data: before, error } = await db.from('places').select('*');
if (error) throw error;
const { data: faqs, error: fe } = await db.from('faq_cards').select('*');
if (fe) throw fe;
fs.writeFileSync(`private/research/map-review-backup-${Date.now()}.json`, JSON.stringify({ places: before, faqs }, null, 2));
const ids = new Map();
const changed = [];
for (const { old, fields } of targets) {
  const { aliases = [], ...values } = fields;
  const existing = old ? before.find(p => p.id === old.id) : before.find(p => [values.name, ...aliases].includes(p.name));
  if (old) for (const key of ['name', 'block', 'floor', 'room', 'directions_note', 'opening_hours', 'is_published']) assert.deepEqual(existing[key], old[key], `Concurrent change: ${old.name}/${key}`);
  const value = { ...values, is_published: true, is_sample: false };
  let query;
  if (existing) {
    query = db.from('places').update(value).eq('id', existing.id);
    for (const key of ['name', 'block', 'floor', 'room', 'directions_note', 'opening_hours', 'is_published']) query = existing[key] === null ? query.is(key, null) : query.eq(key, existing[key]);
  } else query = db.from('places').insert(value);
  const { data, error: e } = await query.select('*').single();
  if (e) throw e;
  for (const [k, v] of Object.entries(value)) assert.deepEqual(data[k], v);
  ids.set(values.name, data.id);
  changed.push(data.name);
}
const answers = {
  'Where is the ATM?': 'The PNB ATM is at the public-road crossing between the A/E Block side and the medical-campus side, beside Punjab National Bank. The exact gate number and ATM entrance are not confirmed.',
  'Is there a medical room or hospital?': 'SGT Hospital is a separate hospital complex on the medical-campus side, near the internal-road roundabout and Simulation Centre area. It is not inside B Block. Ask hospital reception for the appropriate department, entrance and applicable charges.',
  'Where are the hostels?': 'Nilgiri and Kanchanjanga are neighbouring boys hostel buildings on the E/A campus side. The older campus map marks separate girls hostel buildings in the medical-side residential area: Ganga, Kaveri, Godavari, Krishna, Yamuna, Narmada and Saraswati. C.V. Raman P.G. Hostel is near the mapped university gym. Check current accommodation allocation and entrances with the hostel office.',
};
for (const [question, answer] of Object.entries(answers)) {
  const row = faqs.find(f => f.question_en === question);
  assert.ok(row, `Missing FAQ: ${question}`);
  const value = { answer, is_published: true, data_checked_at: null };
  if (question === 'Where is the ATM?') value.place_id = ids.get('Punjab National Bank ATM');
  const { data, error: e } = await db.from('faq_cards').update(value).eq('id', row.id).eq('answer', row.answer).select('*').single();
  if (e) throw e;
  for (const [k, v] of Object.entries(value)) assert.deepEqual(data[k], v);
}
const { data: after, error: ae } = await db.from('places').select('*');
if (ae) throw ae;
const changedIds = new Set(ids.values());
for (const row of before.filter(p => !changedIds.has(p.id))) assert.deepEqual(after.find(p => p.id === row.id), row, `Unrelated entry changed: ${row.name}`);
assert.ok(after.some(p => p.name === 'New Synergy Ground' && p.is_published));
fs.writeFileSync('private/research/map-review-results.json', JSON.stringify({ checkedAt: new Date().toISOString(), changed, faqUpdates: Object.keys(answers), unrelatedPlacesUnchanged: true, newSynergyPreserved: true }, null, 2));
console.log('Verified six place records, three FAQ answers, unchanged unrelated places and preserved New Synergy Ground.');
