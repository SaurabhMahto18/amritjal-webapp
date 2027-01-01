import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

test("public warmup excludes owner/admin layout for every public resource page",async()=>{
 const source=await readFile(new URL("../../src/app/router.jsx",import.meta.url),"utf8");
 const pages=source.match(/const PUBLIC_WARMABLE_PAGES = new Set\(\[([^\]]+)\]\)/)?.[1];
 assert.ok(pages);
 for(const name of ["RefundCancellationPage","CookiePolicyPage","AcceptableUsePage","AccountDeletionPage","AboutPage","ContactPage","HelpCenterPage","BusinessGuidesPage","CustomerAccessPage"])assert.ok(pages.includes(name),name);
 assert.match(source,/if \(!PUBLIC_WARMABLE_PAGES\.has\(page\)\)/);
 assert.match(source,/else match\[1\]\.preload\(\)/);
});

test("PWA language downloads are on-demand, hashed and same-origin only",async()=>{
 const source=await readFile(new URL("../../vite.config.js",import.meta.url),"utf8");
 assert.match(source,/globIgnores:.*\{hi,hinglish,bn,mr,ta,te,gu\}/);
 assert.match(source,/sameOrigin && .*hi\|hinglish\|bn\|mr\|ta\|te\|gu/);
 assert.match(source,/amritjal-language-bundles/);
});

test("dashboard actual service reads customer payments only and exposes full filtered history",async()=>{
 let src=await readFile(new URL("../../src/features/dashboard/services/dashboardService.js",import.meta.url),"utf8");
 src=src.replace(/^import .*supabase\/client\.js";/m,"const supabase = globalThis.__fixtureDashboardSupabase;");
 src=src.replace("../../deliveries/services/readCompletePages.js",new URL("../../src/features/deliveries/services/readCompletePages.js",import.meta.url).href);
 const day=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const rows={
 businesses:[{id:"b1",name:"fixture",owner_id:"u1",currency_code:"INR",timezone:"Asia/Kolkata"}],
 customers:[{id:"c1",business_id:"b1",name:"Fixture customer",status:"active",archived:false,opening_balance:10}],
 deliveries:[{id:"d1",business_id:"b1",customer_id:"c1",delivery_date:day,jar_quantity:2,jars_received:1,amount:40}],
 payments:[{id:"p1",business_id:"b1",customer_id:"c1",payment_date:day,purpose:"customer_payment",amount:18,method:"cash"},{id:"p2",business_id:"b1",customer_id:"c1",payment_date:"2026-01-02",purpose:"customer_payment",amount:7,method:"upi"},{id:"p3",business_id:"b1",customer_id:"c1",payment_date:day,purpose:"refund",amount:100,method:"cash"},{id:"p4",business_id:"b2",customer_id:"c1",payment_date:day,purpose:"customer_payment",amount:999,method:"cash"}]
 };
 const queries=[];
 globalThis.__fixtureDashboardSupabase={auth:{getUser:async()=>({data:{user:{id:"u1"}},error:null})},from(table){
  let result=rows[table]||[],fields="*",filters=[];
  function complete(single=false){
    queries.push({table,fields,filters:[...filters]});
    const projection=fields.trim()==="*"||fields.includes("(")?result:result.map(row=>Object.fromEntries(fields.split(",").map(s=>s.trim()).filter(Boolean).map(key=>[key,row[key]])));
    return Promise.resolve({data:single?(projection[0]||null):projection,error:null});
  }
  return {select(s){fields=s;return this},eq(k,v){filters.push([k,v]);result=result.filter(row=>row[k]===v);return this},order(){return this},range(from,to){const count=result.length;return complete().then(r=>({...r,count,data:r.data.slice(from,to+1)}))},limit(n){result=result.slice(0,n);return this},maybeSingle(){return complete(true)},then(r,j){return complete().then(r,j)}};
 }};
 try{
 const {getDashboardSummary}=await import("data:text/javascript;base64,"+Buffer.from(src).toString("base64"));
 const lite=await getDashboardSummary({mode:"home"});
 assert.equal(lite.scope,"home");assert.equal(lite.todayCollection,18);assert.equal(lite.todayPaymentCount,1);assert.equal(lite.activeCustomers,1);
 const names=queries.map(q=>q.table);assert.deepEqual(new Set(names),new Set(["businesses","customers","payments","business_subscriptions"]));assert.deepEqual(queries.find(q=>q.table==="payments").filters,[["business_id","b1"],["purpose","customer_payment"],["payment_date",day]]);
 queries.length=0;
 const summary=await getDashboardSummary();
 assert.equal(summary.todayCollection,18);
 assert.equal(summary.todayReturnedJarCount,1);
 assert.equal(summary.recentDeliveries[0].returnedQuantity,1);
 assert.equal(summary.totalPaymentsReceived,25);
 assert.equal(summary.outstandingBalance,25);
 assert.deepEqual(summary.allPayments.map(p=>p.id),["p1","p2"]);
 const paymentQuery=queries.find(q=>q.table==="payments");
 assert.ok(paymentQuery.fields.includes("purpose"));
 assert.deepEqual(paymentQuery.filters,[["business_id","b1"],["purpose","customer_payment"]]);
 }finally{delete globalThis.__fixtureDashboardSupabase;}
});