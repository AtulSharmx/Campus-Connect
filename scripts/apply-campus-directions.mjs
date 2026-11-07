// Preview: node scripts/apply-campus-directions.mjs
// Apply owner-supplied locations: node scripts/apply-campus-directions.mjs --apply
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';
const plan = JSON.parse(fs.readFileSync('supabase/data/campus-directions-2026-11-07.json', 'utf8'));
if (!process.argv.includes('--apply')) {
  console.log(JSON.stringify({ updateOrAdd: plan.places.map(p => p.name), hide: plan.hide, questions: plan.questions }, null, 2));
  process.exit(0);
}
for (const f of ['.env', '.env.admin.local']) if (fs.existsSync(f)) process.loadEnvFile(f);
const url = process.env.EXPO_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error('Missing server credentials; no records changed.');
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const [{ data: places, error: pe }, { data: faqs, error: fe }, { data: notices, error: ne }] = await Promise.all([
  db.from('places').select('*'), db.from('faq_cards').select('*'),
  db.from('announcements').select('id,title,place_id,status,scope').in('title', (plan.notice_links ?? []).map(n => n.title)),
]);
if (pe || fe || ne) throw new Error('Could not read current data; no records changed.');
fs.mkdirSync('private', { recursive: true });
fs.writeFileSync(`private/campus-directions-before-${Date.now()}.json`, JSON.stringify({ places, faqs, notices }, null, 2));
const savedPlaceIds = new Map(places.map(p => [p.name, p.id]));
for (const { aliases = [], ...fields } of plan.places) {
  const matches = places.filter(p => [fields.name, ...aliases].includes(p.name));
  if (matches.length > 1) throw new Error(`Ambiguous existing place: ${fields.name}`);
  const value = { ...fields, is_published: true, is_sample: false, data_checked_at: Object.hasOwn(fields, 'data_checked_at') ? fields.data_checked_at : '2026-11-07' };
  const result = matches.length
    ? await db.from('places').update(value).eq('id', matches[0].id).select('*').single()
    : await db.from('places').insert(value).select('*').single();
  if (result.error) throw new Error(`Could not save ${fields.name}; previous records are backed up.`);
  for (const [k,v] of Object.entries(value)) if (result.data[k] !== v) throw new Error(`Verification failed: ${fields.name}/${k}`);
  savedPlaceIds.set(fields.name, result.data.id);
  console.log(`Saved and checked: ${fields.name}`);
}
for (const name of plan.hide) {
  const { error } = await db.from('places').update({ is_published: false }).eq('name', name);
  if (error) throw new Error(`Could not hide ${name}`);
}
const answers = {
  'Is there a medical room or hospital?': 'SGT Hospital is a separate hospital complex on the medical-campus side, near the internal-road roundabout and Simulation Centre area. It is not inside B Block. Ask hospital reception for the appropriate department, entrance and applicable charges.',
  'Where are the hostels?': 'Nilgiri and Kanchanjanga are neighbouring boys hostel buildings on the E/A campus side. The older campus map marks separate girls hostel buildings in the medical-side residential area: Ganga, Kaveri, Godavari, Krishna, Yamuna, Narmada and Saraswati. C.V. Raman P.G. Hostel is near the mapped university gym. Check current accommodation allocation and entrances with the hostel office.',
  'Where can I collect my courier or parcel?': 'Collect online-delivery parcels from the steps at the PNB bank / ATM location by the public-road crossing between the A/E side and the medical-campus side. This is a pickup spot managed by delivery handlers, not a separate courier shop.',
  'Which blocks are on campus?': 'The campus has Blocks A, B, C, D and E. E Block is the first block on the left after Gate 1. The Law area is beside E Block, on your right when facing the E Block entrance. A Block is further along the main road towards Gate 3, near the parking and basketball court. B, C and D Blocks are on the university side across the public road at Gate 3 (double gate).',
  'Where is the library?': 'Every block, A, B, C, D and E, has its own library. The recorded E Block library location is on the ground floor, towards the labs. Floors and rooms for the other block libraries have not yet been recorded.',
  'Where can I eat on campus?': 'CR means the Chocolate Room outlet/cart on the E Block side near the football ground and Law area. The separate dine-in Chocolate Room is behind B Block in the cafeteria area on the C Block side. Frame on Wheels is another snack truck near the E Block football field. Pizza Slice is in the Nilgiri Hostel area, opposite the Transport Office. The local tea stall is beside the parking in front of A Block. E L & N cafe is outside Gate 1. B Canteen is a separate hospital-side canteen, distinct from the Chocolate Room cafeteria. Other options include Frame Cafe and Amul at the shopping complex, Frame Juice Corner in front of the gym, and Nescafe near the girls hostel area.',
};
for (const faq of faqs) {
  if (faq.question_en === 'Where is the ATM?') {
    const { error } = await db.from('faq_cards').update({ answer: 'The PNB ATM is at the public-road crossing between the A/E Block side and the medical-campus side, beside Punjab National Bank. The exact gate number and ATM entrance are not confirmed.', is_published: true, data_checked_at: null, place_id: savedPlaceIds.get('Punjab National Bank ATM') ?? faq.place_id }).eq('id', faq.id);
    if (error) throw new Error('Could not update PNB ATM FAQ.');
  } else if (answers[faq.question_en]) {
    const { error } = await db.from('faq_cards').update({ answer: answers[faq.question_en], data_checked_at: '2026-11-07' }).eq('id', faq.id).eq('answer', faq.answer);
    if (error) throw new Error(`Could not save FAQ: ${faq.question_en}`);
    console.log(`Updated Ask Me: ${faq.question_en}`);
  }
}
// The old faculty summary says Law is housed inside E Block; keep the location distinction clear.
for (const faq of faqs.filter(f => f.question_en === 'Which faculties are in which block?')) {
  const lawNote = 'Law area: beside E Block, on the right when facing its entrance.';
  const base = faq.answer.replace('Education, Law, ACIC', 'Education, ACIC');
  const answer = base.includes(lawNote) ? base : base + '\n' + lawNote;
  const { error } = await db.from('faq_cards').update({ answer }).eq('id', faq.id).eq('answer', faq.answer);
  if (error) throw new Error('Could not update faculty location summary.');
}
for (const link of plan.notice_links ?? []) {
  const matches = notices.filter(n => n.title === link.title && n.status === 'approved' && n.scope === 'university');
  if (matches.length !== 1) throw new Error(`Expected exactly one approved university notice: ${link.title}`);
  const placeId = savedPlaceIds.get(link.place);
  if (!placeId) throw new Error(`Missing venue: ${link.place}`);
  const notice = matches[0];
  if (notice.place_id === placeId) continue;
  let query = db.from('announcements').update({ place_id: placeId }).eq('id', notice.id);
  query = notice.place_id ? query.eq('place_id', notice.place_id) : query.is('place_id', null);
  const { data, error } = await query.select('place_id').single();
  if (error || data.place_id !== placeId) throw new Error(`Could not link venue: ${link.title}`);
  console.log(`Venue linked and checked: ${link.title} → ${link.place}`);
}
console.log('Campus directions applied. Unknown gate numbers, library floors and club allocations were not guessed.');
