import {
  BarChart3,
  CalendarDays,
  FileText,
  Users,
  Droplets,
  Wallet,
  Receipt,
  TrendingUp,
  UserRound,
  Truck,
  IndianRupee,
  Clock,
} from "lucide-react";

export const formatMoney = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

export const getCurrentMonth = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

export const getMonthLabel = (month) => {
  if (!month) return "";
  const [year, number] = month.split("-").map(Number);

  return new Date(year, number - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
};

export const REPORT_GROUPS = [
  {
    category: "Sales & Ops",
    icon: TrendingUp,
    items: [
      { id: "monthlySales", label: "Monthly Sales", icon: TrendingUp },
      { id: "deliveries", label: "Deliveries", icon: Droplets },
      { id: "customers", label: "Customers", icon: Users },
    ],
  },
  {
    category: "Finance",
    icon: Wallet,
    items: [
      { id: "payments", label: "Payments", icon: Wallet },
      { id: "expenses", label: "Expenses", icon: Receipt },
      { id: "invoices", label: "Invoices & Due", icon: FileText },
      { id: "businessSummary", label: "Business Summary", icon: BarChart3 },
    ],
  },
  {
    category: "Employees",
    icon: UserRound,
    items: [
      { id: "employees", label: "Employee Performance", icon: UserRound },
      { id: "employeePayments", label: "Employee Payments", icon: IndianRupee },
      { id: "employeeAttendance", label: "Attendance", icon: Clock },
      { id: "employeeDispatches", label: "Employee Dispatches", icon: Truck },
    ],
  },
  {
    category: "Events",
    icon: CalendarDays,
    items: [
      { id: "events", label: "Events", icon: CalendarDays },
      { id: "eventPayments", label: "Event Payments", icon: Wallet },
    ],
  },
];


export const REPORT_ITEMS = REPORT_GROUPS.flatMap(group => group.items.map(item => ({ ...item, category:group.category })));
export const REPORT_DESCRIPTIONS = {
  monthlySales: "Deliveries, recorded sales and collections",
  deliveries: "Delivery records by delivery date",
  customers: "Current customer records, not a historical snapshot",
  payments: "Recorded payments in the selected period",
  expenses: "Recorded expenses by expense date",
  invoices: "Invoice totals and outstanding balance for the selected period",
  businessSummary: "Recorded period activity and current customer/staff information",
  employees: "Current employee records and dispatch activity for the period",
  employeePayments: "Recorded staff financial transactions",
  employeeAttendance: "Staff attendance by date",
  employeeDispatches: "Staff dispatches, deliveries, returns and pending jars",
  events: "Events starting in the selected period; current recorded event totals",
  eventPayments: "Payments with a recorded event link, by payment date",
};

export function createSampleReportData() {
  const date = "2026-01-05";
  const sampleCustomer = { name:"Sample customer A" };
  return {
    businessName:"Illustrative sample business", month:"2026-01", range:{fromDate:"2026-01-01",toDate:"2026-01-31"},
    customers:[{name:"Sample customer A",phone:"SAMPLE",status:"active",opening_balance:100},{name:"Sample customer B",phone:"SAMPLE",status:"active",opening_balance:0}],
    deliveries:[{delivery_date:date,customers:sampleCustomer,jar_quantity:4,jar_rate:20,amount:80},{delivery_date:date,customers:{name:"Sample customer B"},jar_quantity:2,jar_rate:20,amount:40}],
    payments:[{payment_date:date,customers:sampleCustomer,payment_method:"cash",amount:100,reference_no:"SAMPLE-001"},{payment_date:date,customers:sampleCustomer,payment_method:"upi",amount:150,reference_no:"SAMPLE-002"}],
    expenses:[{expense_date:date,title:"Sample transport",category:"Transport",vendor:"Sample vendor",payment_method:"cash",amount:40}],
    invoices:[{invoice_date:date,invoice_number:"SAMPLE-INV-01",customers:sampleCustomer,total_amount:300,paid_amount:150,balance:150,status:"partial"}],
    employeePerformance:[{employee_name:"Sample staff A",phone:"SAMPLE",role:"Delivery",status:"active",monthly_salary:9000,trips:1,jars_delivered:6,pending_jars:1}],
    salaryTransactions:[{transaction_date:date,employee_name:"Sample staff A",transaction_type:"salary",amount:500,payment_method:"cash",reference:"SAMPLE",notes:"Example payout"}],
    attendance:[{attendance_date:date,employee_name:"Sample staff A",status:"present",notes:"Illustrative only"}],
    dispatches:[{dispatch_date:date,employee_name:"Sample staff A",trip_label:"Sample route",area:"Sample area",vehicle_number:"SAMPLE",jars_taken:8,jars_delivered:6,jars_returned:1,jars_damaged:0,jars_missing:0,pending_jars:1}],
    events:[{event_name:"Sample event",start_on:date,end_on:date,status:"pending",payment_status:"partial",event_invoice:500,due_amount:350,advance_amount:0,event_payment:150,delivered:10,received:8,customers:sampleCustomer}],
    eventPayments:[{payment_date:date,event_name:"Sample event",customers:sampleCustomer,payment_method:"upi",amount:150,reference_no:"SAMPLE-002"}],
    summary:{activeCustomers:2,deliveredJars:6,deliveryValue:120,collections:250,expenseTotal:40,invoiceValue:300,outstandingInvoices:150,operatingNet:210,employeeCount:1,employeeTrips:1,employeePayments:500},
  };
}

export const getPeriodLabel = ({fromDate,toDate} = {}) => fromDate && toDate ? fromDate + " to " + toDate : "";
export const MONEY_KEYS = new Set([
  "amount",
  "rate",
  "total",
  "paid",
  "balance",
  "monthly_salary",
  "opening_balance",
  "value",
  "advance",
]);

const SUMMABLE_KEYS = new Set([
  "amount",
  "total",
  "paid",
  "balance",
  "jars",
  "jars_delivered",
  "jars_taken",
  "jars_returned",
  "jars_damaged",
  "jars_missing",
  "advance",
  "pending_jars",
  "trips",
  "monthly_salary",
  "opening_balance",
]);

export const isMoneyCell = (row, key) => MONEY_KEYS.has(key) && !(key === "value" && row?.kind === "count");
export function getCellValue(row, key) {
  const value = row?.[key];
  if (value == null || value === "") return "—";
  if (typeof value === "number" && isMoneyCell(row,key)) {
    return formatMoney(value);
  }
  return String(value);
}

function formatPdfMoney(value) {
  const num = Number(value || 0);
  return `Rs. ${num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getPdfCellValue(row, key) {
  const value = row?.[key];
  if (value == null || value === "") return "—";

  if (typeof value === "number") {
    if (isMoneyCell(row,key)) return formatPdfMoney(value);
    return value.toLocaleString("en-IN");
  }

  return String(value);
}

export function getSummaryMetrics(data) {
  return [
    {
      key: "collections",
      title: "Collections",
      value: formatMoney(data.summary.collections),
      detail: "Payments received",
      icon: Wallet,
      highlight: true,
    },
    {
      key: "delivery",
      title: "Delivery Value",
      value: formatMoney(data.summary.deliveryValue),
      detail: `${data.summary.deliveredJars.toLocaleString("en-IN")} jars (${data.deliveries.length} trips)`,
      icon: Droplets,
      accent: "indigo",
    },
    {
      key: "expenses",
      title: "Expenses",
      value: formatMoney(data.summary.expenseTotal),
      detail: "Recorded outflow",
      icon: Receipt,
      accent: "rose",
    },
    {
      key: "outstanding",
      title: "Invoice Due",
      value: formatMoney(data.summary.outstandingInvoices),
      detail: "Balance in selected period",
      icon: FileText,
      accent: "amber",
    },
    {
      key: "customers",
      title: "Active Customers",
      value: data.summary.activeCustomers,
      detail: "Current active records",
      icon: Users,
      accent: "emerald",
    },
    {
      key: "jars",
      title: "Jars Delivered",
      value: data.summary.deliveredJars.toLocaleString("en-IN"),
      detail: `${data.deliveries.length} delivery records`,
      icon: Droplets,
      accent: "indigo",
    },
    {
      key: "employees",
      title: "Employees",
      value: data.summary.employeeCount,
      detail: `${data.summary.employeeTrips} dispatch trips`,
      icon: Truck,
      accent: "slate",
    },
    {
      key: "employeePayments",
      title: "Staff Payouts",
      value: formatMoney(data.summary.employeePayments),
      detail: "Recorded transactions",
      icon: IndianRupee,
      accent: "rose",
    },
  ];
}

export function buildReports(data) {
  return {
    monthlySales: [
      { metric: "Delivery records", value: data.deliveries.length, kind:"count" },
      { metric: "Total jars delivered", value: data.summary.deliveredJars, kind:"count" },
      { metric: "Delivery value", value: data.summary.deliveryValue },
      { metric: "Payment collections", value: data.summary.collections },
    ],

    deliveries: data.deliveries.map((row) => ({
      date: row.delivery_date,
      customer: row.customers?.name || "Unknown Customer",
      jars: row.jar_quantity,
      rate: row.jar_rate,
      amount: row.amount,
    })),

    customers: data.customers.map((row) => ({
      name: row.name,
      phone: row.phone || "",
      status: row.status || "",
      opening_balance: Number(row.opening_balance || 0),
    })),

    payments: data.payments.map((row) => ({
      date: row.payment_date,
      customer: row.customers?.name || "Unknown Customer",
      method: row.payment_method || "",
      amount: row.amount,
    })),

    expenses: data.expenses.map((row) => ({
      date: row.expense_date,
      description: row.title,
      category: row.category,
      vendor: row.vendor || "",
      payment_method: row.payment_method || "",
      amount: row.amount,
    })),

    invoices: data.invoices.map((row) => ({
      date: row.invoice_date,
      invoice_number: row.invoice_number || "",
      customer: row.customers?.name || "Unknown Customer",
      total: row.total_amount,
      paid: row.paid_amount,
      balance: row.balance,
      status: row.status || "",
    })),

    businessSummary: [
      { metric: "Active customers", value: data.summary.activeCustomers, kind:"count" },
      { metric: "Jars delivered", value: data.summary.deliveredJars, kind:"count" },
      { metric: "Delivery value", value: data.summary.deliveryValue },
      { metric: "Collections", value: data.summary.collections },
      { metric: "Recorded expenses", value: data.summary.expenseTotal },
      { metric: "Invoice value", value: data.summary.invoiceValue },
      { metric: "Invoice outstanding", value: data.summary.outstandingInvoices },
      { metric: "Collections minus expenses", value: data.summary.operatingNet },
    ],

    employees: data.employeePerformance,

    employeePayments: data.salaryTransactions.map((row) => ({
      date: row.transaction_date,
      employee: row.employee_name,
      transaction_type: row.transaction_type,
      amount: row.amount,
      payment_method: row.payment_method || "",
      reference: row.reference || "",
      notes: row.notes || "",
    })),

    employeeAttendance: data.attendance.map((row) => ({
      date: row.attendance_date,
      employee: row.employee_name,
      status: row.status,
      notes: row.notes || "",
    })),

    employeeDispatches: (data.dispatches || []).map(row => ({
      date:row.dispatch_date, employee:row.employee_name, trip:row.trip_label || "", area:row.area || "", vehicle:row.vehicle_number || "",
      jars_taken:row.jars_taken, jars_delivered:row.jars_delivered, jars_returned:row.jars_returned,
      jars_damaged:row.jars_damaged, jars_missing:row.jars_missing, pending_jars:row.pending_jars,
    })),
    events: (data.events || []).map(row=>({
      event:row.event_name || "", customer:row.customers?.name || "Unknown customer", start:row.start_on, end:row.end_on,
      status:row.status || "", payment_status:row.payment_status || "", total:Number(row.event_invoice || 0),
      paid:Number(row.event_payment || 0), advance:Number(row.advance_amount || 0), balance:Number(row.due_amount || 0),
      jars_delivered:Number(row.delivered || 0), jars_returned:Number(row.received || 0),
    })),
    eventPayments: (data.eventPayments || []).map(row=>({
      date:row.payment_date, event:row.event_name, customer:row.customers?.name || "Unknown customer",
      method:row.payment_method || "", reference:row.reference_no || "", amount:row.amount,
    })),
  };
}

export function getColumns(reportId) {
  const columns = {
    monthlySales: [
      ["metric", "Particulars"],
      ["value", "Value"],
    ],
    deliveries: [
      ["date", "Date"],
      ["customer", "Customer"],
      ["jars", "Jars"],
      ["rate", "Rate"],
      ["amount", "Amount"],
    ],
    customers: [
      ["name", "Customer"],
      ["phone", "Phone"],
      ["status", "Status"],
      ["opening_balance", "Opening Balance"],
    ],
    payments: [
      ["date", "Date"],
      ["customer", "Customer"],
      ["method", "Method"],
      ["amount", "Amount"],
    ],
    expenses: [
      ["date", "Date"],
      ["description", "Description"],
      ["category", "Category"],
      ["vendor", "Vendor"],
      ["payment_method", "Payment Method"],
      ["amount", "Amount"],
    ],
    invoices: [
      ["date", "Date"],
      ["invoice_number", "Invoice No."],
      ["customer", "Customer"],
      ["total", "Total"],
      ["paid", "Paid"],
      ["balance", "Balance"],
      ["status", "Status"],
    ],
    businessSummary: [
      ["metric", "Particulars"],
      ["value", "Value"],
    ],
    employees: [
      ["employee_name", "Employee"],
      ["phone", "Phone"],
      ["role", "Role"],
      ["status", "Status"],
      ["monthly_salary", "Monthly Salary"],
      ["trips", "Trips"],
      ["jars_delivered", "Jars Delivered"],
      ["pending_jars", "Pending Jars"],
    ],
    employeePayments: [
      ["date", "Date"],
      ["employee", "Employee"],
      ["transaction_type", "Transaction Type"],
      ["amount", "Amount"],
      ["payment_method", "Method"],
      ["reference", "Reference"],
      ["notes", "Notes"],
    ],
    employeeAttendance: [
      ["date", "Date"],
      ["employee", "Employee"],
      ["status", "Status"],
      ["notes", "Notes"],
    ],
    employeeDispatches: [
      ["date","Date"],["employee","Employee"],["trip","Trip"],["area","Area"],["vehicle","Vehicle"],
      ["jars_taken","Taken"],["jars_delivered","Delivered"],["jars_returned","Returned"],["jars_damaged","Damaged"],["jars_missing","Missing"],["pending_jars","Pending"],
    ],
    events: [
      ["event","Event"],["customer","Customer"],["start","Start"],["end","End"],["status","Status"],["payment_status","Payment status"],
      ["total","Recorded invoice"],["paid","Recorded payment"],["advance","Advance"],["balance","Recorded due"],["jars_delivered","Delivered"],["jars_returned","Returned"],
    ],
    eventPayments: [
      ["date","Date"],["event","Linked event"],["customer","Customer"],["method","Method"],["reference","Reference"],["amount","Amount"],
    ],
  };

  return columns[reportId] || [];
}


function safeText(value) {
  return value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
}

function excelValue(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : safeText(value);
}

function exportFileName(entries, fileTag, sample, extension) {
  const name = entries.length === 1 ? entries[0].id : "bulk-reports";
  const safeTag = String(fileTag || "report").replace(/[^a-zA-Z0-9_-]/g,"-");
  return "jalvyapar-" + name + "-" + safeTag + (sample ? "-SAMPLE" : "") + "." + extension;
}

function validateEntries(entries) {
  if (!Array.isArray(entries) || !entries.length) throw new Error("Select at least one report.");
  for (const entry of entries) if (!entry?.id || !Array.isArray(entry.rows) || !Array.isArray(entry.columns) || !entry.columns.length) throw new Error("Invalid report selection.");
  return entries;
}

export async function createReportWorkbook({ entries, periodLabel, businessName = "", sample = false }) {
  validateEntries(entries);
  const XLSX = await import("xlsx");
  const workbook = XLSX.utils.book_new();
  const info = [["Data source", sample ? "SAMPLE - NOT BUSINESS RECORDS" : "LIVE BUSINESS RECORDS"],["Period",periodLabel],["Business",sample ? "Illustrative sample business" : businessName],["Report","Records"],...entries.map(entry=>[entry.label,entry.rows.length])];
  const infoSheet = XLSX.utils.aoa_to_sheet(info);
  infoSheet["!cols"] = [{wch:34},{wch:38}];
  XLSX.utils.book_append_sheet(workbook, infoSheet, "Report information");
  for(const entry of entries) {
    const worksheet = XLSX.utils.aoa_to_sheet([entry.columns.map(([,label])=>label),...entry.rows.map(row=>entry.columns.map(([key])=>excelValue(row[key])))]);
    worksheet["!cols"] = entry.columns.map(([key,label])=>({wch:Math.min(55,Math.max(12,entry.rows.reduce((max,row)=>Math.max(max,safeText(row[key]).length+2),label.length+3)))}));
    const name = (sample ? "Sample " : "") + entry.label;
    XLSX.utils.book_append_sheet(workbook,worksheet,name.replace(/[:\\/?*\[\]]/g," ").slice(0,31),true);
  }
  return { workbook, XLSX };
}

export async function exportReportsExcel(options) {
  const {workbook,XLSX}=await createReportWorkbook(options);
  XLSX.writeFile(workbook,exportFileName(options.entries, options.fileTag, options.sample,"xlsx"));
}

function escapeCsv(value) {
  let text=safeText(value);
  // Text is untrusted; prevent spreadsheet formula execution without changing numeric cells.
  if(typeof value !== "number" && /^[\s\uFEFF]*[=+\-@]/.test(text)) text="'"+text;
  return '"' + text.replace(/"/g,'""') + '"';
}

export function makeReportCsv({entries,periodLabel,sample=false}) {
  validateEntries(entries);
  const union = new Map();
  entries.forEach(entry=>entry.columns.forEach(([key,label])=>{if(!union.has(key))union.set(key,label);}));
  const keys=[...union.keys()];
  const header=["Report","Data source","Period",...union.values()].map(escapeCsv).join(",");
  const records=entries.flatMap(entry=>entry.rows.map(row=>[entry.label,sample?"SAMPLE - NOT BUSINESS RECORDS":"LIVE BUSINESS RECORDS",periodLabel,...keys.map(key=>entry.columns.some(([column])=>column===key)?row[key]:"")].map(escapeCsv).join(",")));
  return "\uFEFF"+[header,...records].join("\r\n");
}

export function exportReportsCsv(options) {
  const blob=new Blob([makeReportCsv(options)],{type:"text/csv;charset=utf-8"});
  const url=URL.createObjectURL(blob);
  const anchor=document.createElement("a");
  anchor.href=url;anchor.download=exportFileName(options.entries,options.fileTag,options.sample,"csv");
  document.body.appendChild(anchor);anchor.click();anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export async function createReportPdf({entries,periodLabel,businessName="",sample=false}) {
  validateEntries(entries);
  const [{jsPDF},{autoTable}]=await Promise.all([import("jspdf"),import("jspdf-autotable")]);
  const landscape=entries.length>1||entries[0].columns.length>5;
  const doc=new jsPDF({orientation:landscape?"landscape":"portrait",unit:"mm",format:"a4"});
  const pageWidth=doc.internal.pageSize.getWidth(),pageHeight=doc.internal.pageSize.getHeight();
  const margin=10;
  const printHeader=entry=>{
    doc.setFillColor(12,45,63);doc.rect(0,0,pageWidth,34,"F");
    doc.setFillColor(14,137,150);doc.rect(0,34,pageWidth,1,"F");
    doc.setFont("helvetica","bold");doc.setFontSize(13);doc.setTextColor(255,255,255);doc.text("JalVyapar by Amrit Jal",margin,10);
    doc.setFontSize(10);doc.text(entry.label.slice(0,90),margin,17);
    doc.setFont("helvetica","normal");doc.setFontSize(8);doc.setTextColor(195,233,239);
    doc.text((sample?"SAMPLE BUSINESS":safeText(businessName)||"Business report").slice(0,90),margin,23);
    doc.text(safeText(periodLabel).slice(0,95),margin,29);
    doc.setFont("helvetica","bold");doc.setTextColor(sample?255:180,sample?212:235,sample?128:240);
    doc.text(sample?"SAMPLE - NOT BUSINESS RECORDS":"LIVE BUSINESS RECORDS",pageWidth-margin,10,{align:"right"});
    doc.setFontSize(8);doc.text("Records: "+entry.rows.length,pageWidth-margin,23,{align:"right"});
  };
  const totalsFor=entry=>{
    if(entry.id==="monthlySales"||entry.id==="businessSummary"||!entry.rows.length||!entry.columns.some(([key])=>SUMMABLE_KEYS.has(key)))return [];
    return [entry.columns.map(([key],idx)=>idx===0?"TOTAL":SUMMABLE_KEYS.has(key)?(MONEY_KEYS.has(key)?formatPdfMoney(entry.rows.reduce((s,row)=>s+(Number(row[key])||0),0)):String(entry.rows.reduce((s,row)=>s+(Number(row[key])||0),0))):"")];
  };
  for (let idx=0;idx<entries.length;idx++) {
    const entry=entries[idx];
    if(idx)doc.addPage();
    const columnStyles={};
    entry.columns.forEach(([key],i)=>{if(MONEY_KEYS.has(key)||SUMMABLE_KEYS.has(key))columnStyles[i]={halign:"right"};});
    autoTable(doc,{
      startY:40,
      head:[entry.columns.map(([,label])=>label)],
      body:entry.rows.length?entry.rows.map(row=>entry.columns.map(([key])=>getPdfCellValue(row,key))):[entry.columns.map((_,i)=>i===0?"No records in selected period":"")],
      foot:totalsFor(entry),showFoot:"lastPage",theme:"grid",margin:{top:40,left:margin,right:margin,bottom:16},columnStyles,
      styles:{font:"helvetica",fontSize:8,cellPadding:2.5,overflow:"linebreak",textColor:[30,41,59],lineColor:[226,232,240],lineWidth:.15},
      headStyles:{fillColor:[13,106,122],textColor:[255,255,255],fontStyle:"bold"},
      alternateRowStyles:{fillColor:[244,248,250]},footStyles:{fillColor:[225,240,243],textColor:[14,59,71],fontStyle:"bold"},
      didDrawPage:()=>printHeader(entry),
    });
  }
  const count=doc.internal.getNumberOfPages();
  for(let i=1;i<=count;i++){
    doc.setPage(i);doc.setDrawColor(205,215,226);doc.line(margin,pageHeight-12,pageWidth-margin,pageHeight-12);
    doc.setFont("helvetica","normal");doc.setTextColor(100,116,139);doc.setFontSize(8);
    doc.text(sample?"SAMPLE ONLY - illustrative data":"JalVyapar | Generated business report",margin,pageHeight-7);
    doc.text("Page "+i+" of "+count,pageWidth-margin,pageHeight-7,{align:"right"});
  }
  return doc;
}

export async function exportReportsPdf(options) {
  const doc=await createReportPdf(options);
  doc.save(exportFileName(options.entries, options.fileTag, options.sample,"pdf"));
}

// Compatibility for earlier standalone report callers.
export async function exportReportExcel({rows,columns,reportId,reportLabel,month}) {
  return exportReportsExcel({entries:[{id:reportId,label:reportLabel||REPORT_ITEMS.find(item=>item.id===reportId)?.label||reportId,rows,columns}],periodLabel:getMonthLabel(month),fileTag:month});
}
export async function exportReportPdf({rows,columns,reportId,reportLabel,month}) {
  return exportReportsPdf({entries:[{id:reportId,label:reportLabel,rows,columns}],periodLabel:getMonthLabel(month),fileTag:month});
}
