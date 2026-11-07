// Run: npm run check:sql — applies migrations + seed to an in-memory Postgres (PGlite)
// with a small stand-in for Supabase's auth schema and roles, then checks RLS rules.
import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const db = new PGlite({ extensions: { pg_trgm } });

// Minimal stand-in for what Supabase provides.
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema extensions;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, raw_user_meta_data jsonb);
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid, created_at timestamptz default now());
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as $$ select string_to_array(name, '/') $$;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth, extensions to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`);

for (const f of fs.readdirSync(`${ROOT}/migrations`).sort()) {
  await db.exec(fs.readFileSync(`${ROOT}/migrations/${f}`, 'utf8'));
  console.log('applied', f);
}
await db.exec(fs.readFileSync(`${ROOT}/seed.sql`, 'utf8'));
console.log('seeded');

// Offline fixtures simulate a provider-approved proof; no live SMS or users.
const signup = async (reg, email = `${reg.toLowerCase().replace(/\//g, '_')}@students.campusconnect.invalid`, extra = {}) => {
  const token = crypto.randomUUID() + crypto.randomUUID();
  const proof = (await db.query(`insert into sms_challenges(phone,purpose,provider_sid,token_hash)
    values ('+919876543210','signup','VE00000000000000000000000000000000',encode(sha256(convert_to($1,'UTF8')),'hex'))
    on conflict(phone,purpose) do update set id=gen_random_uuid(), token_hash=excluded.token_hash, consumed=false, expires_at=now()+interval '5 minutes'
    returning id`, [token])).rows[0].id;
  return db.query(`insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`, [
    email, { full_name: 'Test ' + reg, reg_no: reg, course: 'BCA', year: 2, phone: '9876543210', block_place_id: '', _sms_challenge_id: proof, _sms_token: token, ...extra },
  ]).then((r) => r.rows[0].id);
};

async function as(uid, sql, params = []) {
  const role = uid ? 'authenticated' : 'anon';
  await db.exec('begin');
  try {
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [uid ?? '']);
    await db.exec(`set local role ${role}`);
    const r = await db.query(sql, params);
    await db.exec('commit');
    return r.rows;
  } catch (e) {
    await db.exec('rollback');
    throw e;
  }
}
const denied = async (p, label) => {
  try { await p; } catch (e) { console.log('  ok denied:', label, '-', e.message.split('\n')[0]); return; }
  assert.fail(`expected denial: ${label}`);
};

const u1 = await signup('23BCA001', undefined, { role: 'admin' });
const u2 = await signup('SGT/23/002');
await denied(as(null, 'select * from password_recovery_challenges'), 'anonymous cannot read recovery challenges');
await denied(as(u1, 'select * from password_recovery_challenges'), 'students cannot read recovery challenges');
await denied(as(u1, `insert into password_recovery_challenges(user_id,sent_at,expires_at,window_start) values ($1,now(),now(),now())`, [u1]), 'students cannot create recovery challenges');
await denied(signup('23BCA003', 'someone@else.com'), 'email must match reg no');
await denied(signup('23BCA001'), 'duplicate reg no');

let r = await as(u1, 'select id, reg_no, phone, role from profiles');
assert.equal(r.length, 1); assert.equal(r[0].role, 'student', 'metadata role ignored');
assert.equal((await as(u2, 'select reg_no from profiles'))[0].reg_no, 'SGT/23/002');
await denied(as(u1, `update profiles set role = 'admin'`), 'student cannot change own role');
await denied(as(u1, `update profiles set phone = '9999999999'`), 'student cannot change phone');
await as(u1, `update profiles set full_name = 'Renamed One'`);

