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
    ],
  },
  {
    category: "Events",
    icon: CalendarDays,
    items: [
      { id: "events", label: "Events", icon: CalendarDays, disabled: true },
      { id: "eventPayments", label: "Event Payments", icon: Wallet, disabled: true },
    ],
  },
];

export const MONEY_KEYS = new Set([
  "amount",
  "rate",
  "total",
  "paid",
  "balance",
  "monthly_salary",
  "opening_balance",
  "value",
]);

const SUMMABLE_KEYS = new Set([
  "amount",
  "total",
  "paid",
  "balance",
  "jars",
  "jars_delivered",
  "pending_jars",
  "trips",
  "monthly_salary",
  "opening_balance",
]);

export function getCellValue(row, key) {
  const value = row?.[key];
  if (value == null || value === "") return "—";
  if (typeof value === "number" && MONEY_KEYS.has(key)) {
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
    if (MONEY_KEYS.has(key)) return formatPdfMoney(value);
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
      detail: "Balance this month",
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
      { metric: "Delivery records", value: data.deliveries.length },
      { metric: "Total jars delivered", value: data.summary.deliveredJars },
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
      { metric: "Active customers", value: data.summary.activeCustomers },
      { metric: "Jars delivered", value: data.summary.deliveredJars },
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

    events: [],
    eventPayments: [],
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
  };

  return columns[reportId] || [];
}

export async function exportReportExcel({ rows, columns, reportId, month }) {
  const XLSX = await import("xlsx");
  const worksheet = XLSX.utils.json_to_sheet(rows);

  worksheet["!cols"] = columns.map(([key, label]) => ({
    wch: Math.max(
      label.length + 4,
      ...rows.map((row) => String(row[key] ?? "").length + 2),
      12
    ),
  }));

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Monthly Report");
  XLSX.writeFile(workbook, `amrit-jal-${reportId}-${month}.xlsx`);
}

function drawAmritJalLogo(doc, x, y) {
  // Indigo rounded emblem box
  doc.setFillColor(79, 70, 229);
  doc.roundedRect(x, y, 13, 13, 3, 3, "F");

  // White water-drop silhouette inside emblem
  doc.setFillColor(255, 255, 255);
  const cx = x + 6.5;
  const topY = y + 2.4;
  const bottomY = y + 8.3;
  const r = 2.6;

  doc.circle(cx, bottomY, r, "F");
  doc.triangle(cx, topY, cx - r + 0.15, bottomY - 0.3, cx + r - 0.15, bottomY - 0.3, "F");

  // Subtle indigo highlight arc inside drop
  doc.setDrawColor(199, 210, 254);
  doc.setLineWidth(0.45);
  doc.line(cx - 0.9, bottomY - 0.2, cx - 0.5, bottomY + 1.1);
}

export async function exportReportPdf({ rows, columns, reportId, reportLabel, month }) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const isLandscape = columns.length > 5;
  const doc = new jsPDF({
    orientation: isLandscape ? "landscape" : "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;

  // 1. Dark Slate (#161822) Header Banner
  doc.setFillColor(22, 24, 34);
  doc.rect(0, 0, pageWidth, 30, "F");

  // Indigo-600 Bottom Accent Strip
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 30, pageWidth, 1.5, "F");

  // Brand Logo Mark
  drawAmritJalLogo(doc, marginX, 8.5);

  // Brand Name & Subtitle
  const textStartX = marginX + 17;
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14.5);
  doc.text("AMRIT JAL", textStartX, 14);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184); // Slate-400
  doc.text("Pure Water Supply & Business Ledger", textStartX, 19);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(199, 210, 254); // Indigo-200
  doc.text(reportLabel.toUpperCase(), textStartX, 25);

  // Right-Side Period & Metadata
  const generatedOn = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(251, 191, 36); // Amber-400
  doc.text(getMonthLabel(month), pageWidth - marginX, 14, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(203, 213, 225); // Slate-300
  doc.text(
    `Total Records: ${rows.length}`,
    pageWidth - marginX,
    19.5,
    { align: "right" }
  );
  doc.text(
    `Generated: ${generatedOn}`,
    pageWidth - marginX,
    24.5,
    { align: "right" }
  );

  // 2. Column Alignment (Right-align money & numeric columns)
  const columnStyles = {};
  columns.forEach(([key], idx) => {
    if (MONEY_KEYS.has(key) || SUMMABLE_KEYS.has(key)) {
      columnStyles[idx] = { halign: "right" };
    }
  });

  // 3. Auto Totals Footer Row
  const isKeyValueReport =
    reportId === "monthlySales" || reportId === "businessSummary";
  const hasSummableColumn =
    !isKeyValueReport && columns.some(([key]) => SUMMABLE_KEYS.has(key));

  const footRows = [];
  if (hasSummableColumn) {
    const totalsRow = columns.map(([key], idx) => {
      if (idx === 0) return "TOTAL";
      if (!SUMMABLE_KEYS.has(key)) return "";

      const sum = rows.reduce((acc, r) => acc + (Number(r?.[key]) || 0), 0);
      return MONEY_KEYS.has(key)
        ? formatPdfMoney(sum)
        : sum.toLocaleString("en-IN");
    });
    footRows.push(totalsRow);
  }

  // 4. Data Table
  autoTable(doc, {
    startY: 37,
    head: [columns.map(([, label]) => label)],
    body: rows.map((row) =>
      columns.map(([key]) => getPdfCellValue(row, key))
    ),
    foot: footRows,
    showFoot: "lastPage",
    theme: "grid",
    margin: { left: marginX, right: marginX, bottom: 16 },
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      cellPadding: { top: 3, right: 3.5, bottom: 3, left: 3.5 },
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: [79, 70, 229], // Indigo-600
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8.5,
    },
    alternateRowStyles: {
      fillColor: [250, 248, 245], // Warm Ivory (#faf8f5)
    },
    footStyles: {
      fillColor: [238, 242, 255], // Indigo-50
      textColor: [30, 27, 75],
      fontStyle: "bold",
      fontSize: 8.5,
    },
    columnStyles,
    didDrawPage: () => {
      const pageCount = doc.internal.getNumberOfPages();
      const currentPage = doc.internal.getCurrentPageInfo().pageNumber;

      doc.setDrawColor(226, 232, 240);
      doc.line(marginX, pageHeight - 11, pageWidth - marginX, pageHeight - 11);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        "Amrit Jal • Authorized Business Statement",
        marginX,
        pageHeight - 6.5
      );
      doc.text(
        `Page ${currentPage} of ${pageCount}`,
        pageWidth - marginX,
        pageHeight - 6.5,
        { align: "right" }
      );
    },
  });

  doc.save(`amrit-jal-${reportId}-${month}.pdf`);
}
