import { useLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart3, Download, FileSpreadsheet, FileText, Layers, CalendarDays, Search, Eye, AlertCircle, LoaderCircle, ChevronLeft, ChevronRight, Check, X } from "lucide-react";
import { getReportData, validateReportRange } from "../services/reportService";
import ReportOverview from "../components/ReportOverview";
import ReportTable from "../components/ReportTable";
import { REPORT_GROUPS, REPORT_ITEMS, REPORT_DESCRIPTIONS, getCurrentMonth, getMonthLabel, getPeriodLabel, getSummaryMetrics, buildReports, getColumns, getCellValue, createSampleReportData, exportReportsExcel, exportReportsPdf, exportReportsCsv } from "../utils/reportHelpers";
import "./reports-workspace.css";


const formats = [{id:"xlsx",label:"Excel",Icon:FileSpreadsheet,export:exportReportsExcel},{id:"pdf",label:"PDF",Icon:FileText,export:exportReportsPdf},{id:"csv",label:"CSV",Icon:Download,export:exportReportsCsv}];
const currentDate = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
};
function monthBounds(month) {
  if (!/^\d{4}-\d{2}$/.test(month || "")) return null;
  const [year,num]=month.split("-").map(Number);
  if(num<1||num>12)return null;
  return {fromDate:month+"-01",toDate:month+"-"+String(new Date(year,num,0).getDate()).padStart(2,"0")};
}
function ExportActions({ disabled, exporting, count, onExport, label, t }) {
  return <div className="report-export-actions" aria-label={label}>
    {formats.map(({id,label:formatLabel,Icon})=><button key={id} type="button" disabled={disabled || exporting} aria-busy={exporting} onClick={()=>onExport(id)}
      className={"report-export-button report-export-"+id} aria-label={label+" "+formatLabel}>
      {exporting?<LoaderCircle size={16} className="motion-safe:animate-spin"/>:<Icon size={16}/>}<span>{formatLabel}</span>
    </button>)}
    {count != null && <span className="report-export-count">{count} {t(count===1?"record":"records")}</span>}
  </div>;
}
export default function ReportsPage({bulk=false}) {
  const {t}=useLanguage();
  const [month,setMonth]=useState(getCurrentMonth);
  const [from,setFrom]=useState(()=>getCurrentMonth()+"-01");
  const [to,setTo]=useState(currentDate);
  const [selectedReport,setSelectedReport]=useState("monthlySales");
  const [source,setSource]=useState("live");
  const [selection,setSelection]=useState(()=>REPORT_ITEMS.map(item=>item.id));
  const [snapshot,setSnapshot]=useState(null);
  const [loading,setLoading]=useState(true);
  const [loadError,setLoadError]=useState("");
  const [exportError,setExportError]=useState("");
  const [retry,setRetry]=useState(0);
  const [exporting,setExporting]=useState(false);
  const busy=useRef(false);
  const [search,setSearch]=useState("");
  const [catalogSearch,setCatalogSearch]=useState("");
  const [page,setPage]=useState(0);
  const sampleData=useMemo(createSampleReportData,[]);
  const range=useMemo(()=>{
    try {const input=bulk?{fromDate:from,toDate:to}:monthBounds(month);return input?validateReportRange(input.fromDate,input.toDate):null;}catch{return null;}
  },[bulk,from,to,month]);
  const rangeKey=range ? range.fromDate+"/"+range.toDate : "";
  const periodLabel=source==="sample" ? "Illustrative sample period" : bulk?getPeriodLabel(range||{}):getMonthLabel(month);
  const fileTag=source==="sample"?"sample":bulk?(range?range.fromDate+"-to-"+range.toDate:"range"):month;

  useEffect(()=>{
    const previousTitle=document.title;document.title=(bulk?"Bulk Reports":"Monthly Reports")+" | JalVyapar";
    return ()=>{document.title=previousTitle};
  },[bulk]);

  useEffect(()=>{
    let active=true;
    if(source!=="live")return;
    if(!range){setLoading(false);setSnapshot(null);setLoadError(t("Select a valid reporting date range."));return;}
    setLoading(true);setLoadError("");setSnapshot(null);
    getReportData({...range,month:bulk?null:month}).then(data=>{
      if(active)setSnapshot({key:rangeKey,data});
    }).catch(error=>{
      if(active)setLoadError(error?.message||"Could not load reports.");
    }).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[rangeKey,source,retry,bulk,month]); // date key represents the validated inclusive selection

  useEffect(()=>{setSearch("");setPage(0);setExportError("");},[selectedReport,source,rangeKey]);
  const liveData=snapshot?.key===rangeKey && !loading ? snapshot.data:null;
  const data=source==="sample"?sampleData:liveData;
  const reports=useMemo(()=>data?buildReports(data):{},[data]);
  const metrics=useMemo(()=>data?getSummaryMetrics(data):[],[data]);
  const item=REPORT_ITEMS.find(x=>x.id===selectedReport)||REPORT_ITEMS[0];
  const columns=getColumns(item.id);
  const unavailable=data?.unavailableReports||{};
  const selectedRows=reports[item.id]||[];
  const filteredRows=useMemo(()=>{
    const query=search.trim().toLocaleLowerCase();
    return query?selectedRows.filter(row=>columns.some(([key])=>String(row[key]??"").toLocaleLowerCase().includes(query)||getCellValue(row,key).toLocaleLowerCase().includes(query))):selectedRows;
  },[selectedRows,search,columns]);
  const pageSize=columns.length>5?12:18;
  const pages=Math.max(1,Math.ceil(filteredRows.length/pageSize));
  const currentPage=Math.min(page,pages-1);
  const visibleRows=filteredRows.slice(currentPage*pageSize,(currentPage+1)*pageSize);
  const sample=source==="sample";
  const liveBlocked=source==="live"&&(!data||!range);
  const unavailableSelected=Boolean(unavailable[item.id]);
  const bulkItems=REPORT_ITEMS.filter(x=>selection.includes(x.id));
  const bulkUnavailable=bulkItems.filter(x=>unavailable[x.id]);
  const reportEntries=(items)=>items.map(x=>({id:x.id,label:t(x.label),columns:getColumns(x.id),rows:reports[x.id]||[]}));
  const onExport=async(format,multiple)=>{
    if(busy.current||liveBlocked||!data)return;
    const entries=multiple?reportEntries(bulkItems):[{id:item.id,label:t(item.label),columns,rows:filteredRows}];
    if(!entries.length||entries.some(entry=>unavailable[entry.id]))return;
    busy.current=true;setExporting(true);setExportError("");
    try{
      await formats.find(f=>f.id===format).export({entries,periodLabel,fileTag,businessName:data.businessName||"",sample});
    }catch(error){setExportError(error?.message||"Unable to export report. Please try again.");}
    finally{busy.current=false;setExporting(false);}
  };
  const changeSelection=id=>setSelection(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);

  return <main data-report-mode={bulk?"bulk":"monthly"} className="jv-reports-workspace min-h-screen bg-[#f4f6fa] text-slate-900">
    <div className="report-canvas mx-auto max-w-[1600px] px-3 pb-12 pt-4 sm:px-5 lg:px-7">
      <header className="report-hero">
        <div className="report-hero-title"><span className="report-hero-icon">{bulk?<Layers size={24}/>:<BarChart3 size={24}/>}</span><div className="min-w-0"><h1>{t(bulk?"Bulk Reports":"Monthly Reports")}</h1><p>{t(bulk?"Select multiple reports and export one combined file.":"Explore, preview and download individual business reports.")}</p></div></div>
        <div className="report-mode-switch" aria-label={t("Reports")}>
          <Link to="/reports" aria-current={!bulk?"page":undefined}>{t("Reports")}</Link>
          <Link to="/reports/bulk" aria-current={bulk?"page":undefined}>{t("Bulk Reports")}</Link>
        </div>
      </header>

      <section className="report-toolbar" data-aj-mobile-toolbar>
        <div className="report-period">
          {bulk?<><label><span>{t("From date")}</span><input type="date" aria-label={t("From date")} value={from} onChange={e=>setFrom(e.target.value)}/></label><label><span>{t("To date")}</span><input type="date" aria-label={t("To date")} value={to} onChange={e=>setTo(e.target.value)}/></label></>
          :<label><span>{t("Reporting month")}</span><input type="month" aria-label={t("Reporting month")} max={getCurrentMonth()} value={month} onChange={e=>setMonth(e.target.value)}/></label>}
          <button type="button" onClick={()=>{setMonth(getCurrentMonth());setFrom(getCurrentMonth()+"-01");setTo(currentDate());}} className="report-secondary"><CalendarDays size={15}/>{t("This Month")}</button>
        </div>
        <div className="report-source" aria-label={t("Report data source")}>
          <button type="button" aria-pressed={!sample} onClick={()=>setSource("live")}>{t("Live data")}</button>
          <button type="button" aria-pressed={sample} onClick={()=>setSource("sample")}><Eye size={15}/>{t("Sample report")}</button>
        </div>
      </section>
      {sample&&<div className="report-sample-notice" role="status"><span className="report-sample-tag"><Eye size={14}/>{t("Sample preview")}</span><span className="report-sample-caption">{t("Example data only. Downloads are marked SAMPLE.")}</span></div>}
      {!sample&&loadError&&<div className="report-error" role="alert"><AlertCircle size={17}/><span>{loadError}</span><button type="button" onClick={()=>setRetry(x=>x+1)}>{t("Retry")}</button></div>}
      {exportError&&<div className="report-error" role="alert"><AlertCircle size={17}/><span>{exportError}</span><button type="button" aria-label={t("Dismiss error")} onClick={()=>setExportError("")}><X size={16}/></button></div>}
      {source==="live"&&loading&&<div className="report-loading" role="status"><LoaderCircle className="motion-safe:animate-spin" size={19}/>{t("Loading reports...")}</div>}
      {!bulk&&data&&<>
        <div className="report-summary-strip"><ReportOverview metrics={metrics}/></div>
        <p className="report-data-note">{t("Collections minus expenses indicates cash movement, not statutory profit. Staff payouts reflect recorded financial transactions.")} {t("Current customers and employees are current records; transactional reports use the selected period.")}</p>
      </>}

      {bulk&&<section className="report-bulk-panel report-card">
        <div className="report-card-heading"><div><h2>{t("Select reports to export")}</h2><p>{selection.length} / {REPORT_ITEMS.length} {t("reports selected")} · {t("Excel contains one sheet per report; PDF contains separate report sections.")}</p></div>
          <div className="report-select-actions"><button type="button" className="report-secondary" onClick={()=>setSelection(REPORT_ITEMS.map(x=>x.id))}>{t("Select all")}</button><button type="button" className="report-secondary" onClick={()=>setSelection([])}>{t("Clear")}</button></div></div>
        <div className="report-bulk-options">
          {REPORT_ITEMS.map(x=><label key={x.id} className="report-bulk-option" data-selected={selection.includes(x.id)}><input type="checkbox" checked={selection.includes(x.id)} onChange={()=>changeSelection(x.id)}/><x.icon size={17} aria-hidden="true"/><span>{t(x.label)}</span><small>{unavailable[x.id]?t("Unavailable"):data?(reports[x.id]?.length||0):"—"}</small></label>)}
        </div>
        {bulkUnavailable.length>0&&<p className="report-data-note">{t("Unselect unavailable reports before exporting.")} {bulkUnavailable.map(x=>t(x.label)).join(", ")}</p>}
        <div className="report-bulk-footer"><div className="report-bulk-summary"><h3>{t("Export package")}</h3><strong>{selection.length} / {REPORT_ITEMS.length}</strong><p>{t("Reports selected")} · {t(sample?"Sample preview":"Live data")}</p></div><span>{t("Report datasets may overlap; totals should not be added across reports.")}</span><ExportActions t={t} label={t("Export selected reports")} disabled={liveBlocked||!bulkItems.length||bulkUnavailable.length>0} exporting={exporting} onExport={format=>onExport(format,true)}/></div>
      </section>}

      {bulk&&data&&<><div className="report-summary-strip"><ReportOverview metrics={metrics}/></div><p className="report-data-note">{t("Collections minus expenses indicates cash movement, not statutory profit.")} {t("Customer and employee lists are current records.")}</p></>}
      <div className="report-workspace-grid">
        <aside className="report-catalog report-card" aria-label={t("Report types")}>
          <div className="report-card-heading"><div><h2>{t("Report library")}</h2><p>{REPORT_ITEMS.length} {t("reports")}</p></div></div>
          <label className="report-search report-catalog-search"><Search size={16}/><input value={catalogSearch} onChange={e=>setCatalogSearch(e.target.value)} placeholder={t("Search reports")} aria-label={t("Search reports")}/></label>
          <div className="report-catalog-desktop">{REPORT_GROUPS.map(group=>{
            const items=group.items.filter(x=>t(x.label).toLowerCase().includes(catalogSearch.trim().toLowerCase()));
            return items.length>0&&<section key={group.category} className="report-catalog-group"><h3><group.icon size={15}/>{t(group.category)}</h3>{items.map(x=><div key={x.id} className="report-catalog-row" data-active={item.id===x.id}><button type="button" onClick={()=>setSelectedReport(x.id)} aria-current={item.id===x.id?"true":undefined}><x.icon size={17}/><span>{t(x.label)}</span><ChevronRight size={13}/></button><button type="button" className="report-sample-icon" title={t("Sample report")} aria-label={t("Sample report")+" "+t(x.label)} onClick={()=>{setSelectedReport(x.id);setSource("sample")}}><Eye size={15}/></button></div>)}</section>;
          })}</div>
          <label className="report-catalog-mobile"><span>{t("Report type")}</span><select value={selectedReport} onChange={e=>setSelectedReport(e.target.value)} aria-label={t("Report type")}>{REPORT_GROUPS.map(g=><optgroup key={g.category} label={t(g.category)}>{g.items.map(x=><option key={x.id} value={x.id}>{t(x.label)}</option>)}</optgroup>)}</select></label>
        </aside>

        <section className="report-card report-preview">
          <div className="report-preview-heading">
            <span className="report-preview-icon"><item.icon size={23}/></span>
            <div className="min-w-0 flex-1"><h2>{t(item.label)}</h2><p>{t(REPORT_DESCRIPTIONS[item.id])}</p><span className={sample?"report-period-label sample":"report-period-label"}>{sample?t("Sample preview"):periodLabel}</span></div>
            <ExportActions t={t} label={t(sample?"Download sample":"Export report")} disabled={liveBlocked||unavailableSelected||filteredRows.length===0} exporting={exporting} onExport={format=>onExport(format,false)} count={data&&!unavailableSelected?filteredRows.length:null}/>
          </div>
          {unavailableSelected?<div className="report-error" role="alert"><AlertCircle size={18}/><span>{unavailable[item.id]}</span><button type="button" onClick={()=>setSource("sample")}>{t("View sample")}</button></div>
          :liveBlocked?<div className="report-empty-preview"><FileText size={26}/><p>{t(loading?"Loading report data...":"Live report data is not available.")}</p><button type="button" className="report-secondary" onClick={()=>setSource("sample")}><Eye size={16}/>{t("View sample")}</button></div>
          :<>
            <div className="report-preview-toolbar"><label className="report-search"><Search size={16}/><input aria-label={t("Search records")} placeholder={t("Search records")} value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}}/></label><span>{t("Export includes all matching records, not only this page.")}</span></div>
            <ReportTable rows={visibleRows} columns={columns} offset={currentPage*pageSize} total={filteredRows.length} title={t(item.label)} businessName={data.businessName} periodLabel={periodLabel} sample={sample} page={currentPage+1} pages={pages}/>
            {pages>1&&<div className="report-pagination"><button type="button" disabled={currentPage===0} onClick={()=>setPage(p=>Math.max(0,p-1))}><ChevronLeft size={16}/>{t("Previous")}</button><span>{currentPage+1} / {pages}</span><button type="button" disabled={currentPage>=pages-1} onClick={()=>setPage(p=>Math.min(pages-1,p+1))}>{t("Next")}<ChevronRight size={16}/></button></div>}
          </>}
        </section>
      </div>
    </div>
  </main>;
}