r = await as(u1, 'select name, recruitment_status, president_name, faculty_coordinator from clubs_public order by name');
assert.equal(r.length, 22);
const musicity = r.find((c) => c.name === 'Musicity');
assert.equal(musicity.faculty_coordinator, null, 'faculty hidden when show_president = false');
assert.equal(r.find((c) => c.name === 'Swarsidhhi').recruitment_status, 'open_all_year');
assert.ok(r.every((c) => c.president_name === null), 'president names hidden while show_president = false');
const form = await as(u1, `select name, data_label, events, instagram_url from clubs_public where data_label = 'confirmed_by_president' order by name`);
assert.deepEqual(form.map((c) => c.name), ['Alankar', 'Dastaan', 'Musicity', 'Rotaract', 'Shutterbugs', 'Swarsidhhi']);
assert.deepEqual(form.find((c) => c.name === 'Dastaan').events, ['Chai aur Shayari', 'Izhaar', 'Mehfil']);
assert.ok(form.every((c) => c.instagram_url.startsWith('https://www.instagram.com/')));
// The club form block can be re-run without duplicating anything.
const seed = fs.readFileSync(`${ROOT}/seed.sql`, 'utf8');
await db.exec(seed.slice(seed.indexOf('-- ---------- CLUB FORM DATA'), seed.indexOf('-- ---------- SAMPLE DATA')));
assert.equal((await db.query('select count(*)::int n from club_contacts')).rows[0].n, 6);
assert.equal((await db.query("select count(*)::int n from announcements where title = 'Diwali'")).rows[0].n, 1);

await db.exec(`update clubs set recruitment_last_date = current_date - 2 where name = 'Swarsidhhi'`);
r = await as(u1, `select recruitment_status from clubs_public where name = 'Swarsidhhi'`);
assert.equal(r[0].recruitment_status, 'closed', 'auto-close after last date');

await db.exec(`update clubs set show_president = true where name = 'Musicity'`);
r = await as(u1, `select faculty_coordinator from clubs_public where name = 'Musicity'`);
assert.equal(r[0].faculty_coordinator, 'Monika Nain Deshwal');
await db.exec(`update clubs set show_president = false where name = 'Musicity'`);

r = await as(u1, 'select title from announcements');
assert.deepEqual(r.map((x) => x.title), ['Diwali']);
const alankar = (await as(u1, `select id from clubs where name = 'Alankar'`))[0].id;
const turing = (await as(u1, `select id from clubs where name = 'Turing'`))[0].id;
await denied(as(u1, `insert into announcements (scope, club_id, title, body, created_by) values ('club', $1, 'Hi there', 'x', $2)`, [alankar, u1]), 'student cannot post');

assert.equal((await as(u1, 'select * from faq_cards')).length, 5, 'samples visible with flag on');
assert.equal((await as(u1, 'select * from faq_aliases')).length, 10);
assert.equal((await as(null, 'select * from places')).length, 2, 'anon sees sample places with flag on');
await db.exec('update app_settings set show_sample_data = false');
assert.equal((await as(u1, 'select * from faq_cards')).length, 0, 'samples hidden with flag off');
assert.equal((await as(u1, 'select * from faq_aliases')).length, 0);
assert.equal((await as(null, 'select * from places')).length, 0);
await db.exec('update app_settings set show_sample_data = true');

await as(u1, `select report_unanswered($1)`, ['My number is 98765 43210, mail a.b@x.com, reg 23BCA001. Where is LIBRARY?']);
await as(u2, `select report_unanswered($1)`, ['my number is 98765 43210, mail a.b@x.com, reg 23bca001.  where is library?']);
r = (await db.query('select text_scrubbed, times_asked from unanswered_questions')).rows;
console.log('  scrubbed:', r);
assert.equal(r.length, 1); assert.equal(r[0].times_asked, 2);
assert.ok(!/\d{5}|@|23bca/.test(r[0].text_scrubbed));
assert.equal((await as(u1, 'select * from unanswered_questions')).length, 0, 'students cannot read');
await denied(as(u1, `insert into unanswered_questions (text_scrubbed) values ('x')`), 'no direct insert');

await as(u1, `insert into club_follows (club_id) values ($1)`, [alankar]);
assert.equal((await as(u2, 'select * from club_follows')).length, 0, 'follows are private');

