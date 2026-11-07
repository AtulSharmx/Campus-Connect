import assert from 'node:assert/strict';

export async function checkPush({db,signup,as,denied,admin}) {
  const a=await signup('PUSHA'),b=await signup('PUSHB'),c=await signup('PUSHC');
  const token=n=>`ExpoPushToken[device_token_for_test_${n}]`;
  await denied(as(null,`select register_push_device($1,'android')`,[token(1)]),'anonymous push registration');
  await denied(as(a,`select register_push_device('invalid','android')`),'invalid push token');
  for(const [user,n] of [[a,1],[b,2],[c,3]]) await as(user,`select register_push_device($1,'android')`,[token(n)]);
  await denied(as(a,'select * from push_devices'),'students cannot list tokens');
  await denied(as(a,'select * from push_outbox'),'students cannot read private deliveries');
  await denied(as(a,'select * from claim_push_jobs()'),'students cannot trigger push sends');
  await as(b,`select unregister_push_device($1)`,[token(1)]);
  assert.equal((await db.query('select enabled from push_devices where token=$1',[token(1)])).rows[0].enabled,true);
  const clubs=(await db.query('select id from clubs order by id limit 2')).rows.map(r=>r.id);
  await db.query('update clubs set is_published=true where id=any($1)',[clubs]);
  await as(a,'insert into club_follows(user_id,club_id) values($1,$2)',[a,clubs[0]]);
  await as(b,'insert into club_follows(user_id,club_id) values($1,$2)',[b,clubs[1]]);
  const clubNotice=(await db.query(`insert into announcements(scope,club_id,title,body,status,created_by,publish_at) values('club',$1,'Push club notice','Body','approved',$2,now()) returning id`,[clubs[0],admin])).rows[0].id;
  let targets=(await db.query('select user_id from push_outbox where reference_id=$1',[clubNotice])).rows;
  assert.deepEqual(targets.map(x=>x.user_id),[a],'only followers of the publishing club');
  await db.query('update announcements set title=$1 where id=$2',['Edited notice',clubNotice]);
  assert.equal((await db.query('select count(*)::int as n from push_outbox where reference_id=$1',[clubNotice])).rows[0].n,1,'editing does not duplicate alerts');
  const uni=(await db.query(`insert into announcements(scope,title,body,status,created_by,publish_at) values('university','Push university notice','Body','pending',$1,now()) returning id`,[admin])).rows[0].id;
  assert.equal((await db.query('select count(*)::int as n from push_outbox where reference_id=$1',[uni])).rows[0].n,0,'pending notice is private');
  await db.query(`update announcements set status='approved' where id=$1`,[uni]);
  assert.equal((await db.query('select count(*)::int as n from push_outbox where reference_id=$1',[uni])).rows[0].n,3);
  await as(a,'delete from club_follows where user_id=$1 and club_id=$2',[a,clubs[0]]);
  let jobs=(await db.query('select * from claim_push_jobs()')).rows;
  assert.ok(!JSON.stringify(jobs).includes(clubNotice),'unfollowing before dispatch suppresses the push');
  await db.query(`update push_outbox set status='discarded'`);
  const post=(await as(a,`select save_teammate_post(null,'find_members','Robotics group','We need help building a robot','campus','Library','Coding',2,null) as id`))[0].id;
  const request=(await as(b,`select request_teammate($1,'Happy to help','private-requester@example.test',true) as id`,[post]))[0].id;
  targets=(await db.query('select user_id,title,body from push_outbox where reference_id=$1',[post])).rows;
  assert.equal(targets.length,1);assert.equal(targets[0].user_id,a);
  assert.ok(!JSON.stringify(targets).includes('private-requester'));
  await as(a,`select respond_teammate($1,true,'private-owner@example.test',true)`,[request]);
  targets=(await db.query('select user_id,title,body from push_outbox where reference_id=$1 order by created_at',[post])).rows;
  assert.equal(targets.length,2);assert.ok(targets.some(t=>t.user_id===b));
  assert.ok(!JSON.stringify(targets).includes('@example.test'),'private contacts never enter lock-screen payloads');
  // A token re-registered on a shared phone cannot receive jobs for the old owner.
  await as(c,`select register_push_device($1,'android')`,[token(1)]);
  jobs=(await db.query('select * from claim_push_jobs()')).rows;
  assert.ok(jobs.every(j=>!JSON.stringify(j).includes(token(1))),'old-account queued push discarded after switching');
  await as(c,`select unregister_push_device($1)`,[token(1)]);
  assert.equal((await db.query('select enabled from push_devices where token=$1',[token(1)])).rows[0].enabled,false);
  console.log('PUSH SQL CHECKS PASSED: auth, token privacy, follower targeting, approval, dedupe, team contacts and account switching.');
}
