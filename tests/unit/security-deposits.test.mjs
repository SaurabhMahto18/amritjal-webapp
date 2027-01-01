import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

const source=(await readFile(new URL("../../src/features/customers/services/securityDepositService.js",import.meta.url),"utf8"))
  .replace('import { supabase } from "../../../lib/supabase/client.js";','const supabase = null;')
  .replace('from "../../deliveries/services/readCompletePages.js";','from "'+new URL("../../src/features/deliveries/services/readCompletePages.js",import.meta.url).href+'";');
const {listSecurityDeposits,saveSecurityDeposit,parseDeposit,summarizeDeposits}=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));

test("deposit values are nonnegative, finite and limited to two decimal places",()=>{
  assert.equal(parseDeposit("123.45"),123.45);assert.equal(parseDeposit("0"),0);
  for(const value of ["","-1","1e3","1.001","Infinity","NaN","999999999999999999999"])assert.throws(()=>parseDeposit(value));
  assert.deepEqual(summarizeDeposits([{security_deposit:10.2},{security_deposit:5.25,archived:true},{security_deposit:0}]),{totalPaise:1545,heldCount:2,archivedPaise:525});
});
test("all deposit balances paginate completely and remain tenant-scoped; clear and edit compare previous state",async()=>{
  const customers=Array.from({length:1101},(_,i)=>({id:"c"+i,business_id:"a",name:"Sample "+i,security_deposit:100,archived:i===1,status:"active"}));
  customers.push({id:"foreign",business_id:"b",security_deposit:900,archived:false,status:"active"});
  const tables={businesses:[{id:"a",owner_id:"owner",name:"Synthetic business"},{id:"b",owner_id:"other"}],customers};
  const calls=[];
  const client={auth:{getUser:async()=>({data:{user:{id:"owner"}}})},from(table){
    let rows=tables[table],count=false,patch=null,scope=null;
    return {
      select(_fields,options={}){count=Boolean(options.count);return this;},
      eq(key,value){if(key==="business_id")scope=value;rows=rows.filter(row=>row[key]===value);return this;},
      is(key,value){rows=rows.filter(row=>row[key]===value);return this;},
      order(){return this;},
      update(value){patch=value;return this;},
      async range(start,end){calls.push({table,scope,start});return {data:rows.slice(start,Math.min(end+1,start+200)),count:count?rows.length:null,error:null};},
      async maybeSingle(){if(patch&&rows.length===1){calls.push({table,scope,patch});Object.assign(rows[0],patch);}return {data:rows.length===1?{...rows[0]}:null,error:null};}
    };
  }};
  const {business,rows}=await listSecurityDeposits(client);
  assert.equal(business.id,"a");assert.equal(rows.length,1101);assert.equal(calls.filter(c=>c.table==="customers").length,6);
  assert.ok(calls.every(c=>c.scope==="a"));
  const first={...rows[0]};assert.equal((await saveSecurityDeposit(first,"125.50",client)).security_deposit,125.5);
  await assert.rejects(()=>saveSecurityDeposit(first,"0",client),/changed/);
  const current={...customers[0]};assert.equal((await saveSecurityDeposit(current,"0",client)).security_deposit,0);assert.equal(customers.length,1102);
  await assert.rejects(()=>saveSecurityDeposit(rows[1],0,client),/Archived/);
  await assert.rejects(()=>saveSecurityDeposit(customers.at(-1),0,client),/different workspace/);
  assert.equal(customers.at(-1).security_deposit,900);
});
test("dedicated register is wired to routes, sidebar and existing thermal printing; clearing never deletes a customer",async()=>{
  const page=await readFile(new URL("../../src/features/customers/pages/SecurityDepositsPage.jsx",import.meta.url),"utf8");
  const router=await readFile(new URL("../../src/app/router.jsx",import.meta.url),"utf8");
  const sidebar=await readFile(new URL("../../src/components/layout/Sidebar.jsx",import.meta.url),"utf8");
  assert.match(router,/path="\/security-deposits" element=\{<SecurityDepositsPage \/>\}/);
  assert.match(sidebar,/path: "\/security-deposits"/);
  assert.match(page,/dialog.kind==="delete"\?0:parseDeposit/);
  assert.match(page,/\["58","80"\]/);assert.match(page,/buildReceiptDocument/);assert.match(page,/printerApi.printReceipt/);assert.match(page,/not a receipt of a new payment or refund/);
  assert.doesNotMatch(source,/\.delete\(/);
});