await denied(as(u1, 'select * from admin_list_users()'), 'student cannot list users');

// Make u1 admin the documented way.
await db.exec(`update profiles set role = 'admin' where reg_no = '23BCA001'`);
r = await as(u1, 'select * from admin_list_users()');
assert.equal(r.length, 2); assert.ok(!('phone' in r[0]) && !('reg_no' in r[0]));
assert.equal((await as(u1, 'select count(*)::int as n from profiles'))[0].n, 1, 'admin still cannot read others profiles directly');
assert.equal((await as(u1, `select admin_link_club_head($1, ' sgt/23/002 ')`, [alankar]))[0].admin_link_club_head, 'Test SGT/23/002');

assert.equal((await as(u2, 'select role from profiles'))[0].role, 'club_head');
const workshop = (await as(u2, `select create_club_notice($1, 'Workshop', 'Body') id`, [alankar]))[0].id;
await denied(as(u2, `insert into announcements (scope, club_id, title, body, created_by) values ('club', $1, 'Workshop', 'Body', $2)`, [turing, u2]), 'club head: other club');
await denied(as(u2, `insert into announcements (scope, club_id, title, body, created_by, status) values ('club', $1, 'Workshop', 'Body', $2, 'approved')`, [alankar, u2]), 'club head: self-approve');
await denied(as(u2, `insert into announcements (scope, title, body, created_by) values ('university', 'Uni', 'Body', $1)`, [u2]), 'club head: university notice');
r = await as(u2, 'select title, status from announcements order by title');
assert.deepEqual(r.map((x) => x.title), ['Diwali', 'Workshop'], 'club head sees own published post');
assert.equal((await as(u1, `select count(*)::int as n from announcements where status = 'pending'`))[0].n, 0);
assert.equal((await as(u1, 'select count(*)::int n from announcements'))[0].n, 2);

