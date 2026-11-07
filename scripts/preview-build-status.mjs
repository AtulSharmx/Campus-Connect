// Read-only EAS build status. Never print the local Expo login session.
import fs from 'node:fs';
const file=process.argv[2]??'private/audit/build-request.json';
if(!fs.existsSync(file)||!fs.statSync(file).size){console.log('Build submission in progress.');process.exit(0);}
const request=JSON.parse(fs.readFileSync(file,'utf8'));
const state=JSON.parse(fs.readFileSync('C:/Users/Atul/.expo/state.json','utf8'));
const response=await fetch('https://api.expo.dev/graphql',{
  method:'POST',headers:{'Content-Type':'application/json','expo-session':state.auth.sessionSecret},
  body:JSON.stringify({query:'query BuildsByIdQuery($buildId: ID!) { builds { byId(buildId:$buildId) { id status queuePosition estimatedWaitTimeLeftSeconds artifacts { applicationArchiveUrl buildUrl } error { errorCode message } } } }',variables:{buildId:request[0].id}}),
  signal:AbortSignal.timeout(30000),
});
const json=await response.json();
if(!response.ok||json.errors)throw new Error('EAS status lookup failed');
const result=json.data.builds.byId;
fs.writeFileSync(file.replace('build-request','build-status'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result));
