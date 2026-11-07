// Disposable full-app audit data. Existing content is hashed, never edited.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
process.loadEnvFile('.env');process.loadEnvFile('.env.admin.local');
const url=process.env.EXPO_PUBLIC_SUPABASE_URL;
assert.equal(new URL(url).hostname,'ubrabvsbvtkwktegbvhd.supabase.co');
const opts={auth:{persistSession:false,autoRefreshToken:false}};
const admin=createClient(url,process.env.SUPABASE_SERVICE_ROLE_KEY,opts);
const client=()=>createClient(url,process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,opts);
const dir='private/audit',file=dir+'/fixtures.json';fs.mkdirSync(dir,{recursive:true});
const unwrap=r=>{if(r.error)throw new Error(r.error.message);return r.data;};
const stable=v=>JSON.stringify(v,(_,value)=>value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b))):value);
const hash=v=>crypto.createHash('sha256').update(stable(v)).digest('hex');
const tables=['clubs','club_contacts','club_admins','club_logins','announcements','places','faq_cards','app_settings','profiles'];
let state=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{prefix:'QA'+Date.now(),users:[],clubs:[],baseline:{}};
const save=()=>fs.writeFileSync(file,JSON.stringify(state,null,2));
async function baseline(){
  const result={};
  for(const table of tables){const rows=unwrap(await admin.from(table).select('*'));result[table]=Object.fromEntries(rows.map(row=>[row.id??row.club_id??stable(row),hash(row)]));}
  return result;
}
async function student(suffix,role='student'){
  const reg=state.prefix+suffix,phone='99999'+String(10000+state.users.length).padStart(5,'0');
  const id=unwrap(await admin.rpc('reserve_demo_signup_challenge',{p_phone:'+91'+phone}));
  const proof=crypto.randomUUID()+crypto.randomUUID();
  unwrap(await admin.from('sms_challenges').update({token_hash:crypto.createHash('sha256').update(proof).digest('hex')}).eq('id',id));
  const password=crypto.randomBytes(18).toString('base64url')+'9a!';
  const email=reg.toLowerCase()+'@students.campusconnect.invalid';
  const user=unwrap(await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{full_name:'Audit '+suffix,reg_no:reg,course:'BCA',year:2,phone,block_place_id:'',_sms_challenge_id:id,_sms_token:proof}})).user;
  const record={id:user.id,reg,email,password,role,phone};state.users.push(record);save();
  if(role!=='student')unwrap(await admin.from('profiles').update({role}).eq('id',user.id));
  const db=client();record.session=unwrap(await db.auth.signInWithPassword({email,password})).session;save();return record;
}
const action=process.argv[2]??'setup';
if(action==='setup'){
  assert.equal(state.users.length,0,'Audit fixtures already exist; reuse the manifest.');
  state.baseline=await baseline();save();
  await student('STUDENT');await student('OTHER');await student('ADMIN','admin');
  const club=unwrap(await admin.from('clubs').insert({name:state.prefix+' audit club',category:'Audit',is_published:false}).select('id').single());
  state.clubs.push(club.id);save();
  const email=state.prefix.toLowerCase()+'@clubs.campusconnect.invalid';
  unwrap(await admin.from('club_logins').insert({club_id:club.id,email}));
  const password=crypto.randomBytes(18).toString('base64url')+'9a!';
  const user=unwrap(await admin.auth.admin.createUser({email,password,email_confirm:true})).user;
  const record={id:user.id,reg:state.prefix.toLowerCase()+'@club',email,password,role:'club_head',clubId:club.id};state.users.push(record);save();
  unwrap(await admin.from('club_logins').update({user_id:user.id}).eq('club_id',club.id));
  const db=client();record.session=unwrap(await db.auth.signInWithPassword({email,password})).session;save();
  console.log('Prepared isolated student, second student, admin and first-login club-head fixtures.');
}else if(action==='verify'){
  const current=await baseline();const changed=[];
  for(const table of tables)for(const [id,digest] of Object.entries(state.baseline[table]))if(current[table][id]!==digest)changed.push(table+':'+id);
  fs.writeFileSync(dir+'/protected-data-check.json',JSON.stringify({unchanged:changed.length===0,changed},null,2));
  assert.deepEqual(changed,[],'Existing records changed during the audit');console.log('All existing protected records are unchanged.');
  if(state.cleaned){
    const groups={...(state.content??{}),profiles:state.users.map(u=>u.id),clubs:state.clubs};
    for(const [table,ids] of Object.entries(groups))if(ids.length)assert.equal(unwrap(await admin.from(table).select('id').in('id',ids)).length,0,'Fixture remains in '+table);
    console.log('All recorded audit accounts and content have been removed.');
  }
}else if(action==='cleanup'){
  for(const {bucket,path} of state.storage??[])unwrap(await admin.storage.from(bucket).remove([path]));
  for(const [table,ids] of Object.entries(state.content??{}))for(const id of ids)unwrap(await admin.from(table).delete().eq('id',id));
  // Auth FKs cascade fixture posts/votes/messages. Only our exact recorded UUIDs are removed.
  for(const u of state.users)unwrap(await admin.auth.admin.deleteUser(u.id));
  for(const id of state.clubs)unwrap(await admin.from('clubs').delete().eq('id',id));
  state.cleaned=true;save();console.log('Removed only recorded audit fixtures.');
}else throw new Error('Unknown audit fixture action');