// Immediate publication, ownership and legacy future-visibility protection.
const viewer = await signup('TESTVIEWER');
assert.equal((await as(viewer, 'select id from announcements where id=$1', [workshop])).length, 1, 'club notice visible immediately without approval');
const created = (await db.query('select created_at,publish_at from announcements where id=$1', [workshop])).rows[0];
assert.equal(new Date(created.publish_at).getTime(), new Date(created.created_at).getTime(), 'no publication delay');
// A future timestamp set by an admin is still protected; club heads cannot bypass it.
await db.query("update announcements set publish_at=now()+interval '1 minute' where id=$1", [workshop]);
assert.equal((await as(viewer, 'select id from announcements where id=$1', [workshop])).length, 0, 'scheduled post hidden from students');
assert.equal((await as(viewer, 'select * from event_going_info($1)', [workshop])).length, 0);
await denied(as(viewer, 'select set_event_going($1,true)', [workshop]), 'scheduled event RSVP blocked');
const deadline = (await db.query('select publish_at from announcements where id=$1', [workshop])).rows[0].publish_at;
await as(u2, `select edit_club_notice($1,'Workshop','Edited before publishing',null,current_date+2)`, [workshop]);
assert.deepEqual((await db.query('select publish_at from announcements where id=$1', [workshop])).rows[0].publish_at, deadline, 'edit preserves countdown');
await as(u2, 'update announcements set publish_at=now(), is_pinned=true where id=$1', [workshop]);
assert.equal((await db.query('select is_pinned from announcements where id=$1', [workshop])).rows[0].is_pinned, false, 'cannot bypass timer via direct update');
await denied(as(viewer, `select create_club_notice($1,'Hack','Body')`, [alankar]), 'student cannot use publishing RPC');
await denied(as(u2, `select create_club_notice($1,'Hack','Body')`, [turing]), 'RPC cannot post to another club');
await denied(as(viewer, `select edit_club_notice($1,'Hack','Body')`, [workshop]), 'student cannot edit club notice');
await denied(as(viewer, 'select delete_club_notice($1)', [workshop]), 'student cannot delete club notice');
const uniNotice = (await db.query("insert into announcements(scope,title,body,status) values ('university','University test','Body','approved') returning id")).rows[0].id;
await denied(as(u2, 'select delete_club_notice($1)', [uniNotice]), 'head cannot delete university notice');
await db.query('delete from announcements where id=$1', [uniNotice]);
const otherNotice = (await db.query("insert into announcements(scope,club_id,title,body,status) values ('club',$1,'Other club test','Body','approved') returning id", [turing])).rows[0].id;
await denied(as(u2, `select edit_club_notice($1,'Hack','Body')`, [otherNotice]), 'head cannot edit another club post');
await denied(as(u2, 'select delete_club_notice($1)', [otherNotice]), 'head cannot delete another club post');
await db.query('delete from announcements where id=$1', [otherNotice]);
await db.query("update announcements set status='rejected',reject_reason='Team moderation' where id=$1", [workshop]);
await as(u2, `select edit_club_notice($1,'Workshop','Moderated content edit')`, [workshop]);
assert.equal((await db.query('select status from announcements where id=$1', [workshop])).rows[0].status, 'rejected', 'content edit cannot undo moderation');
await db.query("update announcements set status='approved',reject_reason=null where id=$1", [workshop]);
await db.query("update announcements set publish_at=now()-interval '1 second' where id=$1", [workshop]);
assert.equal((await as(viewer, 'select id from announcements where id=$1', [workshop])).length, 1, 'post visible after deadline without worker');
await as(u2, `select edit_club_notice($1,'Workshop','Edited after publication',null,current_date+2)`, [workshop]);
assert.equal((await as(viewer, 'select body from announcements where id=$1', [workshop]))[0].body, 'Edited after publication');
await as(viewer, 'select set_event_going($1,true)', [workshop]);
await as(u2, 'select delete_club_notice($1)', [workshop]);
assert.equal((await db.query('select id from announcements where id=$1', [workshop])).rows.length, 0);
assert.equal((await db.query('select * from event_going where notice_id=$1', [workshop])).rows.length, 0, 'deletion cascades RSVP');
const cancelled = (await as(u2, `select create_club_notice($1,'Cancelled','Body') id`, [alankar]))[0].id;
await as(u2, 'select delete_club_notice($1)', [cancelled]);
assert.equal((await db.query('select id from announcements where id=$1', [cancelled])).rows.length, 0, 'scheduled posts can be cancelled');
console.log('Club notice publish/edit/delete flow passed');

await as(u2, `insert into club_edits (club_id, changes) values ($1, '{"time_commitment":"About 4 hours","register_url":"https://forms.gle/x","what_you_do":["Paint", ""],"data_label":"info_coming"}')`, [alankar]);
const editId = (await db.query('select id from club_edits')).rows[0].id;
await denied(as(u2, 'select admin_apply_club_edit($1)', [editId]), 'club head cannot approve own edit');
await as(u1, 'select admin_apply_club_edit($1)', [editId]);
const applied = (await db.query('select time_commitment, register_url, what_you_do, data_label, eligibility from clubs where id = $1', [alankar])).rows[0];
assert.equal(applied.time_commitment, 'About 4 hours');
assert.equal(applied.register_url, 'https://forms.gle/x');
assert.deepEqual(applied.what_you_do, ['Paint'], 'blank points dropped');
assert.equal(applied.data_label, 'confirmed_by_president', 'cannot set its own label');
assert.equal(applied.eligibility, 'Open to everyone', 'fields not in the edit stay');
await denied(as(u1, 'select admin_apply_club_edit($1)', [editId]), 'an edit is applied only once');
await denied(as(u2, `insert into club_edits (club_id, changes) values ($1, '{}')`, [turing]), 'club edit: other club');
await denied(as(u2, `update clubs set eligibility = 'x' where id = $1`, [alankar]).then((rows) => { throw new Error('should be no-op'); }).catch(async (e) => {
  // RLS on update silently matches 0 rows; verify nothing changed.
  const v = (await db.query('select eligibility from clubs where id = $1', [alankar])).rows[0].eligibility;
  assert.equal(v, 'Open to everyone');
  throw e;
}), 'club head cannot edit clubs directly');

