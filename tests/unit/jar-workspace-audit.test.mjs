import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const day="2027-01-01";
const row=(id,t,qty,more={})=>({id,business_id:"b1",product_id:"p1",movement_type:t,quantity:qty,transaction_date:day,created_at:day,...more});
test("jar snapshots reuse one business scope, paginate all records and avoid names on numeric reads",async()=>{
 let src=await readFile(new URL("../../src/features/jars/services/jarService.js",import.meta.url),"utf8");
 src=src.replace(/^import .*supabase\/client";/m,"const supabase=globalThis.__jarFixture;");
 src=src.replace("../../deliveries/services/readCompletePages.js",new URL("../../src/features/deliveries/services/readCompletePages.js",import.meta.url).href);
 const jarRows=Array.from({length:1105},(_,i)=>row("o"+i,"opening",1));
 jarRows.push(row("d","delivered",20,{customer_id:"archived"}),row("r","returned",3,{customer_id:"archived"}),row("l","loaded",10,{employee_id:"e1"}),row("dl","delivered",5,{employee_id:"e1",customer_id:"c1"}),row("u","unloaded",2,{employee_id:"e1"}),row("foreign","opening",999,{business_id:"b2"}));
 const rows={businesses:[{id:"b1",owner_id:"u1"}],products:[{id:"p1",name:"Jar",business_id:"b1"},{id:"p2",name:"Other",business_id:"b2"}],customers:[{id:"c1",name:"Active customer",business_id:"b1",archived:false},{id:"archived",name:"Archived customer",business_id:"b1",archived:true}],staff_employees:[{id:"e1",name:"Staff",business_id:"b1"}],jar_transactions:jarRows};
 let calls=[],auth=0;
 globalThis.__jarFixture={auth:{getSession:async()=>{auth++;return {data:{session:{user:{id:"u1"}}},error:null}}},from(table){let result=rows[table]||[],fields="*",filters=[];
 function complete(single=false,from=0,to=Infinity){calls.push({table,fields,filters:[...filters]});const count=result.length,data=result.slice(from,Math.min(to+1,from+400)).map(r=>fields==="*"?r:Object.fromEntries(fields.split(",").map(f=>f.trim()).map(k=>[k,r[k]])));return Promise.resolve({data:single?(data[0]||null):data,count,error:null})}
 return {select(s){fields=s;return this},eq(k,v){filters.push([k,v]);result=result.filter(r=>r[k]===v);return this},in(k,v){filters.push([k,v]);result=result.filter(r=>v.includes(r[k]));return this},order(){return this},range(from,to){return complete(false,from,to)},maybeSingle(){return complete(true)},then(r,j){return complete().then(r,j)}};}};
 try{const {jarService}=await import("data:text/javascript;base64,"+Buffer.from(src).toString("base64"));
 const available=await jarService.getAvailableStock();assert.equal(available,1080);assert.equal(auth,1);assert.ok(!calls.some(c=>["customers","staff_employees"].includes(c.table)));assert.equal(calls.filter(c=>c.table==="jar_transactions").length,3);assert.ok(calls.filter(c=>c.table==="jar_transactions").every(c=>c.filters.some(([k,v])=>k==="business_id"&&v==="b1")));
 calls=[];auth=0;const snap=await jarService.getInventorySummary({includeNames:false});assert.equal(snap.available,available);assert.equal(snap.products[0].totalWithCustomers,22);assert.equal(auth,1);assert.ok(!calls.some(c=>c.table==="customers"||c.table==="staff_employees"));
 calls=[];auth=0;const [tx,products,customers,employees,full]=await jarService.getWorkspace();assert.equal(full.available,available);assert.equal(tx.length,1110);assert.equal(tx.find(t=>t.id==="d").customerName,"Archived customer");assert.equal(tx.find(t=>t.id==="l").employeeName,"Staff");assert.equal(full.products[0].totalWithCustomers,22);assert.equal(auth,1);
 assert.equal(calls.filter(c=>c.table==="products").length,1);assert.equal(calls.filter(c=>c.table==="staff_employees").length,1);assert.equal(calls.filter(c=>c.table==="customers").length,2);
 }finally{delete globalThis.__jarFixture;}
});