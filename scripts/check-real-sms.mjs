// Offline Edge checks: no SMS, paid credits or live accounts.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
let configured = true, calls = 0, savedPassword, expiredProvider = false, groupPhones, providerMode, demoEnabled = false;
const phone = '+919876543210';
const profiles = [{ id: crypto.randomUUID(), reg_no: 'TEST1234', phone: phone.slice(3), role: 'student' }];
const rows = [], budgets = new Map();
class Query {
  constructor(items) { this.items = items; this.filters = []; }
  select() { return this; }
  eq(k, v) { this.filters.push(r => r[k] === v); return this; }
  is(k, v) { return this.eq(k, v); }
  update(v) { this.values = v; return this; }
  async maybeSingle() {
    const row = this.items.find(r => this.filters.every(f => f(r)));
    if (row && this.values) Object.assign(row, this.values);
    return { data: row ? { ...row } : null };
  }
  then(a, b) { return this.maybeSingle().then(a, b); }
}
const db = {
  from: name => {
    const items = name === 'profiles' ? profiles : rows;
    return { select: () => new Query(items), update: v => new Query(items).update(v) };
  },
  async rpc(name, a) {
    assert.ok(['reserve_sms_challenge', 'reserve_demo_signup_challenge'].includes(name));
    if (Date.now() - (budgets.get(a.p_phone) ?? 0) < 30000) return { error: { code: 'P0001', message: 'Wait 30 seconds before requesting another code.' } };
    budgets.set(a.p_phone, Date.now());
    const row = { id: crypto.randomUUID(), phone: a.p_phone, purpose: a.p_purpose ?? 'signup', user_id: a.p_user, reg_no: a.p_reg, expires_at: new Date(Date.now() + 300000).toISOString(), attempts: 0, token_hash: null, consumed: false, provider_sid: name === 'reserve_demo_signup_challenge' ? 'demo' : null, sms_provider: name === 'reserve_demo_signup_challenge' ? 'demo' : 'twilio' };
    rows.push(row); return { data: row.id };
  },
  auth: { admin: { async updateUserById(id, v) { assert.equal(id, profiles[0].id); savedPassword = v.password; return {}; } } },
};
const env = { get: k => !configured ? '' : ({ SMS_PROVIDER: providerMode, DEMO_SIGNUP_ENABLED: String(demoEnabled), TWILIO_TEST_PHONES: groupPhones, TWILIO_TEST_PHONE: phone, TWILIO_ACCOUNT_SID: 'AC' + 'a'.repeat(32), TWILIO_VERIFY_SERVICE_SID: 'VA' + 'b'.repeat(32), TWILIO_AUTH_TOKEN: 'server-secret', SUPABASE_URL: 'https://test.invalid', SUPABASE_SERVICE_ROLE_KEY: 'server-key' })[k] };
const provider = async (url, opts) => {
  calls++;
  assert.ok(url.startsWith('https://verify.twilio.com/v2/Services/VA'));
  if (expiredProvider) return new Response(JSON.stringify({ code: 20404, message: 'provider-private details' }), { status: 404 });
  const form = new URLSearchParams(opts.body);
  if (url.endsWith('/Verifications')) {
    assert.ok((groupPhones ? groupPhones.split(',') : [phone]).includes(form.get('To'))); assert.equal(form.get('Channel'), 'sms');
    return new Response(JSON.stringify({ status: 'pending', sid: 'VE' + 'c'.repeat(32) }));
  }
  assert.ok(form.get('VerificationSid').startsWith('VE'));
  return new Response(JSON.stringify({ status: form.get('Code') === '654321' ? 'approved' : 'pending' }));
};
const source = fs.readFileSync('supabase/functions/_shared/sms-handler.ts', 'utf8').replace(/^import .*;$/gm, '').replace('export async function handleSms', 'async function handleSms');
const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const handler = new Function('Deno', 'createClient', 'fetch', js + '\nreturn handleSms;')({ env }, () => db, provider);
async function request(purpose, body) {
  const r = await handler(new Request('https://test.invalid', { method: 'POST', body: JSON.stringify(body) }), purpose);
  return { status: r.status, body: await r.json() };
}
const send = purpose => { budgets.clear(); return request(purpose, purpose === 'signup' ? { action: 'send', phone: phone.slice(3) } : { action: 'send', regNo: 'test1234' }); };
configured = false; assert.equal((await send('signup')).status, 503); configured = true;
assert.equal((await request('signup', { action: 'send', phone: '9876543219' })).status, 403);
assert.equal(calls, 0);
let sent = await send('signup'); assert.equal(sent.status, 200);
assert.equal((await request('signup', { action: 'send', phone })).status, 429);
const check = (purpose, code) => request(purpose, { action: 'verify', challengeId: sent.body.challengeId, code });
assert.equal((await check('recovery', '654321')).status, 400);
assert.equal((await check('signup', '123456')).status, 400, 'dummy code cannot bypass provider');
let verified = await check('signup', '654321');
assert.equal(verified.status, 200); assert.equal(verified.body.verificationToken.length, 72);
assert.equal((await check('signup', '654321')).status, 400);
assert.equal((await request('signup', { action: 'reset', challengeId: sent.body.challengeId, resetToken: verified.body.verificationToken, password: 'newpassword' })).status, 400);
profiles[0].role = 'admin'; assert.equal((await send('recovery')).status, 400); profiles[0].role = 'student';
sent = await send('recovery'); assert.equal(sent.status, 200);
verified = await check('recovery', '654321'); assert.equal(verified.status, 200);
const reset = { action: 'reset', challengeId: sent.body.challengeId, resetToken: verified.body.resetToken, password: 'newpassword' };
assert.equal((await request('recovery', { ...reset, resetToken: 'forged' })).status, 403);
assert.equal((await request('recovery', { ...reset, password: 'short' })).status, 400);
assert.equal((await request('recovery', reset)).status, 200); assert.equal(savedPassword, 'newpassword');
assert.equal((await request('recovery', reset)).status, 400);
sent = await send('signup'); let row = rows.find(r => r.id === sent.body.challengeId); row.attempts = 5;
assert.equal((await check('signup', '654321')).status, 400);
row.attempts = 0; row.expires_at = '2020-01-01T00:00:00Z'; assert.equal((await check('signup', '654321')).status, 400);
sent = await send('signup'); expiredProvider = true;
const expired = await check('signup', '654321'); assert.equal(expired.status, 400); assert.ok(!JSON.stringify(expired).includes('provider-private'));

