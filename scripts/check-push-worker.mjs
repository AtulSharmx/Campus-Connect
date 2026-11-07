import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const key='worker-key-'.repeat(5), devices=[{id:'device1',user_id:'u1',enabled:true},{id:'device2',user_id:'u2',enabled:true}];
const job=(id,user,device)=>({id,user_id:user,device_id:device,token:`ExpoPushToken[${id}_token_long]`,title:'Update',body:'Open app',kind:'notice',reference_id:crypto.randomUUID(),attempts:1,status:'sending'});
const rows=[job('job1','u1','device1'),job('job2','u2','device2'),{...job('receipt','u1','device1'),status:'ticketed',ticket_id:'old-ticket',receipt_at:'2020-01-01T00:00:00Z',created_at:new Date(Date.now()-20*60000).toISOString()}];
let claimed=false,calls=0,providerUnavailable=false;
class Query {
  constructor(items){this.items=items;this.filters=[];}
  select(){return this;}eq(k,v){this.filters.push(x=>x[k]===v);return this;}
  lte(k,v){this.filters.push(x=>x[k]<=v);return this;}limit(){return this;}
  update(v){this.values=v;return this;}
  then(resolve,reject){return Promise.resolve().then(()=>{const matches=this.items.filter(x=>this.filters.every(f=>f(x)));if(this.values)matches.forEach(x=>Object.assign(x,this.values));return {data:matches.map(x=>({...x}))};}).then(resolve,reject);}
}
const db={from:name=>new Query(name==='push_devices'?devices:rows),async rpc(name){assert.equal(name,'claim_push_jobs');if(claimed)return{data:[]};claimed=true;return{data:rows.slice(0,2).map(x=>({...x}))};}};
const fetcher=async(url,options)=>{
  calls++;const body=JSON.parse(options.body);
  if(providerUnavailable)return new Response('{}',{status:429});
  if(url.endsWith('/send')){
    assert.equal(body.length,2);assert.ok(body.every(x=>x.priority==='high'&&x.channelId==='campus-updates'));
    assert.ok(body.every(x=>x.data.userId&&x.data.kind==='notice'));
    return new Response(JSON.stringify({data:[{status:'ok',id:'new-ticket'},{status:'error',details:{error:'DeviceNotRegistered'}}]}));
  }
  assert.ok(url.endsWith('/getReceipts'));assert.deepEqual(body.ids,['old-ticket']);
  return new Response(JSON.stringify({data:{'old-ticket':{status:'ok'}}}));
};
const source=fs.readFileSync('supabase/functions/push-dispatch/index.ts','utf8').replace(/^import .*;$/gm,'').replace('export async function dispatch','async function dispatch').replace('Deno.serve(dispatch);','');
const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const handler=new Function('Deno','createClient','fetch',js+'\nreturn dispatch;')({env:{get:n=>n==='PUSH_WORKER_KEY'?key:'server-only-test'}},()=>db,fetcher);
const request=(secret,method='POST')=>handler(new Request('https://test.invalid',{method,headers:secret?{'x-push-key':secret}:{}}));
assert.equal((await request(null)).status,401);assert.equal(calls,0);
assert.equal((await request(key,'GET')).status,405);assert.equal(calls,0);
assert.equal((await request(key)).status,200);
assert.equal(rows[0].status,'ticketed','queue acknowledgement is not a delivery claim');
assert.equal(rows[1].status,'failed');assert.equal(devices[1].enabled,false,'invalid tokens are disabled');
assert.equal(rows[2].status,'provider_accepted','receipt is checked separately');
claimed=false;rows[0].status='sending';rows[1].status='sending';providerUnavailable=true;
assert.equal((await request(key)).status,200);assert.equal(rows[0].status,'queued');assert.ok(Date.parse(rows[0].available_at)>Date.now(),'transient failures back off');
console.log('PUSH WORKER CHECKS PASSED: authorization, payload targets, ticket/receipt lifecycle, token cleanup and backoff. No live pushes.');