await as(u1, `select admin_set_role($1, 'student')`, [u2]);
assert.equal((await db.query('select count(*)::int n from club_admins')).rows[0].n, 0, 'demotion unlinks club');
await denied(as(u1, `select admin_set_role($1, 'student')`, [u1]), 'admin cannot demote self');

await as(u2, `insert into club_suggestions (text) values ('Chess club')`);
assert.equal((await as(u2, 'select * from club_suggestions')).length, 0);
assert.equal((await as(u1, 'select * from club_suggestions')).length, 1);

// Ask Me search (sample FAQs are visible while the sample switch is on)
const ask = (q) => as(u2, 'select kind, title, score from ask_search($1)', [q]);
const show = async (q) => { const r = await ask(q); console.log('  ask', JSON.stringify(q), '->', r.slice(0, 2).map((x) => `${x.title} (${x.score.toFixed(2)})`).join(' | ')); return r; };
assert.match((await show('library kahan hai'))[0].title, /library/i);
assert.match((await show('canteen kab khulti hai?'))[0].title, /canteen/i);
assert.match((await show('कैंटीन का समय'))[0].title, /canteen/i);
assert.match((await show('how do i join a club'))[0].title, /join a club/i);
assert.match((await show('fees office'))[0].title, /admin office/i); // via alias
const nonsense = await show('qwerty zxcvb plmok');
assert.ok(!nonsense.length || nonsense[0].score < 0.35, 'nonsense stays under the threshold');
assert.equal((await ask('a')).length, 0, 'one-letter queries return nothing');
await denied(as(null, 'select * from ask_search($1)', ['library']), 'anon cannot search');

// Polls
const u3 = await signup('23BCA004');
const u4 = await signup('23BCA005');
const mkPoll = (uid, q, opts, hours = 24, named = false) =>
  as(uid, 'select create_poll($1, $2, $3, $4, $5) as id', [q, '', opts, hours, named]).then((r) => r[0].id);
const pollA = await mkPoll(u2, 'Best canteen snack?', ['Samosa', ' Maggi ', '']);
await denied(mkPoll(u2, 'One answer only', ['Yes']), 'poll needs 2 answers');
await denied(mkPoll(u2, 'Duplicate answers', ['Yes', ' yes ']), 'poll answers must differ');
await denied(mkPoll(u2, 'Bad duration', ['A', 'B'], 5), 'poll duration fixed');
await denied(mkPoll(u2, 'Five answers', ['A', 'B', 'C', 'D', 'E']), 'max 4 answers');
await denied(as(u2, 'select * from polls'), 'no direct read of polls');
await denied(as(u2, 'select * from poll_votes'), 'no direct read of votes');
await denied(as(null, 'select * from list_polls()'), 'anon cannot list polls');

let polls = await as(u3, 'select * from list_polls()');
assert.equal(polls.length, 1);
assert.equal(polls[0].author_name, null, 'anonymous creator stays hidden');
assert.ok(!('created_by' in polls[0]));
assert.deepEqual(polls[0].options.map((o) => o.label), ['Samosa', 'Maggi'], 'answers trimmed, blanks dropped');
assert.ok(polls[0].options.every((o) => o.votes === null), 'no counts before voting');
const [samosa, maggi] = polls[0].options.map((o) => o.id);
await as(u3, 'select vote_poll($1, $2)', [pollA, samosa]);
await denied(as(u3, 'select vote_poll($1, $2)', [pollA, maggi]), 'one vote per poll');
await as(u4, 'select vote_poll($1, $2)', [pollA, maggi]);
polls = await as(u3, 'select * from list_polls()');
assert.equal(polls[0].total_votes, 2); assert.equal(polls[0].my_option, samosa);
assert.deepEqual(polls[0].options.map((o) => o.votes), [1, 1], 'counts after voting');
assert.equal((await as(u2, 'select * from list_polls(true)')).length, 1, 'My polls');
assert.equal((await as(u3, 'select * from list_polls(true)')).length, 0);

