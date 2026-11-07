// Exercise the production hook with deferred requests and a minimal hook host.
// Replacing the latest-request guard with the old implementation must fail these checks.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import ts from 'typescript';
const source=ts.transpileModule(fs.readFileSync('src/lib/useLoader.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
function host(){
  let state,cleanup;const pending=[];
  const hooks={useState:initial=>{state=initial;return[state,value=>{state=typeof value==='function'?value(state):value;}];},useRef:initial=>({current:initial}),useCallback:fn=>fn,useEffect:fn=>{cleanup=fn;}};
  const module={exports:{}};
  new Function('require','module','exports',source)(name=>name==='react'?hooks:{useFocusEffect:()=>{}},module,module.exports);
  const loader=module.exports.useLoader(()=>new Promise((resolve,reject)=>pending.push({resolve,reject})));
  const unmount=cleanup();
  return {loader,pending,state:()=>state,unmount};
}
const tick=async()=>{await Promise.resolve();await Promise.resolve();};
const a=host();const newer=a.loader.retry();
a.pending[1].resolve('current tab');await newer;
a.pending[0].resolve('old tab');await tick();
assert.equal(a.state().data,'current tab','a slow old response must not replace the current tab');
const pending=a.loader.refresh();const before=a.state();a.unmount();a.pending[2].resolve('after unmount');await pending;
assert.equal(a.state(),before,'unmounted screen must ignore a late response');
const b=host();const silent=b.loader.reload();b.pending[1].reject(new Error('network unavailable'));await silent;
assert.equal(b.state().loading,false,'a failed newest reload cannot leave an initial spinner running');
assert.ok(b.state().error?.startsWith("You're offline"));
b.pending[0].resolve('obsolete initial result');await tick();
assert.equal(b.state().data,null);
const c=host();c.pending[0].resolve('cached data');await tick();const reload=c.loader.reload();
c.pending[1].reject(new Error('network unavailable'));await reload;
assert.equal(c.state().data,'cached data','background errors preserve existing content');
console.log('LOADER CHECKS PASSED: out-of-order responses, unmount, initial error and cached-content recovery.');
