// Explicit live rollout check. Uses disposable fixtures, except the isolated student OTP demo.
// Never run against another project; never print tokens, OTP reset tokens or passwords.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';

process.loadEnvFile('.env');
process.loadEnvFile('.env.admin.local');
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
assert.equal(new URL(url).hostname, 'ubrabvsbvtkwktegbvhd.supabase.co');
const anon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const cli = 'C:/Users/Atul/AppData/Local/npm-cache/_npx/aa8e5c70f9d8d161/node_modules/@supabase/cli-windows-x64/bin/supabase.exe';
const managementToken = fs.readFileSync('C:/Users/Atul/.supabase/access-token', 'utf8').trim();
const demoReg = 'CCOTPDEMO2026';
const headReg = `CCFLOWHEAD${Date.now()}`;
const demoFile = 'private/rollout/otp-demo-account.json';
const noticesOnly = process.argv.includes('--notices-only');
const resultFile = noticesOnly ? 'private/rollout/live-immediate-notices.json' : 'private/rollout/live-results.json';
fs.mkdirSync('private/rollout', { recursive: true });
const results = [];
const ok = label => { results.push(label); console.log('PASS:', label); };
const unwrap = r => { if (r.error) throw new Error(r.error.message); return r.data; };
const rpc = async (db, name, args = {}) => unwrap(await db.rpc(name, args));
const pause = ms => new Promise(r => setTimeout(r, ms));
const password = () => crypto.randomBytes(20).toString('base64url') + '9a!';
const client = () => createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
const login = async (reg, pass) => {
  const db = client();
  const data = unwrap(await db.auth.signInWithPassword({ email: `${reg.toLowerCase()}@students.campusconnect.invalid`, password: pass }));
  return { db, token: data.session.access_token };
};
async function makeUser(reg, name) {
  const pass = password();
  const data = unwrap(await admin.auth.admin.createUser({
    email: `${reg.toLowerCase()}@students.campusconnect.invalid`, password: pass, email_confirm: true,
    user_metadata: { full_name: name, reg_no: reg, course: 'BCA', year: 2, phone: '9000000000', block_place_id: '' },
  }));
  return { id: data.user.id, reg, password: pass };
}
function configureRecovery(regs) {
  const r = spawnSync(cli, ['secrets', 'set', `RECOVERY_TEST_REG_NOS=${regs.join(',')}`, '--remote=ubrabvsbvtkwktegbvhd', '--yes'], {
    encoding: 'utf8', env: { ...process.env, SUPABASE_ACCESS_TOKEN: managementToken,
      SUPABASE_HOME: `${process.cwd()}/private/supabase-cli`, SUPABASE_NO_KEYRING: '1' }, timeout: 90_000,
  });
  if (r.status !== 0) throw new Error('Could not configure the dedicated recovery test allowlist: ' + (r.stderr || r.stdout));
}
async function edge(name, body, token) {
  const res = await fetch(`${url}/functions/v1/${name}`, {
    method: 'POST', headers: { apikey: anon, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body), signal: AbortSignal.timeout(90_000),
  });
  return { status: res.status, data: await res.json() };
}
let demo, head, clubId, noticeId;
try {
  const existing = unwrap(await admin.from('profiles').select('id,full_name').eq('reg_no', demoReg).maybeSingle());
  if (existing) {
    assert(fs.existsSync(demoFile), 'Existing demo registration is not owned by this test');
    demo = JSON.parse(fs.readFileSync(demoFile, 'utf8'));
    assert.equal(existing.id, demo.id);
    assert.equal(existing.full_name, 'OTP Demo Account');
  } else {
    demo = await makeUser(demoReg, 'OTP Demo Account');
    fs.writeFileSync(demoFile, JSON.stringify(demo, null, 2));
  }
  head = await makeUser(headReg, 'Disposable Club Flow Test');
  fs.writeFileSync('private/rollout/disposable-fixtures.json', JSON.stringify({ headId: head.id }, null, 2));
  unwrap(await admin.from('profiles').update({ role: 'club_head' }).eq('id', head.id));
  const club = unwrap(await admin.from('clubs').insert({ name: `Temporary rollout check ${Date.now()}`, is_published: false }).select('id').single());
  clubId = club.id;
  fs.writeFileSync('private/rollout/disposable-fixtures.json', JSON.stringify({ headId: head.id, clubId }, null, 2));
  unwrap(await admin.from('club_admins').insert({ club_id: clubId, user_id: head.id }));
  const student = await login(demoReg, demo.password);
  const leader = await login(headReg, head.password);
  ok('Dedicated student and club-head login; real accounts untouched');
  const draft = { p_club: clubId, p_title: 'Temporary rollout test', p_body: 'Disposable automated verification. This post will be removed.', p_date: '2026-11-08' };
  noticeId = await rpc(leader.db, 'create_club_notice', draft);
  const scheduled = unwrap(await leader.db.from('announcements').select('*').eq('id', noticeId).single());
  assert.equal(scheduled.status, 'approved');
  assert.equal(Date.parse(scheduled.publish_at), Date.parse(scheduled.created_at), 'Posts must publish without any delay');
  assert.equal(unwrap(await student.db.from('announcements').select('id').eq('id', noticeId)).length, 0);
  assert((await student.db.rpc('set_event_going', { p_notice: noticeId, p_going: true })).error);
  await rpc(leader.db, 'edit_club_notice', { p_notice: noticeId, p_title: draft.p_title, p_body: 'Edited by club head', p_date: draft.p_date });
  assert.equal(unwrap(await leader.db.from('announcements').select('publish_at').eq('id', noticeId).single()).publish_at, scheduled.publish_at);
  assert((await student.db.rpc('edit_club_notice', { p_notice: noticeId, p_title: 'Unauthorised edit', p_body: 'Must fail' })).error);
  assert((await student.db.rpc('delete_club_notice', { p_notice: noticeId })).error);
  const otherClub = unwrap(await admin.from('clubs').select('id').neq('id', clubId).limit(1).single());
  assert((await leader.db.rpc('create_club_notice', { ...draft, p_club: otherClub.id })).error);
  const cancelled = await rpc(leader.db, 'create_club_notice', { ...draft, p_title: 'Cancelled rollout test' });
  await rpc(leader.db, 'delete_club_notice', { p_notice: cancelled });
  assert.equal(unwrap(await admin.from('announcements').select('id').eq('id', cancelled)).length, 0);
  ok('Immediate server publication time, editing, deletion and ownership protection');

  // Publish the clearly marked disposable club only for the visibility assertion, then delete the post.
  unwrap(await admin.from('clubs').update({ is_published: true }).eq('id', clubId));
  try {
    const live = unwrap(await student.db.from('announcements').select('id,body').eq('id', noticeId).single());
    assert.equal(live.body, 'Edited by club head');
    await rpc(leader.db, 'edit_club_notice', { p_notice: noticeId, p_title: draft.p_title, p_body: 'Edited after publication', p_date: draft.p_date });
    assert.equal(unwrap(await student.db.from('announcements').select('body').eq('id', noticeId).single()).body, 'Edited after publication');
    await rpc(student.db, 'set_event_going', { p_notice: noticeId, p_going: true });
    await rpc(leader.db, 'delete_club_notice', { p_notice: noticeId });
    assert.equal(unwrap(await student.db.from('announcements').select('id').eq('id', noticeId)).length, 0);
    assert.equal(unwrap(await admin.from('event_going').select('*').eq('notice_id', noticeId)).length, 0);
    noticeId = null;
  } finally {
    unwrap(await admin.from('clubs').update({ is_published: false }).eq('id', clubId));
  }
  ok('Published student visibility, live edit, delete and RSVP cleanup');

  if (!noticesOnly) {
  configureRecovery([demoReg, headReg]);
  let send;
  for (let i = 0; i < 6; i++) {
    send = await edge('password-recovery', { action: 'send', regNo: demoReg });
    if (send.status !== 503) break;
    await pause(2000);
  }
  assert.equal(send.status, 200, JSON.stringify(send.data));
  const challengeId = send.data.challengeId;
  assert.equal(send.data.maskedPhone, '+91 ****** 0000');
  assert.equal((await edge('password-recovery', { action: 'send', regNo: demoReg })).status, 429);
  assert.equal((await edge('password-recovery', { action: 'send', regNo: headReg })).status, 400);
  assert.equal((await edge('password-recovery', { action: 'send', regNo: 'NOTALLOWLISTED' })).status, 400);
  assert.equal((await edge('password-recovery', { action: 'verify', challengeId, code: '000000' })).status, 400);
  const verified = await edge('password-recovery', { action: 'verify', challengeId, code: '123456' });
  assert.equal(verified.status, 200);
  const changedPassword = password();
  const reset = await edge('password-recovery', { action: 'reset', challengeId, resetToken: verified.data.resetToken, password: changedPassword });
  assert.equal(reset.status, 200);
  assert.equal((await edge('password-recovery', { action: 'reset', challengeId, resetToken: verified.data.resetToken, password: changedPassword })).status, 400);
  assert((await client().auth.signInWithPassword({ email: `${demoReg.toLowerCase()}@students.campusconnect.invalid`, password: demo.password })).error);
  demo.password = changedPassword;
  fs.writeFileSync(demoFile, JSON.stringify(demo, null, 2));
  const refreshedStudent = await login(demoReg, demo.password);
  ok('Live OTP masking, resend cooldown, wrong code, reset, old-password denial and single-use token');

  // Expiry and attempt boundaries are tested on this dedicated fixture only.
  unwrap(await admin.from('password_recovery_challenges').update({ sent_at: new Date(Date.now() - 31_000).toISOString() }).eq('user_id', demo.id));
  const expired = await edge('password-recovery', { action: 'send', regNo: demoReg });
  assert.equal(expired.status, 200);
  unwrap(await admin.from('password_recovery_challenges').update({ expires_at: new Date(Date.now() - 1000).toISOString() }).eq('user_id', demo.id));
  assert.equal((await edge('password-recovery', { action: 'verify', challengeId: expired.data.challengeId, code: '123456' })).status, 400);
  unwrap(await admin.from('password_recovery_challenges').update({ sent_at: new Date(Date.now() - 31_000).toISOString() }).eq('user_id', demo.id));
  const attempts = await edge('password-recovery', { action: 'send', regNo: demoReg });
  assert.equal(attempts.status, 200);
  for (let i = 0; i < 5; i++) assert.equal((await edge('password-recovery', { action: 'verify', challengeId: attempts.data.challengeId, code: '000000' })).status, 400);
  assert.equal((await edge('password-recovery', { action: 'verify', challengeId: attempts.data.challengeId, code: '123456' })).status, 400);
  unwrap(await admin.from('password_recovery_challenges').update({ sent_at: new Date(Date.now() - 31_000).toISOString() }).eq('user_id', demo.id));
  assert.equal((await edge('password-recovery', { action: 'send', regNo: demoReg })).status, 429);
  unwrap(await admin.from('password_recovery_challenges').delete().eq('user_id', demo.id));
  ok('Live recovery expiry, five-attempt limit, hourly send cap and privileged-account denial');


  const feedback = await rpc(refreshedStudent.db, 'send_feedback', { p_category: 'app', p_body: 'Temporary automated rollout verification; safe to remove.' });
  try {
    assert((await rpc(refreshedStudent.db, 'my_feedback')).some(r => r.id === feedback));
    assert(!(await rpc(leader.db, 'my_feedback')).some(r => r.id === feedback));
  } finally { unwrap(await admin.from('feedback').delete().eq('id', feedback)); }
  ok('Campus Voice submit, own history and sender privacy');
  const lf = await rpc(refreshedStudent.db, 'post_lost_found', { p_kind: 'found', p_category: 'other', p_title: 'Temporary rollout verification', p_details: 'Disposable test item', p_place: 'Test fixture', p_date: null, p_photo: null });
  try {
    await rpc(leader.db, 'claim_lost_found', { p_item: lf, p_message: 'Disposable test claim' });
    const claims = await rpc(refreshedStudent.db, 'lost_found_claims_for', { p_item: lf });
    assert.equal(claims.length, 1);
    await rpc(refreshedStudent.db, 'respond_lost_found_claim', { p_claim: claims[0].id, p_accept: true });
    await rpc(refreshedStudent.db, 'close_lost_found', { p_item: lf });
    assert.equal(unwrap(await admin.from('lost_found').select('status').eq('id', lf).single()).status, 'resolved');
  } finally { unwrap(await admin.from('lost_found').delete().eq('id', lf)); }
  ok('Lost & Found post, claim, owner acceptance and resolution');
  assert.equal((await edge('ask', { question: 'Hello' })).status, 401);
  for (const [question, lang] of [['How do I log in to the college Wi-Fi?', 'en'], ['library kahan hai', 'hinglish'], ['Which AI model do you use?', 'en']]) {
    const answer = await edge('ask', { question, lang }, refreshedStudent.token);
    assert.equal(answer.status, 200, JSON.stringify(answer.data));
    assert(answer.data.text && answer.data.kind !== 'fallback', 'AI returned fallback: ' + question);
    assert(!/junior|forget it this time|taking over the world/i.test(answer.data.text));
    console.log('Ask Me checked:', question, '=>', answer.data.kind);
  }
  ok('Deployed Ask Me authenticated answers, Hinglish, respectful tone and model-identity question');
  }
} finally {
  if (noticeId) unwrap(await admin.from('announcements').delete().eq('id', noticeId));
  if (clubId) unwrap(await admin.from('clubs').delete().eq('id', clubId));
  if (head) unwrap(await admin.auth.admin.deleteUser(head.id));
  // Only the isolated student demo remains enabled for the requested dummy OTP preview.
  if (demo && !noticesOnly) configureRecovery([demoReg]);
  fs.writeFileSync(resultFile, JSON.stringify({ checkedAt: new Date().toISOString(), results, demoReg: demo?.reg, disposableFixturesRemoved: true }, null, 2));
  console.log('Disposable club/head/post fixtures removed. Dedicated OTP demo retained:', demo?.reg ?? 'none');
}
console.log('LIVE ROLLOUT CHECKS PASSED');
