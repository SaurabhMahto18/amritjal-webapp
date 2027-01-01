import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Search, Users, Wallet, Pencil, Trash2, Printer, X, AlertCircle, LoaderCircle, Plus, ChevronLeft, ChevronRight } from "lucide-react";
import { useLanguage } from "../../../i18n/LanguageProvider";
import { listSecurityDeposits, saveSecurityDeposit, summarizeDeposits, isArchivedDeposit, parseDeposit } from "../services/securityDepositService";
import { getPrinterSettings } from "../../invoices/services/printer/printerSettingsStore";
import "./security-deposits.css";
const money = value=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(value??0));
const plainMoney = value=>"Rs. "+Number(value??0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
const PAGE_SIZE=30;
const receiptText=(business,row)=>([
  business?.name || "Business",
  "SECURITY DEPOSIT BALANCE",
  "Printed: "+new Date().toLocaleString("en-IN"),
  "Customer: "+(row.name||"-"),
  ...(row.phone?["Phone: "+row.phone]:[]),
  "Held balance: "+plainMoney(row.security_deposit),
  isArchivedDeposit(row)?"Status: Archived":"Status: Recorded balance",
  "Refundable deposit held separately from billing dues.",
  "Balance statement only - not a receipt of a new payment or refund.",
  "JalVyapar by Amrit Jal",
]).map(line=>String(line).replace(/[\u0000-\u001f\u007f]/g," "));
function systemPrint(lines,width) {
  const popup=window.open("","_blank","width=420,height=650");
  if(!popup)throw new Error("Allow pop-ups to open the system print preview.");
  popup.opener=null;
  const doc=popup.document;
  doc.title="Security Deposit Balance";
  const style=doc.createElement("style");
  style.textContent="@page{size:"+width+"mm auto;margin:2mm}*{box-sizing:border-box}body{margin:0;background:white;color:#111;font:12px/1.5 monospace;width:"+ (Number(width)-4) +"mm;overflow-wrap:anywhere}h2,p{margin:0 0 6px}h2{text-align:center;font-size:14px}hr{border:0;border-top:1px dashed #333;margin:8px 0}";
  doc.head.append(style);
  lines.forEach((line,index)=>{const element=doc.createElement(index<2?"h2":"p");element.textContent=line;doc.body.append(element);if(index===1||index===5)doc.body.append(doc.createElement("hr"));});
  popup.focus();popup.print();
}
export default function SecurityDepositsPage() {
  const {t}=useLanguage();
  const [workspace,setWorkspace]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[notice,setNotice]=useState("");
  const [search,setSearch]=useState(""),[filter,setFilter]=useState("held"),[page,setPage]=useState(0),[reload,setReload]=useState(0);
  const [dialog,setDialog]=useState(null),[amount,setAmount]=useState(""),[busy,setBusy]=useState(false),[dialogError,setDialogError]=useState("");
  const [paperWidth,setPaperWidth]=useState(()=>getPrinterSettings().paperWidth==="58"?"58":"80");
  const busyRef=useRef(false);
  useEffect(()=>{let active=true;setLoading(true);setError("");setWorkspace(null);listSecurityDeposits().then(value=>{if(active)setWorkspace(value);}).catch(e=>{if(active)setError(e?.message||"Could not load security deposits.");}).finally(()=>{if(active)setLoading(false);});return()=>{active=false};},[reload]);
  const rows=workspace?.rows||[];
  const summary=useMemo(()=>summarizeDeposits(rows),[rows]);
  const filtered=useMemo(()=>rows.filter(row=>{
    const held=Number(row.security_deposit??0)>0;
    if(filter==="held"&&!held||filter==="zero"&&held||filter==="archived"&&!isArchivedDeposit(row))return false;
    const query=search.trim().toLowerCase();
    return !query||[row.name,row.phone,row.status].some(value=>String(value||"").toLowerCase().includes(query));
  }).sort((a,b)=>String(a.name||"").localeCompare(String(b.name||""))),[rows,filter,search]);
  const pages=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE)),currentPage=Math.min(page,pages-1);
  const shown=filtered.slice(currentPage*PAGE_SIZE,(currentPage+1)*PAGE_SIZE);
  const open=(kind,row)=>{setDialog({kind,row});setAmount(String(row.security_deposit??0));setDialogError("");setNotice("");};
  const close=()=>{if(!busyRef.current){setDialog(null);setDialogError("");}};
  useEffect(()=>{if(!dialog)return;const onKey=e=>{if(e.key==="Escape"&&!busyRef.current)setDialog(null);};window.addEventListener("keydown",onKey);return()=>window.removeEventListener("keydown",onKey);},[dialog]);
  const save=async e=>{
    e.preventDefault();if(!dialog||busyRef.current)return;
    setDialogError("");
    try{
      const next=dialog.kind==="delete"?0:parseDeposit(amount);
      busyRef.current=true;setBusy(true);
      const updated=await saveSecurityDeposit(dialog.row,next);
      setWorkspace(previous=>previous?{...previous,rows:previous.rows.map(row=>row.id===updated.id?updated:row)}:previous);
      setDialog(null);setNotice(dialog.kind==="delete"?t("Deposit balance cleared. No customer was deleted."):t("Security deposit saved successfully."));
    }catch(e){setDialogError(e?.message||"Could not update deposit.");}finally{busyRef.current=false;setBusy(false);}
  };
  const print=async direct=>{
    if(!dialog||busyRef.current)return;setDialogError("");
    try{
      const lines=receiptText(workspace.business,dialog.row);
      if(!direct){systemPrint(lines,paperWidth);return;}
      busyRef.current=true;setBusy(true);
      const [printerApi,{buildReceiptDocument}]=await Promise.all([import("../../invoices/services/printer/printerService"),import("../../invoices/services/printer/escPosService")]);
      const status=await printerApi.getPrinterStatus();
      if(!status?.ready&&!status?.connected)throw new Error("Connect a thermal printer in Printer Settings first, or use System Print.");
      const printer=status.printer||await printerApi.getActivePrinter();
      if(!printer)throw new Error("No connected printer found.");
      const sections=lines.map((text,index)=>({type:index===0||index===1?"bold":"text",text}));
      const bytes=buildReceiptDocument({paperWidth,sections,cut:false,feedLines:3});
      const result=await printerApi.printReceipt({data:bytes,printer,paperWidth});
      if(result?.success!==true)throw new Error(result?.message||"The printer did not confirm the send.");
      setNotice(t("Receipt data sent to printer. Check the printed slip."));
      setDialog(null);
    }catch(e){setDialogError(e?.message||"Printing failed.");}finally{busyRef.current=false;setBusy(false);}
  };
  return <main className="deposit-page min-h-screen px-3 py-4 sm:px-5 lg:px-7">
    <div className="deposit-canvas mx-auto max-w-[1500px] space-y-3">
      <header className="deposit-hero"><div className="deposit-hero-icon"><ShieldCheck size={26}/></div><div><h1>{t("Security Deposits")}</h1><p>{t("Customer deposit register · current refundable balances")}</p></div></header>
      <section className="deposit-metrics">
        <article><Wallet size={20}/><span>{t("Total deposits held")}</span><strong>{workspace?money(summary.totalPaise/100):"-"}</strong></article>
        <article><Users size={20}/><span>{t("Customers with deposits")}</span><strong>{workspace?summary.heldCount:"-"}</strong></article>
        <article><ShieldCheck size={20}/><span>{t("Archived customer deposits")}</span><strong>{workspace?money(summary.archivedPaise/100):"-"}</strong></article>
      </section>
      <p className="deposit-note">{t("Only current balances are stored. This register does not represent a payment or refund history.")}</p>
      {notice&&<div role="status" className="deposit-message">{notice}</div>}
      {error&&<div role="alert" className="deposit-message deposit-error"><AlertCircle size={18}/>{error}<button type="button" onClick={()=>setReload(x=>x+1)}>{t("Retry")}</button></div>}
      <section className="deposit-list">
        <div className="deposit-toolbar"><label className="deposit-search"><Search size={17}/><input aria-label={t("Search customers")} placeholder={t("Search customers")} value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}}/></label>
          <div className="deposit-filters">{[["held","Deposits held"],["all","All customers"],["zero","No deposit"],["archived","Archived"]].map(([key,label])=><button key={key} type="button" aria-pressed={filter===key} onClick={()=>{setFilter(key);setPage(0)}}>{t(label)}</button>)}</div></div>
        {loading?<div className="deposit-empty" role="status"><LoaderCircle className="animate-spin" size={20}/>{t("Loading security deposits...")}</div>:!workspace?<div className="deposit-empty">{t("Deposit records unavailable.")}</div>:!shown.length?<div className="deposit-empty">{t("No matching deposit records.")}</div>:<>
          <div className="deposit-table-head"><span>{t("Customer")}</span><span>{t("Held security deposit")}</span><span>{t("Actions")}</span></div>
          {shown.map(row=><article className="deposit-row" key={row.id}>
            <div className="deposit-customer"><span className="deposit-avatar"><Users size={19}/></span><div><Link to={"/customers/"+encodeURIComponent(row.id)}>{row.name||t("Customer")}</Link><small>{row.phone||"-"}{isArchivedDeposit(row)?" · "+t("Archived"):""}</small></div></div>
            <div className="deposit-amount"><strong>{money(row.security_deposit)}</strong><small>{Number(row.security_deposit??0)>0?t("Held"):t("No deposit")}</small></div>
            <div className="deposit-actions">
              <button type="button" disabled={isArchivedDeposit(row)} onClick={()=>open("edit",row)} aria-label={t("Edit")+" "+row.name}>{Number(row.security_deposit??0)>0?<Pencil size={15}/>:<Plus size={15}/>}<span>{t("Edit")}</span></button>
              <button type="button" className="deposit-delete" disabled={isArchivedDeposit(row)||!(Number(row.security_deposit??0)>0)} onClick={()=>open("delete",row)} aria-label={t("Delete")+" "+row.name}><Trash2 size={15}/><span>{t("Delete")}</span></button>
              <button type="button" className="deposit-print" onClick={()=>open("print",row)} aria-label={t("Thermal print")+" "+row.name}><Printer size={15}/><span>{t("Print")}</span></button>
            </div>
          </article>)}
          <div className="deposit-pagination"><span>{filtered.length} {t("records")}</span><button disabled={currentPage===0} onClick={()=>setPage(p=>Math.max(0,p-1))}><ChevronLeft size={16}/></button><span>{currentPage+1} / {pages}</span><button disabled={currentPage>=pages-1} onClick={()=>setPage(p=>Math.min(pages-1,p+1))}><ChevronRight size={16}/></button></div>
        </>}
      </section>
      <p className="deposit-note">{t("Archived customers remain visible but cannot be edited. Clearing a balance does not issue a refund or delete a customer.")}</p>
    </div>
    {dialog&&<div className="deposit-overlay" onClick={e=>{if(e.target===e.currentTarget)close()}}><section role="dialog" aria-modal="true" aria-label={dialog.kind==="print"?t("Thermal print"):dialog.kind==="delete"?t("Clear security deposit"):t("Edit security deposit")} className="deposit-modal">
      <header><h2>{t(dialog.kind==="print"?"Thermal print":dialog.kind==="delete"?"Clear security deposit":"Edit security deposit")}</h2><button type="button" onClick={close} disabled={busy} aria-label={t("Close")}><X size={20}/></button></header>
      <p><b>{dialog.row.name}</b> · {money(dialog.row.security_deposit)}</p>
      {dialogError&&<div role="alert" className="deposit-message deposit-error">{dialogError}</div>}
      {dialog.kind==="print"?<>
        <div className="deposit-filters">{["58","80"].map(width=><button key={width} type="button" aria-pressed={paperWidth===width} onClick={()=>setPaperWidth(width)} disabled={busy}>{width}mm</button>)}</div>
        <div className="deposit-receipt" data-paper={paperWidth}>{receiptText(workspace.business,dialog.row).map((line,i)=><p key={i}>{line}</p>)}</div>
        <div className="deposit-modal-actions"><Link to="/invoices/printer-settings">{t("Printer Settings")}</Link><button type="button" disabled={busy} onClick={()=>print(false)}>{t("System Print")}</button><button type="button" className="deposit-primary" disabled={busy} onClick={()=>print(true)}><Printer size={16}/>{t(busy?"Printing...":"Thermal Print")}</button></div>
      </>:<form onSubmit={save}>
        {dialog.kind==="delete"?<p className="deposit-note">{t("This will set the recorded deposit balance to zero. It does not refund money or delete the customer. Continue only if the balance should be cleared.")}</p>:<label>{t("New held balance")}<input type="number" min="0" step="0.01" required autoFocus value={amount} onChange={e=>setAmount(e.target.value)} disabled={busy}/></label>}
        <div className="deposit-modal-actions"><button type="button" disabled={busy} onClick={close}>{t("Cancel")}</button><button type="submit" disabled={busy} className={dialog.kind==="delete"?"deposit-delete-confirm":"deposit-primary"}>{t(busy?"Saving...":dialog.kind==="delete"?"Clear balance":"Save")}</button></div>
      </form>}
    </section></div>}
  </main>;
}