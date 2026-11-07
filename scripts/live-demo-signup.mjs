// Explicit live demo smoke test: creates and removes exactly one disposable student.
// No SMS is sent. No club, admin or existing account is modified.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

process.loadEnvFile('.env');
process.loadEnvFile('.env.admin.local');
const url=process.env.EXPO_PUBLIC_SUPABASE_URL;
assert.equal(new URL(url).hostname,'ubrabvsbvtkwktegbvhd.supabase.co');
const options={auth:{persistSession:false,autoRefreshToken:false}};
const db=createClient(url,process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,options);
const admin=createClient(url,process.env.SUPABASE_SERVICE_ROLE_KEY,options);
const reg='CCDEMOCHECK'+Date.now(), phone='9999990005';
let userId,challengeId;
const checked=[];
async function edge(name,body){
  const r=await fetch(`${url}/functions/v1/${name}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
  return {status:r.status,body:await r.json()};
}
try{
  // Reuse only this script's earlier probe, avoiding a cooldown-related false failure.
  const probe=fs.existsSync('private/demo/probe.json')?JSON.parse(fs.readFileSync('private/demo/probe.json','utf8')):null;
  let sent;
  if(probe?.mode==='demo'&&probe.challengeId){sent={status:probe.status,body:probe};}
  else sent=await edge('sms-verification',{action:'send',phone});
  assert.equal(sent.status,200,JSON.stringify(sent.body));assert.equal(sent.body.mode,'demo');
  challengeId=sent.body.challengeId;checked.push('Demo challenge without an SMS');
  const wrong=await edge('sms-verification',{action:'verify',challengeId,code:'654321'});
  assert.equal(wrong.status,400);checked.push('Wrong code rejected');
  const verified=await edge('sms-verification',{action:'verify',challengeId,code:'123456'});
  assert.equal(verified.status,200,JSON.stringify(verified.body));
  const password=crypto.randomUUID()+'9a!';
  const signup=await db.auth.signUp({email:`${reg.toLowerCase()}@students.campusconnect.invalid`,password,
    options:{data:{full_name:'Disposable demo check',reg_no:reg,course:'BCA',year:2,phone,block_place_id:'',
      _sms_challenge_id:challengeId,_sms_token:verified.body.verificationToken}}});
  if(signup.data.user) userId=signup.data.user.id;
  assert.equal(signup.error,null,signup.error?.message);assert.ok(userId);assert.ok(signup.data.session);
  assert.equal(signup.data.user.user_metadata.phone_verified,false);assert.equal(signup.data.user.user_metadata.demo_signup,true);
  checked.push('Account created, signed in, phone correctly marked unverified');
  const profile=await db.from('profiles').select('id,reg_no').eq('id',userId).single();
  assert.equal(profile.error,null);assert.equal(profile.data.reg_no,reg);checked.push('Own profile available');
  const recovery=await edge('password-recovery',{action:'send',regNo:reg});
  assert.equal(recovery.status,503);checked.push('Fixed-code password recovery blocked');
  const replay=await edge('sms-verification',{action:'verify',challengeId,code:'123456'});
  assert.equal(replay.status,400);checked.push('Consumed proof cannot be replayed');
}finally{
  if(userId){const r=await admin.auth.admin.deleteUser(userId);if(r.error)throw r.error;checked.push('Disposable account removed');}
  if(challengeId){const r=await admin.from('sms_challenges').delete().eq('id',challengeId);if(r.error)throw r.error;}
  fs.writeFileSync('private/demo/live-signup-result.json',JSON.stringify({checked},null,2));
}
console.log(JSON.stringify({passed:true,checked}));
