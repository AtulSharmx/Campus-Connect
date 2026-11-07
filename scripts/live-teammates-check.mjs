// Live smoke test with disposable accounts and posts. No real student accounts are changed.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

process.loadEnvFile('.env');
process.loadEnvFile('.env.admin.local');
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
assert.equal(new URL(url).hostname, 'ubrabvsbvtkwktegbvhd.supabase.co');
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, options);
const users = [], posts = [], checks = [];
const unwrap = r => { if (r.error) throw new Error(r.error.message); return r.data; };
const rpc = async (db, fn, args = {}) => unwrap(await db.rpc(fn, args));
const passed = text => { checks.push(text); console.log('PASS:', text); };
const record = () => fs.writeFileSync('private/rollout/teammate-fixtures.json', JSON.stringify({ users: users.map(u => ({ id: u.id, reg: u.reg })), posts }, null, 2));
fs.mkdirSync('private/rollout', { recursive: true });
async function user(prefix) {
  const reg = `${prefix}${Date.now()}`;
  const password = crypto.randomBytes(20).toString('base64url') + '9!';
  const email = `${reg.toLowerCase()}@students.campusconnect.invalid`;
  const created = unwrap(await admin.auth.admin.createUser({ email, password, email_confirm: true,
    user_metadata: { full_name: `${prefix} Rollout`, reg_no: reg, course: 'BCA', year: 2, phone: '9000000000', block_place_id: '' } }));
  const fixture = { id: created.user.id, reg };
  users.push(fixture); record();
  const db = createClient(url, process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY, options);
  unwrap(await db.auth.signInWithPassword({ email, password }));
  return { ...fixture, db };
}
const post = (kind = 'find_members') => ({ p_id: null, p_kind: kind, p_title: 'Temporary teammate rollout check',
  p_details: 'Disposable automated verification post. It will be removed after checks.',
  p_setting: 'online', p_location: 'Test fixture only', p_skills: 'Anyone interested', p_slots: 1, p_date: null });
