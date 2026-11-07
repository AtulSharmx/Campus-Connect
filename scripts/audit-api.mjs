// Full live role workflows, restricted to recorded disposable audit fixtures.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
process.loadEnvFile('.env');process.loadEnvFile('.env.admin.local');
const file='private/audit/fixtures.json',state=JSON.parse(fs.readFileSync(file,'utf8'));
const url=process.env.EXPO_PUBLIC_SUPABASE_URL,key=process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
assert.equal(new URL(url).hostname,'ubrabvsbvtkwktegbvhd.supabase.co');
const options={auth:{persistSession:false,autoRefreshToken:false}};
const service=createClient(url,process.env.SUPABASE_SERVICE_ROLE_KEY,options);
const db=u=>createClient(url,key,{...options,global:{headers:{Authorization:'Bearer '+u.session.access_token}}});
const [owner,other,admin,head]=state.users.map(db);
const unwrap=r=>{if(r.error)throw new Error(r.error.message);return r.data;};
const rpc=async(c,n,a={})=>unwrap(await c.rpc(n,a));
const results=process.argv[2] && fs.existsSync("private/audit/api-results.json") ? JSON.parse(fs.readFileSync("private/audit/api-results.json","utf8")).filter(r=>!r.message.startsWith(process.argv[2]+":")) : [];
const save=()=>{fs.writeFileSync(file,JSON.stringify(state,null,2));fs.writeFileSync('private/audit/api-results.json',JSON.stringify(results,null,2));};
const record=(table,id)=>{(state.content??={})[table]??=[];state.content[table].push(id);save();return id;};
const ok=message=>{results.push({passed:true,message});save();console.log('PASS: '+message);};
async function polls(){
  const id=record('polls',await rpc(owner,'create_poll',{p_question:state.prefix+' temporary poll?',p_description:'Disposable audit fixture',p_options:['Library','Canteen'],p_hours:24,p_show_name:false}));
  const row=(await rpc(other,'list_polls')).find(p=>p.id===id);assert.ok(row);assert.ok(!('created_by' in row));
  await rpc(other,'vote_poll',{p_poll:id,p_option:row.options[0].id});
  assert.equal((await rpc(other,'list_polls')).find(p=>p.id===id).total_votes,1);
  await rpc(other,'report_poll',{p_poll:id,p_reason:'other'});
  assert.ok((await rpc(admin,'admin_list_polls')).find(p=>p.id===id).open_reports>0);
  await rpc(admin,'admin_moderate_poll',{p_poll:id,p_action:'hide'});
  assert.ok(!(await rpc(other,'list_polls')).some(p=>p.id===id));
  await rpc(admin,'admin_moderate_poll',{p_poll:id,p_action:'show'});
  assert.ok((await rpc(other,'list_polls')).some(p=>p.id===id));
  ok('Poll create, anonymous identity, vote, report, admin hide/show');
}
async function voice(){
  const id=record('feedback',await rpc(owner,'send_feedback',{p_category:'app',p_body:state.prefix+' disposable private feedback message.'}));
  assert.ok((await rpc(owner,'my_feedback')).some(f=>f.id===id));
  assert.ok(!(await rpc(other,'my_feedback')).some(f=>f.id===id));
  const list=await rpc(admin,'admin_list_feedback');const item=list.find(f=>f.id===id);assert.ok(item);assert.ok(!('user_id'in item));
  await rpc(admin,'admin_update_feedback',{p_id:id,p_status:'done',p_reply:'Audit reply only.'});
  assert.equal((await rpc(owner,'my_feedback')).find(f=>f.id===id).team_reply,'Audit reply only.');
  ok('Campus Voice private submission, owner history, admin reply/status');
}
async function lostFound(){
  const id=record('lost_found',await rpc(owner,'post_lost_found',{p_kind:'found',p_category:'bottle',p_title:state.prefix+' audit bottle',p_details:'Disposable audit item only',p_place:'Temporary test location',p_date:null,p_photo:null}));
  assert.ok((await rpc(other,'list_lost_found')).some(i=>i.id===id));
  await rpc(other,'claim_lost_found',{p_item:id,p_message:'Audit: blue bottle with a sticker.'});
  const claims=await rpc(owner,'lost_found_claims_for',{p_item:id});assert.equal(claims.length,1);
  await rpc(owner,'respond_lost_found_claim',{p_claim:claims[0].id,p_accept:true});
  assert.ok(await rpc(other,'lost_found_my_match',{p_item:id}));
  await rpc(other,'report_lost_found',{p_item:id});
  assert.ok((await rpc(admin,'admin_list_lost_found')).some(i=>i.id===id));
  await rpc(owner,'close_lost_found',{p_item:id});
  ok('Lost & Found post, private claim, acceptance, report and close');
}
async function teammates(){
  const id=record('teammate_posts',await rpc(owner,'save_teammate_post',{p_id:null,p_kind:'find_members',p_title:'Audit robotics team',p_details:'Temporary audit team post. Will be removed.',p_setting:'online',p_location:'Online',p_skills:'Testing',p_slots:2,p_date:null}));
  const req=await rpc(other,'request_teammate',{p_post:id,p_message:'Disposable interest request',p_contact:'audit-contact@example.invalid',p_consent:true});
  assert.equal((await rpc(owner,'my_teammate_requests',{p_post:id}))[0].contact,null);
  await rpc(owner,'respond_teammate',{p_request:req,p_accept:true,p_contact:'owner@example.invalid',p_consent:true});
  assert.equal((await rpc(owner,'my_teammate_requests',{p_post:id}))[0].contact,'audit-contact@example.invalid');
  assert.ok((await rpc(other,'my_teammate_notifications')).length);
  await rpc(other,'report_teammate_post',{p_post:id,p_reason:'Temporary audit report'});
  await rpc(admin,'admin_moderate_teammate',{p_post:id,p_action:'hide'});
  assert.ok(!(await rpc(other,'list_teammate_posts')).some(p=>p.id===id));
  await rpc(admin,'admin_moderate_teammate',{p_post:id,p_action:'show'});
  await rpc(owner,'manage_teammate_post',{p_post:id,p_action:'close'});
  ok('Team post, consent, private contacts, request, notification, moderation and close');
}
async function content(){
  const place=unwrap(await admin.from('places').insert({name:state.prefix+' audit place',category:'Audit',is_published:false}).select('id').single());record('places',place.id);
  unwrap(await admin.from('places').update({directions_note:'Audit directions only'}).eq('id',place.id));
  assert.equal(unwrap(await owner.from('places').select('id').eq('id',place.id)).length,0);
  const faq=unwrap(await admin.from('faq_cards').insert({category:'Audit',question_en:state.prefix+' question?',answer:'Audit answer only',is_published:false}).select('id').single());record('faq_cards',faq.id);
  unwrap(await admin.from('faq_aliases').insert({faq_id:faq.id,text:state.prefix+' alias'}));
  assert.equal(unwrap(await owner.from('faq_cards').select('id').eq('id',faq.id)).length,0);
  ok('Admin place and FAQ writes; unpublished content hidden from students');
}
async function club(){
  const clubId=state.clubs[0];
  const id=record('announcements',await rpc(head,'create_club_notice',{p_club:clubId,p_title:'Audit club notice',p_body:'Temporary fixture notice only. Not published to real students.',p_image:null,p_date:null,p_place:null}));
  await rpc(head,'edit_club_notice',{p_notice:id,p_title:'Updated audit notice',p_body:'Updated test notice.',p_image:null,p_date:null,p_place:null});
  assert.equal(unwrap(await head.from('announcements').select('title').eq('id',id).single()).title,'Updated audit notice');
  assert.equal(unwrap(await other.from('announcements').select('id').eq('id',id)).length,0);
  const edit=unwrap(await head.from('club_edits').insert({club_id:clubId,submitted_by:state.users[3].id,changes:{recruitment_note:'Audit change only'}}).select('id').single());
  await rpc(admin,'admin_apply_club_edit',{p_edit:edit.id});
  assert.equal(unwrap(await head.from('clubs').select('recruitment_note').eq('id',clubId).single()).recruitment_note,'Audit change only');
  await rpc(head,'delete_club_notice',{p_notice:id});
  ok('Club-head notice create/edit/delete and admin approval of fixture club details');
}
async function storage(){
  const bucket='lost-found',path=state.users[0].id+'/audit-pixel.png';
  const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jFmQAAAAASUVORK5CYII=','base64');
  unwrap(await owner.storage.from(bucket).upload(path,pixel,{contentType:'image/png',upsert:false}));
  (state.storage??=[]).push({bucket,path});save();
  const invalid=await other.storage.from(bucket).upload(state.users[0].id+'/forbidden.png',pixel,{contentType:'image/png'});
  assert.ok(invalid.error,'students must not upload into someone else’s folder');
  const fetched=await fetch(owner.storage.from(bucket).getPublicUrl(path).data.publicUrl);assert.equal(fetched.status,200);
  ok('Image upload/read and cross-student storage isolation');
}
const tasks=[polls,voice,lostFound,teammates,content,club,storage];
const checked=await Promise.allSettled(tasks.filter(task=>!process.argv[2]||task.name===process.argv[2]).map(async task=>{try{await task();}catch(e){results.push({passed:false,message:task.name+': '+e.message});save();throw e;}}));
state.public={};
for(const [kind,table] of [['club','clubs'],['place','places'],['notice','announcements']]){
  let query=service.from(table).select('id').limit(1);
  query=kind==='notice'?query.eq('status','approved'):query.eq('is_published',true);
  const rows=unwrap(await query);if(rows[0])state.public[kind]=rows[0].id;
}
save();
assert.ok(checked.every(r=>r.status==='fulfilled'),JSON.stringify(results.filter(r=>!r.passed)));
console.log('LIVE API ROLE WORKFLOWS PASSED');
