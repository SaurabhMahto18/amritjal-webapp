import test from 'node:test';
import assert from 'node:assert/strict';
import { createCoalescedFetch } from '../src/lib/supabase/coalescedFetch.js';

const baseUrl = 'https://fixture.invalid';
const endpoint = baseUrl + '/rest/v1/customers?business_id=eq.A';
const auth = { headers: { Authorization: 'Bearer fixture-A', 'Accept-Profile': 'public' } };
function fixture() {
  const requests = [];
  const fetch = createCoalescedFetch({ baseUrl, fetchImpl: (url, init) => new Promise((resolve,reject) => {
    requests.push({url,init,resolve,reject});
  }) });
  return { fetch, requests };
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const respond=(r,result)=>r.resolve(new Response(JSON.stringify(result),{headers:{'content-type':'application/json'}}));

test('8 exact parallel reads issue one network call, each response independently usable; later read fresh', async() => {
  const {fetch,requests}=fixture();
  const reads=Array.from({length:8},()=>fetch(endpoint,auth).then(r=>r.json()));
  await tick();
  assert.equal(requests.length,1);
  respond(requests[0],{fresh:1});
  assert.deepEqual(await Promise.all(reads),Array(8).fill({fresh:1}));
  const later=fetch(endpoint,auth); await tick(); assert.equal(requests.length,2);
  respond(requests[1],{fresh:2}); assert.deepEqual(await (await later).json(),{fresh:2});
});

test('token, URL, header/query, and method isolation', async()=>{
  const {fetch,requests}=fixture();
  const reads=[
    fetch(endpoint,auth),
    fetch(endpoint,{headers:{Authorization:'Bearer fixture-B','Accept-Profile':'public'}}),
    fetch(endpoint,{headers:{Authorization:'Bearer fixture-A','Accept-Profile':'private'}}),
    fetch(endpoint+'&limit=5',auth),
    fetch(endpoint,{...auth,method:'HEAD'}),
    fetch('https://another.invalid/rest/v1/customers',auth),
    fetch(endpoint,{}),
  ];
  await tick(); assert.equal(requests.length,7);
  for (let i=0;i<requests.length;i++) respond(requests[i],{i});
  assert.deepEqual((await Promise.all(reads.map(async p=>(await p).json()))).sort((a,b)=>a.i-b.i),Array.from({length:7},(_,i)=>({i})));
});

test('write invalidates pending reads before and after; POST RPC never coalesced',async()=>{
  const {fetch,requests}=fixture();
  const before=fetch(endpoint,auth); await tick();
  const write=fetch(endpoint,{...auth,method:'PATCH',body:'{}'}); await tick();
  const during=fetch(endpoint,auth); await tick();
  assert.equal(requests.length,3);
  respond(requests[1],{written:true}); await write;
  const after=fetch(endpoint,auth); await tick(); assert.equal(requests.length,4);
  respond(requests[0],{old:true}); respond(requests[2],{during:true}); respond(requests[3],{new:true});
  assert.deepEqual(await Promise.all([before,during,after].map(async p=>(await p).json())),[{old:true},{during:true},{new:true}]);
  const rpc=()=>fetch(baseUrl+'/rest/v1/rpc/get_my_business_access',{...auth,method:'POST',body:'{}'});
  const a=rpc(),b=rpc(); await tick(); assert.equal(requests.length,6);
  respond(requests[4],{});respond(requests[5],{});await Promise.all([a,b]);
});

test('auth getUser coalesces only identical bearer; signals bypass; errors clear',async()=>{
  const {fetch,requests}=fixture();
  const user=baseUrl+'/auth/v1/user';
  const a=fetch(user,auth), b=fetch(user,auth);
  await tick();assert.equal(requests.length,1);
  requests[0].reject(new Error('network fail')); await Promise.allSettled([a,b]);
  const c=fetch(user,auth); await tick();assert.equal(requests.length,2);respond(requests[1],{ok:true});await c;
  const ac=new AbortController();
  const d=fetch(user,{...auth,signal:ac.signal}),e=fetch(user,{...auth,signal:ac.signal});
  await tick();assert.equal(requests.length,4);respond(requests[2],{});respond(requests[3],{});await Promise.all([d,e]);
});