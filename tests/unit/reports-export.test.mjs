import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { REPORT_ITEMS, getColumns, buildReports, createSampleReportData, createReportWorkbook, makeReportCsv, createReportPdf, getCellValue } from "../../src/features/reports/utils/reportHelpers.js";

const entries = () => {
  const reports = buildReports(createSampleReportData());
  return REPORT_ITEMS.map(item => ({id:item.id,label:item.label,columns:getColumns(item.id),rows:reports[item.id]}));
};
test("every supported report has explicitly synthetic sample rows, canonical columns and appropriate count formatting",()=>{
  const sample=entries();
  assert.equal(sample.length,13);
  for(const entry of sample){assert.ok(entry.columns.length,entry.id);assert.ok(entry.rows.length,entry.id);for(const row of entry.rows)for(const [key] of entry.columns)assert.ok(Object.hasOwn(row,key),entry.id+" "+key);}
  assert.equal(getCellValue(sample[0].rows[0],"value"),"2");
  assert.match(getCellValue(sample[0].rows[2],"value"),/₹/);
});
test("bulk Excel contains metadata and one labeled, numeric-preserving sheet per sample report",async()=>{
  const {workbook,XLSX}=await createReportWorkbook({entries:entries(),sample:true,periodLabel:"Illustrative sample period"});
  const bytes=XLSX.write(workbook,{type:"array",bookType:"xlsx"});const decoded=XLSX.read(bytes,{type:"array"});
  assert.equal(decoded.SheetNames.length,14);
  assert.match(XLSX.utils.sheet_to_json(decoded.Sheets[decoded.SheetNames[0]],{header:1})[0][1],/SAMPLE/);
  const delivery=XLSX.utils.sheet_to_json(decoded.Sheets[decoded.SheetNames.find(n=>n.includes("Deliveries"))],{header:1});
  assert.deepEqual(delivery[0],["Date","Customer","Jars","Rate","Amount"]);
  assert.equal(delivery[1][4],80);
});
test("CSV is UTF-8, supports union of selected report columns, and neutralizes formulas in strings",()=>{
  const value=makeReportCsv({entries:[...entries().slice(0,2),{id:"test",label:"Test",columns:[["name","Name"],["amount","Amount"]],rows:[{name:"=SUM(1,2)",amount:-20}]}],periodLabel:"January",sample:true});
  assert.equal(value.charCodeAt(0),0xfeff);assert.match(value,/SAMPLE - NOT BUSINESS RECORDS/);assert.ok(value.includes("Sample customer A"));
  assert.ok(value.includes("\"'=SUM(1,2)\""));assert.ok(value.includes('"-20"'));
});
test("bulk PDFs include separate report sections, sample identifiers and final page numbering",async()=>{
  const doc=await createReportPdf({entries:entries(),periodLabel:"Illustrative sample period",sample:true});
  assert.ok(doc.internal.getNumberOfPages()>=13);
  const pdf=Buffer.from(doc.output("arraybuffer")).toString("latin1");
  assert.ok(pdf.startsWith("%PDF"));assert.ok(pdf.includes("SAMPLE - NOT BUSINESS RECORDS"));assert.ok(pdf.includes("Page 1 of"));
});
test("report reads use complete bounded pages, owner scope, inclusive dates and real linked event payments",async()=>{
  const source=(await readFile(new URL("../../src/features/reports/services/reportService.js",import.meta.url),"utf8"))
    .replace('import { supabase } from "../../../lib/supabase/client";','const supabase = globalThis.__reportsTestClient;')
    .replace('from "../../deliveries/services/readCompletePages.js";','from "'+new URL("../../src/features/deliveries/services/readCompletePages.js",import.meta.url).href+'";');
  const owner="owner-a",tenant="biz-a",other="biz-b",date="2026-01-05";
  const rows={businesses:[{id:tenant,owner_id:owner,name:"Sample test business"},{id:other,owner_id:"owner-b"}],
    deliveries:[...Array.from({length:1101},(_,i)=>({id:"d"+i,business_id:tenant,delivery_date:date,jar_quantity:1,jar_rate:20,amount:20})),{id:"foreign",business_id:other,delivery_date:date,jar_quantity:9,amount:90}],
    payments:[{id:"p1",business_id:tenant,payment_date:date,event_id:"oldEvent",payment_method:"upi",amount:50}],
    events:[{id:"oldEvent",business_id:tenant,event_name:"Prior event",start_on:"2025-12-31"},{id:"currentEvent",business_id:tenant,event_name:"Current event",start_on:date}],
    customers:[],expenses:[],invoices:[],staff_employees:[],staff_dispatches:[],staff_financial_transactions:[],staff_attendance:[]};
  const calls=[];
  globalThis.__reportsTestClient={auth:{getUser:async()=>({data:{user:{id:owner}}})},from(table){
    let result=rows[table]||[],options={},scope=null;
    const query={select(select,opts={}){options=opts;return this;},eq(key,val){if(key==="business_id") scope=val;result=result.filter(r=>r[key]===val);return this;},gte(key,val){result=result.filter(r=>r[key]>=val);return this;},lte(key,val){result=result.filter(r=>r[key]<=val);return this;},in(key,vals){result=result.filter(r=>vals.includes(r[key]));return this;},order(){return this;},async maybeSingle(){return {data:result[0]||null,error:null};},async range(start,end){calls.push({table,scope,start});return {data:result.slice(start,Math.min(end+1,start+200)),count:options.count?result.length:null,error:null};}};
    return query;
  }};
  try{
    const {getReportData,validateReportRange}=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
    assert.throws(()=>validateReportRange("2026-02-30","2026-03-01"),/valid/);
    const data=await getReportData({fromDate:"2026-01-01",toDate:"2026-01-31"});
    assert.equal(data.deliveries.length,1101);assert.equal(data.summary.deliveryValue,22020);
    assert.equal(data.events.length,1);assert.equal(data.eventPayments[0].event_name,"Prior event");
    assert.ok(calls.every(c=>c.scope===tenant));
    assert.equal(calls.filter(c=>c.table==="deliveries").length,6);
  }finally{delete globalThis.__reportsTestClient;}
});
test("reports route mounts real bulk workspace and stale snapshots cannot export",async()=>{
  const router=await readFile(new URL("../../src/app/router.jsx",import.meta.url),"utf8");
  const page=await readFile(new URL("../../src/features/reports/pages/ReportsPage.jsx",import.meta.url),"utf8");
  assert.match(router,/path="\/reports\/bulk"\s+element=\{<ReportsPage bulk \/>\}/);
  assert.match(page,/snapshot\?\.key===rangeKey && !loading/);
  assert.match(page,/sample\?sampleData|source==="sample"\?sampleData/);
  assert.match(page,/rows:filteredRows/);
});
