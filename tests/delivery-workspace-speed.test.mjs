import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readCompletePages, readIdBatches } from '../src/features/deliveries/services/readCompletePages.js';

test('complete paging collects every row under configured server cap and rejects disappearing/duplicate data', async () => {
  const records=Array.from({length:1101},(_,i)=>({id:i}));
  let calls=0;
  const got=await readCompletePages(options=>({range:async(start,end)=>{
    calls++;
    return {data:records.slice(start,Math.min(end+1,start+200)),count:options.count?records.length:null,error:null};
  }}));
  assert.equal(got.length,1101); assert.equal(calls,6);
  await assert.rejects(readCompletePages(options=>({range:async(start)=>({data:start===0?[{id:1}]:[{id:1}],count:options.count?2:null})})),/changed during loading/);
  await assert.rejects(readCompletePages(options=>({range:async()=>({data:[],count:options.count?2:null})})),/changed during loading/);
});

test('bounded item batches use at most 100 ids and four concurrent requests', async()=>{
  let pending=0,peak=0,calls=0;
  const ids=Array.from({length:1002},(_,i)=>i);
  const rows=await readIdBatches(ids,async(batch)=>{
    calls++;assert(batch.length<=100);
    pending++;peak=Math.max(peak,pending);
    await new Promise(resolve=>setImmediate(resolve));pending--;
    return batch;
  });
  assert.deepEqual(rows,ids);assert.equal(calls,11);assert.equal(peak,4);
});

test('actual delivery service bulk/monthly workspace: one verified business context, exact scopes and balances',async()=>{
  const sourceUrl=new URL('../src/features/deliveries/services/deliveryService.js',import.meta.url);
  const helperUrl=new URL('../src/features/deliveries/services/readCompletePages.js',import.meta.url);
  let source=await readFile(sourceUrl,'utf8');
  source=source.replace(/^import .*supabase\/client";/m,'const supabase = globalThis.__fixtureDeliverySupabase;')
    .replace(/^import .*businessAccessService";/m,'const getCurrentBusinessId = globalThis.__fixtureBusiness;')
    .replace('"./readCompletePages.js"',JSON.stringify(helperUrl.href));
  const customer={id:'c1',business_id:'b1',archived:false,name:'Alice',opening_balance:40,status:'active'};
  const delivery={id:'d1',business_id:'b1',customer_id:'c1',delivery_date:'2026-12-01',amount:20,customers:{name:'Alice'}};
  const item={id:'i1',business_id:'b1',delivery_id:'d1',product_id:'p1',quantity_delivered:2,quantity_returned:1,unit_price:10,line_total:20};
  const fixtures={customers:[customer],deliveries:[delivery],delivery_items:[item],payments:[{id:'pay1',business_id:'b1',customer_id:'c1',amount:15}],products:[{id:'p1',business_id:'b1',name:'Jar',status:'active'}],customer_groups:[],customer_group_members:[],staff_employees:[]};
  let authCalls=0,queries=[],deny=false;
  globalThis.__fixtureBusiness=async()=>{authCalls++;if(deny)throw new Error('Business access denied');return 'b1';};
  globalThis.__fixtureDeliverySupabase={from(table){
    let rows=fixtures[table]||[],count=false,scope=false;
    function finish(start=0,end=rows.length-1){assert(scope,'business scope required for '+table);queries.push(table);return Promise.resolve({data:rows.slice(start,end+1),count:count?rows.length:null,error:null});}
    return {select(fields,options){count=options?.count==='exact';return this;},eq(key,value){if(key==='business_id'){scope=value==='b1';}rows=rows.filter(row=>row[key]===value);return this;},in(key,values){rows=rows.filter(row=>values.includes(row[key]));return this;},order(){return this;},range(start,end){return finish(start,end);},then(resolve,reject){return finish().then(resolve,reject);}};
  }};
  const {default:service}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
  const initial=service.startBulkWorkspace();
  const [customers,lookups,deliveries,balances]=await Promise.all([initial.customers,initial.lookups,initial.deliveries,initial.balances]);
  assert.equal(authCalls,1);assert.equal(customers.length,1);assert.equal(lookups[0][0].id,'p1');
  assert.equal(deliveries[0].items[0].quantity,2);assert.deepEqual(balances,{c1:45});assert.equal(queries.length,9);
  const monthly=await service.getMonthlyCardWorkspace('c1');
  assert.equal(authCalls,2);assert.equal(monthly[0][0].customerId,'c1');assert.equal(monthly[1][0].id,'p1');
  const refresh=await service.getBulkRefresh();
  assert.equal(authCalls,3);assert.deepEqual(refresh[1],{c1:45});
  await service.getDeliveryWorkspace();assert.equal(authCalls,4);
  deny=true;const before=queries.length;const rejected=service.startBulkWorkspace();
  assert((await Promise.allSettled(Object.values(rejected))).every(r=>r.status==='rejected'));
  assert.equal(queries.length,before);
  delete globalThis.__fixtureDeliverySupabase;delete globalThis.__fixtureBusiness;
});