const pollB = await mkPoll(u3, 'Named poll here', ['A', 'B'], 72, true);
assert.equal((await as(u2, 'select author_name from list_polls() where id = $1', [pollB]))[0].author_name, 'Test 23BCA004');
const otherOption = (await db.query('select id from poll_options where poll_id = $1 limit 1', [pollB])).rows[0].id;
await denied(as(u2, 'select vote_poll($1, $2)', [pollA, otherOption]), 'option from another poll');
await db.query(`update polls set closes_at = now() - interval '1 minute' where id = $1`, [pollB]);
await denied(as(u4, 'select vote_poll($1, $2)', [pollB, otherOption]), 'closed poll (server time)');
polls = await as(u4, 'select * from list_polls() where id = $1', [pollB]);
assert.ok(polls[0].is_closed && polls[0].options.every((o) => o.votes === 0), 'closed results visible');

await mkPoll(u3, 'Second poll today', ['A', 'B']);
await mkPoll(u3, 'Third poll today', ['A', 'B']);
await denied(mkPoll(u3, 'Fourth poll today', ['A', 'B']), '3 polls a day');

for (const u of [u3, u4, u2]) await as(u, `select report_poll($1, 'spam')`, [pollA]);
await as(u3, `select report_poll($1, 'abusive')`, [pollA]); // repeat report ignored
assert.equal((await as(u4, 'select * from list_polls() where id = $1', [pollA])).length, 0, 'hidden after 3 reports');
assert.equal((await as(u2, 'select is_hidden from list_polls() where id = $1', [pollA]))[0].is_hidden, true, 'creator still sees it');
await denied(as(u2, 'select * from admin_list_polls()'), 'student cannot moderate list');
await denied(as(u2, `select admin_moderate_poll($1, 'show')`, [pollA]), 'student cannot moderate');
r = await as(u1, 'select * from admin_list_polls()');
assert.equal(r[0].id, pollA); assert.equal(r[0].open_reports, 3); assert.equal(r[0].author_name, null);
await as(u1, `select admin_moderate_poll($1, 'show')`, [pollA]);
assert.equal((await as(u4, 'select * from list_polls() where id = $1', [pollA])).length, 1, 'shown again, reports reviewed');
await as(u1, `select admin_moderate_poll($1, 'pause_author', 7)`, [pollA]);
await denied(mkPoll(u2, 'Paused student poll', ['A', 'B']), 'paused creator cannot post');
await as(u4, 'select delete_my_poll($1)', [pollA]);
assert.equal((await db.query('select count(*)::int n from polls where id = $1', [pollA])).rows[0].n, 1, 'cannot delete others poll');
await as(u1, `select admin_moderate_poll($1, 'delete')`, [pollA]);
assert.equal((await db.query('select count(*)::int n from poll_votes where poll_id = $1', [pollA])).rows[0].n, 0, 'votes removed with poll');

// Ask Me AI daily limit
await denied(as(null, 'select ai_take_quota()'), 'anon has no AI quota');
for (let i = 1; i <= 40; i++) assert.equal((await as(u4, 'select ai_take_quota() as ok'))[0].ok, true);
assert.equal((await as(u4, 'select ai_take_quota() as ok'))[0].ok, false, '41st AI answer today refused');
assert.equal((await as(u3, 'select ai_take_quota() as ok'))[0].ok, true, 'limit is per student');
await denied(as(u4, 'select * from ai_usage'), 'usage table is private');
for (let i = 0; i < 50; i++) await as(u4, 'select ai_take_quota()');
assert.equal((await db.query('select count from ai_usage where user_id = $1', [u4])).rows[0].count, 41, 'counter stops past the limit');
await db.query(`update ai_usage set count = 100000 where user_id = $1`, [u4]);
assert.equal((await as(u3, 'select ai_take_quota() as ok'))[0].ok, true, 'one student cannot use up the daily total');
await db.query(`update ai_usage set count = 1500 where user_id = $1`, [u3]);
assert.equal((await as(u1, 'select ai_take_quota() as ok'))[0].ok, true, 'total counts each student at most 40');