// Five independent testers may request codes together without sharing a cooldown.
expiredProvider = false;
const testers = [phone, '+919876543211', '+919876543212', '+919876543213', '+919876543214'];
groupPhones = testers.join(',');
for (let round = 0; round < 3; round++) {
  budgets.clear(); // Simulate the 30-second delay between rounds; SQL checks the real budget.
  const results = await Promise.all(testers.map(phone => request('signup', { action: 'send', phone })));
  assert.ok(results.every(r => r.status === 200), 'five testers each get an initial send and two resends');
  const checks = await Promise.all(results.map(r => request('signup', { action: 'verify', challengeId: r.body.challengeId, code: '654321' })));
  assert.ok(checks.every(r => r.status === 200), 'each tester can verify their own challenge');
}
const beforeRejected = calls;
assert.equal((await request('signup', { action: 'send', phone: '+919876543215' })).status, 403);
groupPhones += ',+919876543215';
assert.equal((await send('signup')).status, 503, 'overlarge tester group fails closed');
groupPhones = phone + ',not-a-number';
assert.equal((await send('signup')).status, 503, 'malformed group fails closed');
groupPhones = '';
assert.equal((await send('signup')).status, 503, 'explicit empty group cannot fall back to legacy number');
assert.equal(calls, beforeRejected, 'rejected configurations never spend provider credit');
groupPhones = undefined;

providerMode = 'disabled';
const beforePaused = calls;
assert.equal((await send('signup')).status,503);
assert.equal(calls,beforePaused,'paused SMS never calls a provider');
providerMode = 'demo';
assert.equal((await send('signup')).status,503,'demo needs explicit server enablement');
demoEnabled=true;
const demoCalls=calls;
sent=await send('signup');assert.equal(sent.status,200);assert.equal(sent.body.mode,'demo');
assert.equal((await check('signup','654321')).status,400);
assert.equal((await check('signup','123456')).status,200);
assert.equal((await send('recovery')).status,503,'fixed code can never reset existing accounts');
assert.equal(calls,demoCalls,'demo never sends a real SMS');
const unknown=await request('signup',{action:'send',phone:'9876543299'});
assert.equal(unknown.status,200,'demo signup needs no manually configured phone list');
console.log('PASS: real SMS isolation and explicit signup-only demo mode; no live SMS.');