const requests = (db, id) => rpc(db, 'my_teammate_requests', { p_post: id });
const getPost = (db, id) => rpc(db, 'get_teammate_post', { p_id: id });
let cleaned = false;
try {
  const owner = await user('TMOWN');
  const applicant = await user('TMAPP');
  const moderator = await user('TMMOD');
  unwrap(await admin.from('profiles').update({ role: 'admin' }).eq('id', moderator.id));
  const first = await rpc(owner.db, 'save_teammate_post', post()); posts.push(first); record();
  const second = await rpc(owner.db, 'save_teammate_post', post('find_team')); posts.push(second); record();
  assert((await owner.db.rpc('save_teammate_post', post())).error, 'Two active post cap missing');
  const view = await getPost(applicant.db, first);
  assert.equal(view.title, post().p_title);
  assert(!('owner_id' in view) && !('reg_no' in view) && !('phone' in view));
  assert((await rpc(applicant.db, 'list_teammate_posts')).some(p => p.id === first));
  passed('Both post types publish directly; two-active-post limit; public identity excludes signup details');
  assert((await applicant.db.rpc('request_teammate', { p_post: first, p_message: 'I can help with design', p_contact: '@rollout-app', p_consent: false })).error);
  const reqA = await rpc(applicant.db, 'request_teammate', { p_post: first, p_message: 'I can help with design', p_contact: '@rollout-app', p_consent: true });
  const before = await Promise.all([requests(owner.db, first), requests(applicant.db, first), requests(moderator.db, first)]);
  assert.equal(before[0][0].contact, null); assert.equal(before[1][0].contact, null); assert.equal(before[2].length, 0);
  assert((await applicant.db.from('teammate_contacts').select('*')).error);
  assert((await owner.db.rpc('respond_teammate', { p_request: reqA, p_accept: true, p_contact: '@rollout-owner', p_consent: false })).error);
  assert((await rpc(owner.db, 'my_teammate_notifications')).some(n => n.post_id === first));
  passed('Request notifications and explicit two-sided consent; contact hidden before acceptance and from nonparticipants');
  const reqB = await rpc(moderator.db, 'request_teammate', { p_post: first, p_message: 'I can help with presentation', p_contact: '@rollout-mod', p_consent: true });
  // Deliberately race two acceptance attempts against one remaining spot.
  const races = await Promise.all([reqA, reqB].map(id => owner.db.rpc('respond_teammate', { p_request: id, p_accept: true, p_contact: '@rollout-owner', p_consent: true })));
  assert.equal(races.filter(r => !r.error).length, 1, 'Concurrent accepts exceeded capacity');
  const index = races.findIndex(r => !r.error);
  const winner = index === 0 ? applicant : moderator;
  const winnerRequest = index === 0 ? reqA : reqB;
  const loser = index === 0 ? moderator : applicant;
  assert.equal((await requests(winner.db, first))[0].contact, '@rollout-owner');
  assert.equal((await requests(loser.db, first))[0].contact, null);
  assert.equal((await requests(loser.db, first))[0].status, 'closed');
  assert.equal((await getPost(owner.db, first)).state, 'complete');
  assert((await rpc(winner.db, 'my_teammate_notifications')).some(n => n.post_id === first && /accepted/i.test(n.title)));
  passed('Concurrent acceptance cannot overfill a team; accepted contact exchange and status notifications work');
  await rpc(applicant.db, 'report_teammate_post', { p_post: first, p_reason: 'Disposable report for moderation verification' });
  const moderated = (await rpc(moderator.db, 'admin_teammate_posts')).find(p => p.id === first);
  assert.equal(moderated.reports, 1);
  assert(!JSON.stringify(moderated).includes('@rollout-'));
  await rpc(moderator.db, 'admin_moderate_teammate', { p_post: first, p_action: 'hide' });
  assert.equal(await getPost(applicant.db, first), null);
  assert.equal((await requests(winner.db, first))[0].contact, null);
  await rpc(moderator.db, 'admin_moderate_teammate', { p_post: first, p_action: 'show' });
  await rpc(moderator.db, 'admin_moderate_teammate', { p_post: first, p_action: 'dismiss' });
  await rpc(winner.db, 'withdraw_teammate', { p_request: winnerRequest });
  assert.equal((await requests(owner.db, first)).find(r => r.id === winnerRequest).contact, null);
  await rpc(owner.db, 'manage_teammate_post', { p_post: first, p_action: 'reopen' });
  passed('Report/hide/show/dismiss and withdrawal revoke later contact reads; owner can reopen available spots');
  const req2 = await rpc(applicant.db, 'request_teammate', { p_post: second, p_message: 'I am interested in joining', p_contact: '@rollout-second', p_consent: true });
  await rpc(owner.db, 'respond_teammate', { p_request: req2, p_accept: false });
  assert.equal((await requests(applicant.db, second))[0].status, 'declined');
  assert.equal((await requests(applicant.db, second))[0].contact, null);
  await rpc(owner.db, 'save_teammate_post', { ...post('find_team'), p_id: second, p_title: 'Edited temporary teammate check' });
  assert.equal((await getPost(applicant.db, second)).title, 'Edited temporary teammate check');
  await rpc(owner.db, 'manage_teammate_post', { p_post: second, p_action: 'close' });
  await rpc(owner.db, 'manage_teammate_post', { p_post: second, p_action: 'delete' });
  assert.equal(await getPost(applicant.db, second), null);
  passed('Decline without contact disclosure, edit, complete and delete flow');
} finally {
  for (const id of posts) unwrap(await admin.from('teammate_posts').delete().eq('id', id));
  for (const u of users) unwrap(await admin.auth.admin.deleteUser(u.id));
  const leftovers = posts.length ? unwrap(await admin.from('teammate_posts').select('id').in('id', posts)) : [];
  assert.equal(leftovers.length, 0);
  cleaned = true;
  fs.writeFileSync('private/rollout/live-teammates-results.json', JSON.stringify({ checkedAt: new Date().toISOString(), checks, cleaned }, null, 2));
  console.log('Disposable teammate posts and all three test accounts removed.');
}
console.log('LIVE TEAMMATE CHECKS PASSED');
