import assert from 'node:assert/strict';

export async function checkSms({ db, signup, as, denied, student }) {
  await denied(as(null, 'select * from sms_challenges'), 'anonymous cannot read OTP proofs');
  await denied(as(student, 'select * from sms_budgets'), 'students cannot read SMS budgets');
  await denied(as(student, `select reserve_sms_challenge('+919876543210','signup')`), 'students cannot reserve paid SMS directly');
  const metadata = { full_name: 'SMS test', reg_no: 'SMSBYPASS', course: 'BCA', year: 2, phone: '9876543210', block_place_id: '' };
  const insert = m => db.query('insert into auth.users(email,raw_user_meta_data) values($1,$2) returning id', ['smsbypass@students.campusconnect.invalid', m]);
  await denied(insert(metadata), 'direct signup without SMS proof');
  const token = crypto.randomUUID() + crypto.randomUUID();
  const id = (await db.query(`insert into sms_challenges(phone,purpose,provider_sid,token_hash)
    values ('+919876543210','signup','VE00000000000000000000000000000000',encode(sha256(convert_to($1,'UTF8')),'hex'))
    on conflict(phone,purpose) do update set id=gen_random_uuid(),token_hash=excluded.token_hash,consumed=false,expires_at=now()+interval '5 minutes'
    returning id`, [token])).rows[0].id;
  const proof = { _sms_challenge_id: id, _sms_token: token };
  await denied(insert({ ...metadata, ...proof, phone: '9876543211' }), 'proof bound to verified phone');
  await denied(insert({ ...metadata, ...proof, _sms_token: 'x'.repeat(72) }), 'forged proof');
  await db.query(`update sms_challenges set purpose='recovery' where id=$1`, [id]);
  await denied(insert({ ...metadata, ...proof }), 'recovery proof cannot create account');
  await db.query(`update sms_challenges set purpose='signup',expires_at=now()-interval '1 second' where id=$1`, [id]);
  await denied(insert({ ...metadata, ...proof }), 'expired proof cannot create account');
  await db.query(`update sms_challenges set expires_at=now()+interval '5 minutes' where id=$1`, [id]);
  await denied(insert({ ...metadata, ...proof, course: null }), 'failed signup rolls back proof consumption');
  assert.equal((await db.query('select consumed from sms_challenges where id=$1', [id])).rows[0].consumed, false);
  const user = (await insert({ ...metadata, ...proof })).rows[0].id;
  const saved = (await db.query('select raw_user_meta_data from auth.users where id=$1', [user])).rows[0].raw_user_meta_data;
  assert.equal(saved.phone_verified, true);
  assert.equal(saved._sms_token, undefined);
  assert.equal(saved._sms_challenge_id, undefined);
  await denied(insert({ ...metadata, ...proof, reg_no: 'SMSREPLAY' }), 'single-use proof cannot be replayed');
  const fixture = await signup('SMSFIXTURE');
  assert.ok(fixture);

  const phone = '+919876543219';
  await db.query(`select reserve_sms_challenge($1,'signup')`, [phone]);
  await denied(db.query(`select reserve_sms_challenge($1,'recovery',$2,'SMSFIXTURE')`, [phone, fixture]), 'cooldown shared across signup and recovery');
  for (let i = 0; i < 2; i++) {
    await db.query(`update sms_budgets set sent_at=now()-interval '31 seconds' where phone=$1`, [phone]);
    await db.query(`select reserve_sms_challenge($1,'signup')`, [phone]);
  }
  await db.query(`update sms_budgets set sent_at=now()-interval '31 seconds' where phone=$1`, [phone]);
  await denied(db.query(`select reserve_sms_challenge($1,'signup')`, [phone]), 'three per hour cap');
  await db.query(`update sms_budgets set hour_start=now()-interval '2 hours',day_sends=5 where phone=$1`, [phone]);
  await denied(db.query(`select reserve_sms_challenge($1,'signup')`, [phone]), 'five per 24h cap');

  await denied(as(student, "select reserve_demo_signup_challenge('+918888880001')"), 'demo proof is server-only');
  const demoPhone='+918888880001';
  const demoId=(await db.query('select reserve_demo_signup_challenge($1) as id',[demoPhone])).rows[0].id;
  await denied(db.query('select reserve_demo_signup_challenge($1)',[demoPhone]), 'demo cooldown');
  assert.equal((await db.query('select sms_provider from sms_challenges where id=$1',[demoId])).rows[0].sms_provider,'demo');
  await db.query("update sms_challenges set token_hash=encode(sha256(convert_to($1,'UTF8')),'hex') where id=$2",[token,demoId]);
  const demoUser=(await db.query('insert into auth.users(email,raw_user_meta_data) values($1,$2) returning raw_user_meta_data', ['smsdemo@students.campusconnect.invalid',{...metadata,reg_no:'SMSDEMO',phone:demoPhone.slice(3),_sms_challenge_id:demoId,_sms_token:token,phone_verified:true}])).rows[0].raw_user_meta_data;
  assert.equal(demoUser.phone_verified,false,'demo must never claim real phone ownership');
  assert.equal(demoUser.demo_signup,true);
  console.log('SMS SQL checks passed: real proof, demo proof, cooldown, single-use and accurate verification status.');
}