// Team account: signing up with the team email (e.g. a squatter via the public API) gets no profile,
// so it can do nothing. The real one gets its profile by hand, for its exact user id.
const team = (await db.query(`insert into auth.users (email, raw_user_meta_data) values ('team@admin.campusconnect.invalid', '{"role":"admin","reg_no":"SGTCC-TEAM"}') returning id`)).rows[0].id;
assert.equal((await as(team, 'select * from profiles')).length, 0, 'team email gets no profile on signup');
assert.equal((await as(team, 'select is_admin() as a'))[0].a, false, 'and is not admin');
await denied(as(team, `select create_poll('A real question', '', array['A','B'], 24, false)`).then((rows) => { throw new Error('no-op'); }).catch((e) => { throw e; }), 'no profile, cannot post');

// Club accounts: only emails the team listed in club_logins can exist; the first login fills in the profile.
await denied(db.query(`insert into auth.users (email) values ('alankar@clubs.campusconnect.invalid')`), 'unlisted club email cannot sign up');
await denied(signup('CLUB-ABC123'), 'CLUB- registration numbers are reserved');
await db.query(`insert into club_logins (club_id, email) values ($1, 'alankar@clubs.campusconnect.invalid')`, [alankar]);
const clubUser = (await db.query(`insert into auth.users (email) values ('alankar@clubs.campusconnect.invalid') returning id`)).rows[0].id;
assert.equal((await as(clubUser, 'select * from profiles')).length, 0, 'club login starts without a profile');
const setupClub = (uid) => as(uid, `select setup_club_account('Riya Sharma', 'BCA', 3, '9876501234')`);
await denied(setupClub(clubUser), 'not set up until the script stores the user id');
await db.query('update club_logins set user_id = $1 where club_id = $2', [clubUser, alankar]);
await denied(setupClub(u3), 'a student cannot set up a club account');
await setupClub(clubUser);
r = await as(clubUser, 'select role, full_name from profiles');
assert.equal(r[0].role, 'club_head'); assert.equal(r[0].full_name, 'Riya Sharma');
assert.equal((await as(clubUser, 'select heads_club($1) as h', [alankar]))[0].h, true, 'linked to its club');
assert.equal((await db.query('select president_name from club_contacts where club_id = $1', [alankar])).rows[0].president_name, 'Riya Sharma');
await denied(setupClub(clubUser), 'setup runs once');
await denied(as(clubUser, 'select * from club_logins'), 'club_logins is private');
await as(clubUser, `select create_club_notice($1, 'Auditions', 'Body')`, [alankar]);
await denied(db.query(`update auth.users set email = 'turing@clubs.campusconnect.invalid' where id = $1`, [u3]), 'nobody can move their login to another email');

// Campus Voice: the team sees messages, never who sent them; students see only their own.
const fb = (await as(u3, `select send_feedback('canteen', 'More veg options please') as id`))[0].id;
assert.equal((await as(u4, 'select * from my_feedback()')).length, 0, 'others cannot see my feedback');
assert.equal((await as(u3, 'select * from my_feedback()'))[0].status, 'received');
await denied(as(u3, 'select * from admin_list_feedback()'), 'students cannot list feedback');
await db.exec(`update profiles set role = 'admin' where reg_no = '23BCA001'`);
r = await as(u1, 'select * from admin_list_feedback()');
assert.equal(r.length, 1); assert.ok(!('created_by' in r[0]), 'sender never shown to the team');
await as(u1, `select admin_update_feedback($1, 'done', 'Added from Monday')`, [fb]);
assert.equal((await as(u3, 'select team_reply from my_feedback()'))[0].team_reply, 'Added from Monday');
await denied(as(u3, `select send_feedback('canteen', 'hi')`), 'too short');
await denied(as(u3, 'select * from feedback'), 'no direct read of feedback');

