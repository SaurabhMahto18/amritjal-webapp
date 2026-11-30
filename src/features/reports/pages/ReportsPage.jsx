
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  Download,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  Users,
  Droplets,
  Wallet,
  Receipt,
  TrendingUp,
  UserRound,
  Truck,
  IndianRupee,
  Clock,
  AlertCircle,
  X,
  ChevronDown,
} from "lucide-react";

import { getMonthlyReportData } from "../services/reportService";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const currentMonth = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

const monthLabel = (month) => {
  if (!month) return "";
  const [year, number] = month.split("-").map(Number);

  return new Date(year, number - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
};

const REPORTS = [
  {
    category: "Sales & Operations",
    items: [
      { id: "monthlySales", label: "Monthly Sales Report", icon: TrendingUp },
      { id: "deliveries", label: "Delivery Report", icon: Droplets },
      { id: "customers", label: "Customer Report", icon: Users },
    ],
  },
  {
    category: "Finance",
    items: [
      { id: "payments", label: "Payment Report", icon: Wallet },
      { id: "expenses", label: "Expense Report", icon: Receipt },
      { id: "invoices", label: "Invoice & Outstanding Report", icon: FileText },
      { id: "businessSummary", label: "Monthly Business Summary", icon: BarChart3 },
    ],
  },
  {
    category: "Employees",
    items: [
      { id: "employees", label: "Employee Report", icon: UserRound },
      { id: "employeePayments", label: "Employee Payment Report", icon: IndianRupee },
      { id: "employeeAttendance", label: "Employee Attendance Report", icon: Clock },
    ],
  },
  {
    category: "Events",
    items: [
      { id: "events", label: "Event Report", icon: CalendarDays, disabled: true },
      { id: "eventPayments", label: "Event Payment Report", icon: Wallet, disabled: true },
    ],
  },
];

const SUMMARY_ITEMS = [
  {
    key: "customers",
    title: "Active customers",
    detail: "Current active customer records",
    icon: Users,
  },
  {
    key: "jars",
    title: "Jars delivered",
    detail: "Delivery records",
    icon: Droplets,
  },
  {
    key: "delivery",
    title: "Delivery value",
    detail: "Recorded delivery value",
    icon: FileText,
  },
  {
    key: "collections",
    title: "Collections",
    detail: "Payments received this month",
    icon: Wallet,
  },
  {
    key: "expenses",
    title: "Expenses",
    detail: "Recorded expenses",
    icon: Receipt,
  },
  {
    key: "outstanding",
    title: "Invoice outstanding",
    detail: "Balance on invoices dated this month",
    icon: Wallet,
  },
  {
    key: "employees",
    title: "Employees",
    detail: "Dispatch trips",
    icon: Truck,
  },
  {
    key: "employeePayments",
    title: "Employee transactions",
    detail: "Recorded financial transactions",
    icon: IndianRupee,
  },
];

function Metric({ title, value, detail, icon: Icon }) {
  return (
    <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-medium leading-4 text-slate-500 sm:text-xs">
          {title}
        </p>

        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 sm:h-9 sm:w-9">
          <Icon size={16} />
        </span>
      </div>

      <p className="mt-2 truncate text-lg font-bold tracking-tight text-slate-900 sm:mt-3 sm:text-xl">
        {value}
      </p>

      <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-slate-400 sm:text-[11px]">
        {detail}
      </p>
    </article>
  );
}

function getSummaryMetrics(data) {
  return [
    {
      ...SUMMARY_ITEMS[0],
      value: data.summary.activeCustomers,
    },
    {
      ...SUMMARY_ITEMS[1],
      value: data.summary.deliveredJars.toLocaleString("en-IN"),
      detail: `${data.deliveries.length} delivery records`,
    },
    {
      ...SUMMARY_ITEMS[2],
      value: money(data.summary.deliveryValue),
    },
    {
      ...SUMMARY_ITEMS[3],
      value: money(data.summary.collections),
    },
    {
      ...SUMMARY_ITEMS[4],
      value: money(data.summary.expenseTotal),
    },
    {
      ...SUMMARY_ITEMS[5],
      value: money(data.summary.outstandingInvoices),
    },
    {
      ...SUMMARY_ITEMS[6],
      value: data.summary.employeeCount,
      detail: `${data.summary.employeeTrips} dispatch trips`,
    },
    {
      ...SUMMARY_ITEMS[7],
      value: money(data.summary.employeePayments),
    },
  ];
}

function buildReports(data) {
  const customerSales = new Map();

  data.deliveries.forEach((row) => {
    const id = row.customer_id || "unknown";

    const current = customerSales.get(id) || {
      customer: row.customers?.name || "Unknown Customer",
      deliveries: 0,
      jars: 0,
      amount: 0,
    };

    current.deliveries += 1;
    current.jars += row.jar_quantity;
    current.amount += row.amount;

    customerSales.set(id, current);
  });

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

function getColumns(reportId) {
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

const MONEY_KEYS = [
  "amount",
  "rate",
  "total",
  "paid",
  "balance",
  "monthly_salary",
  "opening_balance",
  "value",
];

function getCellValue(row, key) {
  const value = row[key];

  if (value == null || value === "") return "—";

  if (typeof value === "number" && MONEY_KEYS.includes(key)) {
    return money(value);
  }

  return String(value);
}

function ReportTable({ rows, columns }) {
  if (!rows.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <FileText className="mx-auto text-slate-300" size={34} />

        <p className="mt-3 font-semibold text-slate-700">
          No records found
        </p>

        <p className="mt-1 text-sm text-slate-500">
          There are no records for this report in the selected month.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Mobile cards */}
      <div className="space-y-2.5 md:hidden">
        {rows.map((row, index) => {
          const primaryColumn = columns[0];
          const secondaryColumns = columns.slice(1);

          return (
            <article
              key={row.id || index}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-3 py-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    {primaryColumn?.[1] || "Record"}
                  </p>

                  <p className="mt-1 break-words text-sm font-bold text-slate-900">
                    {getCellValue(row, primaryColumn?.[0])}
                  </p>
                </div>

                <span className="shrink-0 rounded-lg bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-500">
                  #{index + 1}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-3 gap-y-3 p-3">
                {secondaryColumns.map(([key, label]) => (
                  <div key={key} className="min-w-0">
                    <p className="text-[10px] text-slate-400">{label}</p>

                    <p className="mt-1 break-words text-xs font-semibold text-slate-700">
                      {getCellValue(row, key)}
                    </p>
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                {columns.map(([key, label]) => (
                  <th
                    key={key}
                    className="whitespace-nowrap px-5 py-3 font-semibold"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {rows.map((row, index) => (
                <tr key={row.id || index} className="text-slate-700">
                  {columns.map(([key]) => (
                    <td key={key} className="whitespace-nowrap px-5 py-3">
                      {getCellValue(row, key)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          {rows.length} records
        </div>
      </div>
    </>
  );
}

export default function ReportsPage() {
  const [month, setMonth] = useState(currentMonth);
  const [selectedReport, setSelectedReport] = useState("monthlySales");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showExportActions, setShowExportActions] = useState(false);

  useEffect(() => {
    const previousTitle = document.title;
    const description =
      "Monthly business, sales, delivery, payment, expense and employee reports for Amrit Jal.";

    let meta = document.querySelector('meta[name="description"]');
    let robots = document.querySelector('meta[name="robots"]');

    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "description";
      document.head.appendChild(meta);
    }

    if (!robots) {
      robots = document.createElement("meta");
      robots.name = "robots";
      document.head.appendChild(robots);
    }

    const previousDescription = meta.content;
    const previousRobots = robots.content;

    document.title = "Monthly Reports | Amrit Jal";
    meta.content = description;
    robots.content = "noindex,nofollow";

    return () => {
      document.title = previousTitle;
      meta.content = previousDescription;
      robots.content = previousRobots;
    };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getMonthlyReportData(month);
      setData(result);
    } catch (err) {
      setError(err?.message || "Could not load monthly reports.");
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    load();
  }, [load]);

  const reports = useMemo(() => (data ? buildReports(data) : {}), [data]);

  const summaryMetrics = useMemo(
    () => (data ? getSummaryMetrics(data) : []),
    [data]
  );

  const selectedRows = reports[selectedReport] || [];
  const columns = getColumns(selectedReport);

  const selectedGroup =
    REPORTS.find((group) =>
      group.items.some((item) => item.id === selectedReport)
    ) || REPORTS[0];

  const selectedLabel =
    selectedGroup.items.find((item) => item.id === selectedReport)?.label ||
    "Report";

  const exportExcel = () => {
    if (!selectedRows.length) {
      setError("No records available to export.");
      return;
    }

    const worksheet = XLSX.utils.json_to_sheet(selectedRows);

    worksheet["!cols"] = columns.map(([key, label]) => ({
      wch: Math.max(
        label.length + 4,
        ...selectedRows.map((row) => String(row[key] ?? "").length + 2),
        12
      ),
    }));

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Monthly Report"
    );

    XLSX.writeFile(
      workbook,
      `amrit-jal-${selectedReport}-${month}.xlsx`
    );
  };

  const exportPdf = () => {
    if (!selectedRows.length) {
      setError("No records available to export.");
      return;
    }

    const doc = new jsPDF({
      orientation: columns.length > 5 ? "landscape" : "portrait",
      unit: "mm",
      format: "a4",
    });

    doc.setFontSize(18);
    doc.text("AMRIT JAL", 14, 16);

    doc.setFontSize(11);
    doc.text(selectedLabel, 14, 24);

    doc.setFontSize(9);
    doc.text(`Reporting Month: ${monthLabel(month)}`, 14, 30);

    autoTable(doc, {
      startY: 36,
      head: [columns.map(([, label]) => label)],
      body: selectedRows.map((row) =>
        columns.map(([key]) => {
          const value = row[key];
          return value == null ? "—" : String(value);
        })
      ),
      theme: "grid",
      styles: {
        fontSize: 8,
        cellPadding: 2.5,
        overflow: "linebreak",
      },
      headStyles: {
        fillColor: [8, 145, 178],
        textColor: 255,
      },
      margin: { left: 14, right: 14 },
    });

    doc.save(`amrit-jal-${selectedReport}-${month}.pdf`);
  };

  return (
    <main className="min-h-screen bg-slate-50 pb-24 md:min-h-[calc(100vh-4rem)] md:pb-8">
      <div className="mx-auto max-w-7xl p-3 sm:p-6 lg:p-8">

        {/* Header */}
        <header className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-cyan-800">
              <BarChart3 size={17} />
              <span className="text-xs font-semibold">Business insights</span>
            </div>

            <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Monthly Reports
            </h1>

            <p className="mt-1 hidden text-sm text-slate-500 sm:block">
              Business performance, sales, finance and employee reporting.
            </p>
          </div>

          <button
            type="button"
            onClick={load}
            disabled={loading}
            aria-label="Refresh reports"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 sm:w-auto sm:px-4"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />

            <span className="ml-2 hidden text-sm font-semibold sm:inline">
              {loading ? "Refreshing..." : "Refresh"}
            </span>
          </button>
        </header>

        {/* Month selector */}
        <section className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:mt-6 sm:gap-3 sm:p-4">
          <label className="min-w-0 flex-1">
            <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">
              Reporting month
            </span>

            <input
              type="month"
              value={month}
              max={currentMonth()}
              onChange={(event) => setMonth(event.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 outline-none focus:border-cyan-600 sm:h-10 sm:px-3 sm:text-sm"
            />
          </label>

          <button
            type="button"
            onClick={() => setMonth(currentMonth())}
            className="mt-4 h-9 shrink-0 rounded-lg border border-slate-200 px-3 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 sm:h-10 sm:px-4 sm:text-sm"
          >
            This month
          </button>
        </section>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="mt-3 flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 sm:p-4 sm:text-sm"
          >
            <div className="flex items-start gap-2">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>

            <button
              type="button"
              onClick={load}
              className="shrink-0 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading */}
        {loading && !data ? (
          <div className="mt-5 rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            <RefreshCw size={22} className="mx-auto animate-spin text-cyan-700" />
            <p className="mt-3">Loading monthly reports...</p>
          </div>
        ) : data ? (
          <>
            {/* MOBILE SUMMARY DROPDOWN */}
            <details className="group mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm sm:mt-5 md:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-3.5 [&::-webkit-details-marker]:hidden">
                <div>
                  <p className="text-sm font-bold text-slate-800">
                    Business Overview
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-400">
                    View all 8 monthly performance metrics
                  </p>
                </div>

                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-cyan-50 text-cyan-700 transition-transform group-open:rotate-180">
                  <ChevronDown size={17} />
                </span>
              </summary>

              <div className="grid grid-cols-2 gap-2 border-t border-slate-100 bg-slate-50/70 p-2">
                {summaryMetrics.map((item) => (
                  <Metric
                    key={item.key}
                    title={item.title}
                    value={item.value}
                    detail={item.detail}
                    icon={item.icon}
                  />
                ))}
              </div>
            </details>

            {/* DESKTOP SUMMARY GRID */}
            <section className="mt-5 hidden gap-4 md:grid md:grid-cols-2 xl:grid-cols-4">
              {summaryMetrics.map((item) => (
                <Metric
                  key={item.key}
                  title={item.title}
                  value={item.value}
                  detail={item.detail}
                  icon={item.icon}
                />
              ))}
            </section>

            <p className="mt-3 px-1 text-[10px] leading-4 text-slate-500 sm:text-xs">
              Collections minus expenses is a cash movement indicator, not
              statutory profit. Employee transactions are reported as recorded
              in the financial transaction table; this figure is not a
              verified payroll calculation.
            </p>

            {/* Report navigation and content */}
            <div className="mt-5 grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-5">

              {/* Desktop sidebar */}
              <aside className="hidden h-fit rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm lg:block sm:p-4">
                <h2 className="mb-4 text-sm font-bold text-slate-900">
                  Report categories
                </h2>

                <div className="space-y-5">
                  {REPORTS.map((group) => (
                    <div key={group.category}>
                      <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                        {group.category}
                      </p>

                      <div className="space-y-1">
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          const active = selectedReport === item.id;

                          return (
                            <button
                              key={item.id}
                              type="button"
                              disabled={item.disabled}
                              onClick={() => {
                                setSelectedReport(item.id);
                                setError("");
                              }}
                              className={`flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                                active
                                  ? "bg-cyan-50 text-cyan-800"
                                  : "text-slate-600 hover:bg-slate-50"
                              } disabled:cursor-not-allowed disabled:opacity-40`}
                            >
                              <Icon size={16} />
                              <span className="flex-1">{item.label}</span>

                              {item.disabled && (
                                <span className="text-[10px]">Pending</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </aside>

              {/* Mobile top subsection tabs */}
              <section className="space-y-2 lg:hidden">
                <p className="px-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Choose a report
                </p>

                <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {REPORTS.map((group) => (
                    <div key={group.category} className="shrink-0">
                      <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        {group.category}
                      </p>

                      <div className="flex gap-1.5">
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          const active = selectedReport === item.id;

                          return (
                            <button
                              key={item.id}
                              type="button"
                              disabled={item.disabled}
                              onClick={() => {
                                setSelectedReport(item.id);
                                setError("");
                              }}
                              className={`inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-2 text-[10px] font-semibold transition ${
                                active
                                  ? "border-cyan-700 bg-cyan-700 text-white shadow-sm"
                                  : "border-slate-200 bg-white text-slate-600"
                              } disabled:opacity-35`}
                            >
                              <Icon size={13} />
                              {item.label
                                .replace(" Report", "")
                                .replace("Monthly ", "")}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Report content */}
              <section className="min-w-0">
                <div className="mb-3 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-4">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                      {selectedLabel}
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      {monthLabel(month)} · {selectedRows.length} records
                    </p>
                  </div>

                  {/* Desktop export */}
                  <div className="hidden flex-wrap gap-2 sm:flex">
                    <button
                      type="button"
                      onClick={exportExcel}
                      disabled={!selectedRows.length}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 sm:text-sm"
                    >
                      <FileSpreadsheet size={16} />
                      Excel
                    </button>

                    <button
                      type="button"
                      onClick={exportPdf}
                      disabled={!selectedRows.length}
                      className="inline-flex items-center gap-2 rounded-xl bg-cyan-700 px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-cyan-800 disabled:opacity-40 sm:text-sm"
                    >
                      <Download size={16} />
                      PDF
                    </button>
                  </div>
                </div>

                <ReportTable rows={selectedRows} columns={columns} />
              </section>
            </div>

            {/* Event notice */}
            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-5 text-amber-900 sm:p-4 sm:text-sm">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />

              <p>
                Event Report and Event Payment Report are not enabled yet.
                Their database schema and payment linkage need verification
                before they can be included in exports.
              </p>
            </div>
          </>
        ) : null}

        {/* Mobile floating export menu */}
        <div className="sm:hidden">
          {showExportActions && (
            <>
              <button
                type="button"
                aria-label="Close export menu"
                onClick={() => setShowExportActions(false)}
                className="fixed inset-0 z-30 bg-slate-900/10"
              />

              <div className="fixed bottom-20 right-4 z-40 w-52 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    exportExcel();
                    setShowExportActions(false);
                  }}
                  disabled={!selectedRows.length}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <FileSpreadsheet size={17} />
                  </span>
                  Export Excel
                </button>

                <button
                  type="button"
                  onClick={() => {
                    exportPdf();
                    setShowExportActions(false);
                  }}
                  disabled={!selectedRows.length}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-xs font-semibold text-slate-700 transition hover:bg-cyan-50 disabled:opacity-40"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
                    <Download size={17} />
                  </span>
                  Export PDF
                </button>
              </div>
            </>
          )}

          <button
            type="button"
            onClick={() => setShowExportActions((open) => !open)}
            aria-expanded={showExportActions}
            aria-label={showExportActions ? "Close export menu" : "Open export menu"}
            className="fixed bottom-5 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-cyan-700 text-white shadow-lg shadow-cyan-900/20 transition hover:bg-cyan-800 focus:outline-none focus:ring-4 focus:ring-cyan-100"
          >
            {showExportActions ? <X size={21} /> : <Download size={20} />}
          </button>
        </div>
      </div>

      {/* Fixed mobile category navigation */}
      <nav
        aria-label="Report categories"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-2 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur md:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
          {REPORTS.map((group, index) => {
            const Icon = [TrendingUp, Wallet, UserRound, CalendarDays][index];

            const selected = group.items.some(
              (item) => item.id === selectedReport
            );

            return (
              <button
                key={group.category}
                type="button"
                onClick={() => {
                  const firstAvailable = group.items.find(
                    (item) => !item.disabled
                  );

                  if (firstAvailable) {
                    setSelectedReport(firstAvailable.id);
                    setError("");
                  }
                }}
                aria-current={selected ? "page" : undefined}
                className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-center transition active:scale-95 ${
                  selected
                    ? "bg-cyan-50 text-cyan-800"
                    : "text-slate-400 hover:bg-slate-50 hover:text-slate-700"
                }`}
              >
                <Icon size={19} />
                <span className="text-[9px] font-bold leading-3">
                  {group.category === "Sales & Operations"
                    ? "Sales"
                    : group.category}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </main>
  );
}