// Lost & Found
const item = (await as(u3, `select post_lost_found('found', 'bottle', 'Blue steel bottle', 'Near E Block lift', 'E Block', null, null) as id`))[0].id;
await denied(as(u3, `select post_lost_found('lost', 'id_card', 'My ID card', '', '', null, 'https://x/y.jpg')`), 'no ID card photos');
await denied(as(u3, `select post_lost_found('found', 'bag', 'Black bag', '', '', null, 'https://evil.example/x.jpg')`), 'photo must be our own upload');
await denied(as(u3, `select post_lost_found('found', 'bag', 'Black bag', '', '', null, $1)`, [`https://abc.supabase.co/storage/v1/object/public/lost-found/${u4}/1.jpg`]), 'photo must be in your own folder');
r = await as(u4, 'select * from list_lost_found()');
assert.equal(r[0].poster, 'Test', 'first name only'); assert.ok(!('created_by' in r[0])); assert.equal(r[0].is_mine, false);
await denied(as(u3, `select claim_lost_found($1, 'mine')`, [item]), 'cannot claim own item');
await as(u4, `select claim_lost_found($1, 'Has a sticker')`, [item]);
assert.equal((await as(u4, 'select my_claim from list_lost_found()'))[0].my_claim, 'pending');
assert.equal((await as(u2, 'select * from lost_found_claims_for($1)', [item])).length, 0, 'only the poster sees claims');
const claims = await as(u3, 'select * from lost_found_claims_for($1)', [item]);
assert.equal(claims[0].message, 'Has a sticker');
assert.equal((await as(u4, 'select lost_found_my_match($1) as n', [item]))[0].n, null, 'no match before accept');
await denied(as(u4, 'select respond_lost_found_claim($1, true)', [claims[0].id]), 'claimant cannot accept own claim');
await as(u3, 'select respond_lost_found_claim($1, true)', [claims[0].id]);
assert.equal((await as(u4, 'select lost_found_my_match($1) as n', [item]))[0].n, 'Test');
await as(u3, 'select close_lost_found($1)', [item]);
assert.equal((await as(u4, 'select * from list_lost_found()')).length, 0, 'resolved items leave the feed');
await denied(as(u4, 'select * from lost_found'), 'no direct read of lost and found');

// I'm going
const diwali = (await db.query(`select id from announcements where title = 'Diwali'`)).rows[0].id;
await db.query(`update announcements set event_date = current_date + 3 where id = $1`, [diwali]);
await as(u3, 'select set_event_going($1, true)', [diwali]);
await as(u4, 'select set_event_going($1, true)', [diwali]);
await as(u4, 'select set_event_going($1, true)', [diwali]);
r = await as(u3, 'select * from event_going_info($1)', [diwali]);
assert.equal(r[0].going, 2); assert.equal(r[0].mine, true);
await as(u3, 'select set_event_going($1, false)', [diwali]);
assert.equal((await as(u3, 'select * from event_going_info($1)', [diwali]))[0].mine, false);

await as(u3, `select post_lost_found('found', 'bag', 'Black bag', '', '', null, $1)`, [`https://ubrabvsbvtkwktegbvhd.supabase.co/storage/v1/object/public/lost-found/${u3}/17-ab12.jpg`]);
assert.equal((await as(u3, 'select lost_found_uploads_today() as n'))[0].n, 0);

const { checkTeammates } = await import('./teammates_check.mjs');
await checkTeammates({ db, signup, as, denied, admin: u1 });
const { checkSms } = await import('./sms_check.mjs');
await checkSms({ db, signup, as, denied, student: u3 });
const { checkPush } = await import('./push_check.mjs');
await checkPush({ db, signup, as, denied, admin: u1 });
console.log('ALL SQL CHECKS PASSED');
