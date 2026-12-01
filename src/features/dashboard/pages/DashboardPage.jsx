
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  LayoutDashboard,
  UserRound as NavUserRound,
  Box,
  ClipboardList,
  Route,
  BookOpen,
  FileSpreadsheet,
  FileText,
  BarChart3,
  UserRoundCog,
  MessageSquare,
  MessageCircle,
  Megaphone,
  ArrowDownLeft,
  ArrowRight,
  CalendarDays,
  ChartNoAxesCombined,
  Clock,
  CreditCard,
  Droplets,
  HandCoins,
  Package,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
  Receipt,
  CalendarClock,
  Smartphone,
  Globe,
  Truck,
  UserPlus,
  Plus,
  Boxes,
  CalendarPlus,
  Menu,
  UserRound,
  Home,
  Store,
  QrCode,
  Settings,
  ChevronDown,
} from "lucide-react";

import BusinessTrendChart from "../components/BusinessTrendChart";
import dashboardService from "../services/dashboardService";

/* =========================================
   HELPERS
========================================= */

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const formatNumber = (value) =>
  new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const formatTime = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const safePercent = (value, total) => {
  if (!total || total <= 0) return 0;

  return Math.min(100, Math.max(0, (value / total) * 100));
};


const DATE_FILTER_OPTIONS = [
  ["today", "Today"],
  ["yesterday", "Yesterday"],
  ["thisWeek", "This week"],
  ["thisMonth", "This month"],
  ["thisYear", "This year"],
  ["last7", "Last 7 days"],
  ["last15", "Last 15 days"],
  ["last30", "Last 30 days"],
  ["currentFY", "Current financial year"],
  ["previousFY", "Prev financial year"],
];

const getLocalDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getDateRange = (filter, todayValue) => {
  const today = todayValue
    ? new Date(`${String(todayValue).slice(0, 10)}T12:00:00`)
    : new Date();
  const end = new Date(today);
  const start = new Date(today);
  const day = today.getDay();

  if (filter === "yesterday") {
    start.setDate(start.getDate() - 1);
    end.setDate(end.getDate() - 1);
  } else if (filter === "thisWeek") {
    start.setDate(start.getDate() - ((day + 6) % 7));
  } else if (filter === "thisMonth") {
    start.setDate(1);
  } else if (filter === "thisYear") {
    start.setMonth(0, 1);
  } else if (filter === "last7" || filter === "last15" || filter === "last30") {
    const count = Number(filter.slice(4));
    start.setDate(start.getDate() - count + 1);
  } else if (filter === "currentFY" || filter === "previousFY") {
    const year = today.getFullYear();
    const fyStartYear = today.getMonth() >= 3 ? year : year - 1;
    const startYear = filter === "currentFY" ? fyStartYear : fyStartYear - 1;
    start.setFullYear(startYear, 3, 1);
    if (filter === "previousFY") end.setFullYear(startYear + 1, 2, 31);
  }

  return { start: getLocalDateKey(start), end: getLocalDateKey(end) };
};

const isWithinDateFilter = (value, filter, today) => {
  if (!value) return false;
  const date = String(value).slice(0, 10);
  const range = getDateRange(filter, today);
  return date >= range.start && date <= range.end;
};

const getRecordKind = (record) => {
  if (!record) return "regular";
  const keys = Object.keys(record);
  const eventKey = keys.find((key) =>
    /(^event_id$|eventid|event_booking|booking_event)/i.test(key)
  );
  if (eventKey && record[eventKey]) return "event";

  const explicitType = [
    record.record_type,
    record.delivery_type,
    record.invoice_type,
    record.source_type,
    record.type,
    record.source,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (/(event|booking)/.test(explicitType)) return "event";
  if (/(regular|subscription|routine|normal)/.test(explicitType)) return "regular";
  return "regular";
};

function MobileUsageRing({
  value = 0,
  limit = null,
  planName = "Current plan",
  label = "Customers",
  size = 108,
  color = "blue",
  unlimited = false,
  recordMode = false,
}) {
  const used = Math.max(0, Number(value) || 0);
  const hasLimit = Number.isFinite(Number(limit)) && Number(limit) > 0;
  const percent = recordMode
    ? (used > 0 ? 100 : 0)
    : unlimited
      ? 100
      : hasLimit
        ? Math.min(100, (used / Number(limit)) * 100)
        : 0;

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - percent / 100);
  const gradientId = `mobile-ring-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  const strokeStart = color === "green" ? "#86EFAC" : "#8CCFEA";
  const strokeEnd = color === "green" ? "#059669" : "#26364F";
  const track = color === "green" ? "#D1FAE5" : "#D8E1EB";

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={
        recordMode
          ? `${used} ${label.toLowerCase()} records`
          : unlimited
            ? `${planName}, ${used} customers, unlimited limit`
            : hasLimit
              ? `${planName}, ${used} of ${limit} customers`
              : `${used} customers, subscription limit unavailable`
      }
    >
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={strokeStart} />
            <stop offset="100%" stopColor={strokeEnd} />
          </linearGradient>
        </defs>
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={track}
          strokeWidth="9"
        />
        {percent > 0 && (
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-700 ease-out"
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {recordMode ? (
          <>
            <strong className="text-[17px] font-bold leading-none text-slate-900">
              {formatNumber(used)}
            </strong>
            <span className="mt-1 text-[9px] font-medium text-slate-500">Records</span>
          </>
        ) : (
          <>
            <span className="max-w-[75px] truncate text-[10px] font-semibold text-slate-700">
              {unlimited ? "Unlimited" : planName}
            </span>
            <strong className="mt-1 text-[12px] font-bold leading-none text-slate-900">
              {unlimited
                ? `${formatNumber(used)}`
                : hasLimit
                  ? `${formatNumber(used)}/${formatNumber(limit)}`
                  : `${formatNumber(used)}`}
            </strong>
            <span className="mt-1 text-[8px] text-slate-500">
              {unlimited ? "Customers" : hasLimit ? "Used" : "No limit"}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

function MobileFilterSelect({ value, onChange, options, label }) {
  return (
    <label className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        className="max-w-[132px] bg-transparent outline-none"
      >
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>{optionLabel}</option>
        ))}
      </select>
      <ChevronDown size={12} aria-hidden="true" />
    </label>
  );
}

/* =========================================
   REUSABLE COMPONENTS
========================================= */

function Section({
  title,
  subtitle,
  action,
  children,
  className = "",
}) {
  return (
    <section
      className={`min-w-0 rounded-lg border border-slate-200 bg-white p-3 shadow-sm sm:p-4 ${className}`}
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2 sm:mb-4 sm:gap-3">
        <div>
          <h2 className="text-[13px] font-semibold text-slate-900 sm:text-sm">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 text-[11px] leading-4 text-slate-500 sm:text-xs">{subtitle}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function SummaryCard({
  title,
  value,
  subtitle,
  icon,
  color = "bg-teal-50 text-teal-700",
  onClick,
}) {
  const content = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-slate-500 sm:text-xs">{title}</p>
        <p className="mt-1.5 break-words text-base font-bold tracking-tight text-slate-950 sm:mt-2 sm:text-xl">
          {value}
        </p>
        <p className="mt-1 hidden text-[11px] text-slate-400 sm:block">{subtitle}</p>
      </div>
      <div className={`shrink-0 rounded-md p-2 sm:p-2.5 ${color}`}>
        {icon}
      </div>
    </div>
  );

  if (!onClick) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full rounded-lg border border-slate-200 bg-white p-3 text-left shadow-sm transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-100 sm:p-4"
    >
      {content}
    </button>
  );
}

function TabButton({ active, icon, children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition sm:px-4 sm:py-2.5 ${active
        ? "bg-teal-800 text-white shadow-sm"
        : "text-slate-600 hover:bg-slate-100"
        }`}
    >
      {icon}
      {children}
    </button>
  );
}

function InfoPlaceholder({ icon, title, description }) {
  return (
    <div className="flex min-h-32 flex-col items-center justify-center px-4 py-6 text-center">
      <div className="mb-3 rounded-2xl bg-slate-100 p-3 text-slate-500">
        {icon}
      </div>
      <p className="font-semibold text-slate-800">{title}</p>
      <p className="mt-2 max-w-sm text-xs leading-5 text-slate-500">
        {description}
      </p>
    </div>
  );
}

function DataTable({ columns, rows, loading, emptyMessage, mobileColumns, compactMobile = false }) {
  const mobileDisplayColumns = mobileColumns || columns;
  const getCellValue = (row, column) =>
    column.render ? column.render(row) : row[column.key] ?? "—";

  return (
    <div className="space-y-2">
      {/* Mobile: concise records without horizontal scrolling */}
      <div className={`sm:hidden ${compactMobile ? "space-y-1.5" : "space-y-3"}`}>
        {loading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="animate-pulse rounded-lg border border-slate-200 p-3"
            >
              <div className="h-4 w-32 rounded bg-slate-200" />
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="h-3 rounded bg-slate-100" />
                <div className="h-3 rounded bg-slate-100" />
              </div>
            </div>
          ))
        ) : rows.length > 0 ? (
          rows.map((row, index) => (
            <article
              key={row.id || index}
              className={`rounded-xl border border-slate-200 bg-white ${compactMobile ? "p-2.5" : "p-3 sm:p-4"}`}
            >
              {mobileDisplayColumns.map((column, columnIndex) => (
                <div
                  key={column.key}
                  className={`flex items-start justify-between gap-2 ${compactMobile ? "py-1" : "py-1.5"} ${columnIndex === 0
                    ? "border-b border-slate-100 pb-2"
                    : ""
                    }`}
                >
                  <span className="min-w-0 text-[11px] font-medium text-slate-500 sm:text-xs">
                    {column.label}
                  </span>
                  <span
                    className={`min-w-0 max-w-[62%] break-words text-right text-xs text-slate-800 sm:text-sm ${columnIndex === 0 ? "font-semibold" : "font-medium"
                      }`}
                  >
                    {getCellValue(row, column)}
                  </span>
                </div>
              ))}
            </article>
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-500">
            {emptyMessage}
          </div>
        )}
      </div>

      {/* Tablet and desktop: full data table */}
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 sm:block">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="bg-slate-50">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`whitespace-nowrap px-3 py-2.5 text-xs font-medium text-slate-600 ${column.align === "right" ? "text-right" : ""
                    }`}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              Array.from({ length: 3 }).map((_, index) => (
                <tr key={index}>
                  {columns.map((column) => (
                    <td key={column.key} className="px-4 py-4">
                      <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length > 0 ? (
              rows.map((row, index) => (
                <tr
                  key={row.id || index}
                  className="transition-colors hover:bg-slate-50"
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`px-3 py-2.5 text-xs text-slate-700 ${column.align === "right" ? "text-right" : ""
                        }`}
                    >
                      {getCellValue(row, column)}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-9 text-center text-xs text-slate-500"
                >
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function MetricCard({ label, value, icon, description, tone = "slate" }) {
  const tones = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-rose-50 text-rose-700",
    amber: "bg-amber-50 text-amber-700",
    slate: "bg-slate-100 text-slate-700",
    violet: "bg-violet-50 text-violet-700",
  };

  return (
    <div className="rounded-lg border border-slate-200 p-3.5 sm:p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500">{label}</p>
        <div className={`rounded-lg p-2 ${tones[tone]}`}>
          {icon}
        </div>
      </div>
      <p className="mt-3 text-lg font-bold text-slate-900">
        {value}
      </p>
      {description && (
        <p className="mt-1 text-xs text-slate-400">{description}</p>
      )}
    </div>
  );
}

/* =========================================
   FINANCE CATEGORY LIST
========================================= */

function ExpenseCategoryList({ categories }) {
  if (!categories.length) {
    return (
      <InfoPlaceholder
        icon={<Receipt size={24} />}
        title="No expenses recorded"
        description="Your expense categories will appear here."
      />
    );
  }

  const total = categories.reduce(
    (sum, item) => sum + Number(item.totalAmount || 0),
    0
  );

  return (
    <div className="space-y-3.5">
      {categories.map((item, index) => (
        <div key={item.category}>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-800">
                {item.category}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                {item.transactionCount} transactions
              </p>
            </div>
            <p className="shrink-0 text-sm font-semibold text-slate-900">
              {currency(item.totalAmount)}
            </p>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-rose-400"
              style={{
                width: `${safePercent(item.totalAmount, total)}%`,
                opacity: Math.max(0.45, 1 - index * 0.08),
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/* =========================================
   MAIN DASHBOARD
========================================= */

export default function DashboardPage() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("today");
  const [deliveryKindFilter, setDeliveryKindFilter] = useState("all");
  const [invoiceKindFilter, setInvoiceKindFilter] = useState("all");
  const [profitDateFilter, setProfitDateFilter] = useState("today");
  const [expenseDateFilter, setExpenseDateFilter] = useState("today");

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await dashboardService.getDashboardSummary();
      setSummary(result);
    } catch (err) {
      setError(
        err.message || "Unable to load dashboard information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = "Dashboard | Amrit Jal";

    let description = document.querySelector(
      'meta[name="description"]'
    );

    if (!description) {
      description = document.createElement("meta");
      description.name = "description";
      document.head.appendChild(description);
    }

    description.content =
      "Amrit Jal business dashboard for deliveries, payments, expenses and reports.";

    let robots = document.querySelector('meta[name="robots"]');

    if (!robots) {
      robots = document.createElement("meta");
      robots.name = "robots";
      document.head.appendChild(robots);
    }

    robots.content = "noindex, nofollow";
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const deliveries = summary?.recentDeliveries || [];
  const payments = summary?.recentPayments || [];
  const products = summary?.products || [];
  const events = summary?.todayEvents || [];
  const allBusinessDeliveries = summary?.allDeliveries || [];
  const allBusinessInvoices = summary?.allInvoices || [];
  const allBusinessExpenses = summary?.allExpenses || [];

  const filteredDeliveries = useMemo(() => {
    if (deliveryKindFilter === "all") return allBusinessDeliveries;
    return allBusinessDeliveries.filter(
      (row) => getRecordKind(row) === deliveryKindFilter
    );
  }, [allBusinessDeliveries, deliveryKindFilter]);

  const filteredInvoices = useMemo(() => {
    if (invoiceKindFilter === "all") return allBusinessInvoices;
    return allBusinessInvoices.filter(
      (row) => getRecordKind(row) === invoiceKindFilter
    );
  }, [allBusinessInvoices, invoiceKindFilter]);

  const filteredProfitDeliveries = useMemo(
    () => allBusinessDeliveries.filter((row) =>
      isWithinDateFilter(row.delivery_date, profitDateFilter, summary?.today)
    ),
    [allBusinessDeliveries, profitDateFilter, summary?.today]
  );

  const filteredProfitExpenses = useMemo(
    () => allBusinessExpenses.filter((row) =>
      isWithinDateFilter(row.expense_date, profitDateFilter, summary?.today)
    ),
    [allBusinessExpenses, profitDateFilter, summary?.today]
  );

  const filteredDateExpenses = useMemo(
    () => allBusinessExpenses.filter((row) =>
      isWithinDateFilter(row.expense_date, expenseDateFilter, summary?.today)
    ),
    [allBusinessExpenses, expenseDateFilter, summary?.today]
  );

  const filteredProfitEarning = filteredProfitDeliveries.reduce(
    (total, row) => total + Number(row.amount || 0), 0
  );
  const filteredProfitExpense = filteredProfitExpenses.reduce(
    (total, row) => total + Number(row.amount || 0), 0
  );
  const filteredExpenseTotal = filteredDateExpenses.reduce(
    (total, row) => total + Number(row.amount || 0), 0
  );
  const filteredExpenseCount = filteredDateExpenses.length;
  const filteredDeliveryCount = filteredDeliveries.length;
  const filteredInvoiceOutstanding = filteredInvoices.reduce(
    (total, row) => total + Math.max(
      0,
      Number(row.total_amount || 0) - Number(row.amount_paid || 0)
    ), 0
  );


  const financeTrend = summary?.financeTrend?.monthly || [];

  const invoiceSummary = summary?.invoiceSummary || {
    totalInvoices: 0,
    totalAmount: 0,
    totalPaid: 0,
    outstanding: 0,
  };

  const invoiceStats = useMemo(() => {
    const invoices = summary?.invoices || [];

    const unpaid = invoices.filter(
      (invoice) =>
        Number(invoice.outstandingAmount || 0) > 0
    );

    const overdue = unpaid.filter(
      (invoice) =>
        invoice.dueDate &&
        invoice.dueDate < summary?.today
    );

    return {
      unpaidCount: unpaid.length,
      overdueAmount: overdue.reduce(
        (total, invoice) =>
          total + Number(invoice.outstandingAmount || 0),
        0
      ),
      notDueAmount: unpaid
        .filter((invoice) => !overdue.includes(invoice))
        .reduce(
          (total, invoice) =>
            total + Number(invoice.outstandingAmount || 0),
          0
        ),
    };
  }, [summary]);

  const financeTotals = useMemo(() => {
    const data = financeTrend;

    return data.reduce(
      (totals, item) => ({
        earning: totals.earning + Number(item.earning || 0),
        payment: totals.payment + Number(item.payment || 0),
        expense: totals.expense + Number(item.expense || 0),
      }),
      {
        earning: 0,
        payment: 0,
        expense: 0,
      }
    );
  }, [financeTrend]);

  const netCollection =
    financeTotals.payment - financeTotals.expense;

  const tabs = [
    {
      id: "today",
      label: "Today",
      icon: <CalendarDays size={18} />,
    },
    {
      id: "finance",
      label: "Finance",
      icon: <ChartNoAxesCombined size={18} />,
    },
    {
      id: "account",
      label: "Account",
      icon: <Users size={18} />,
    },
  ];

  return (
    <main className="min-h-screen w-full overflow-x-clip bg-[#F4F5F6] px-3 pb-24 pt-3 font-sans text-slate-900 antialiased sm:px-5 sm:py-5 sm:pb-24 lg:px-6 md:pb-5">
      <div className="mx-auto w-full max-w-[1600px] space-y-6 sm:space-y-8">

        {/* MOBILE APP HEADER: isolated from the desktop web header */}
        <header className="md:hidden sticky top-0 z-30 -mx-3 -mt-3 flex min-h-[154px] items-start justify-between bg-gradient-to-br from-[#079BC4] to-[#087FAD] px-4 pb-0 pt-5 text-white shadow-md">
          <button
            type="button"
            aria-label="Open navigation"
            onClick={() => window.dispatchEvent(new Event("amrit-jal-open-sidebar"))}
            className="mt-7 flex h-9 w-9 items-center justify-center text-white"
          >
            <Menu size={23} />
          </button>
          <div className="absolute left-1/2 top-5 w-[72%] -translate-x-1/2 text-center">
            <p className="text-[10px] font-medium text-white/85">Welcome back,</p>
            <h1 className="mt-0.5 text-[15px] font-bold leading-5 text-white">
              {summary?.business?.name || "अमृत जल (R.O. Mineral Water Supplier)"}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => navigate("/settings")}
            aria-label="Open agency profile"
            title="Agency profile"
            className="mt-7 flex h-9 w-9 items-center justify-center text-white"
          >
            <UserRound size={21} />
          </button>
          <div className="absolute inset-x-0 bottom-0 grid h-[46px] grid-cols-2">
            <button
              type="button"
              onClick={() => setActiveTab("today")}
              className={`relative text-[12px] font-semibold ${activeTab === "today" ? "text-white" : "text-white/75"}`}
            >
              DASHBOARD
              {activeTab === "today" && <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-white" />}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("account")}
              className={`relative text-[12px] font-semibold ${activeTab === "account" ? "text-white" : "text-white/75"}`}
            >
              My Business
              {activeTab === "account" && <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-white" />}
            </button>
          </div>
        </header>



        {/* DESKTOP TABS */}
        <div className="hidden w-full max-w-full gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-white p-1 shadow-sm sm:w-fit md:flex">
          {tabs.map((tab) => (
            <TabButton key={tab.id} active={activeTab === tab.id} icon={tab.icon} onClick={() => setActiveTab(tab.id)}>
              {tab.label}
            </TabButton>
          ))}
        </div>

        {/* ERROR */}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">
                Dashboard could not be loaded
              </p>
              <p className="mt-1">{error}</p>
              <button
                type="button"
                onClick={loadDashboard}
                className="mt-2 font-semibold underline"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {/* =====================================
            TODAY TAB
        ===================================== */}

        {activeTab === "today" && (
          <>
            {/* MOBILE DASHBOARD: Quick Actions + complete navigation grid only */}
            <div className="space-y-4 md:hidden">
              <section className="rounded-[22px] border border-slate-100 bg-white px-4 py-4 shadow-[0_4px_12px_rgba(0,0,0,0.10)]">
                <h2 className="mb-4 text-[15px] font-bold text-slate-950">Quick Actions</h2>
                <div className="-mx-1 overflow-x-auto overscroll-x-contain px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ WebkitOverflowScrolling: "touch", scrollBehavior: "smooth" }}>
                  <div className="flex w-max gap-4">
                    {[
                      { label: "Create Delivery", icon: <Truck size={30} />, path: "/deliveries" },
                      { label: "Create Customer", icon: <UserPlus size={30} />, path: "/customers" },
                      { label: "Create Payment", icon: <HandCoins size={30} />, path: "/payments" },
                      { label: "Create Expense", icon: <Receipt size={30} />, path: "/expenses" },
                      { label: "Create Inventory", icon: <Boxes size={30} />, path: "/jars" },
                      { label: "Create Product", icon: <Package size={30} />, path: "/products" },
                      { label: "Create Group", icon: <Users size={30} />, path: "/groups" },
                      { label: "Create Event", icon: <CalendarPlus size={30} />, path: "/events" },
                    ].map((item) => (
                      <button key={item.label} type="button" onClick={() => navigate(item.path)} className="flex w-[88px] shrink-0 flex-col items-center gap-2 text-center active:scale-95">
                        <span className="relative flex h-[66px] w-[66px] items-center justify-center rounded-[18px] bg-white text-[#079BC4] shadow-[0_2px_7px_rgba(0,0,0,0.16)]">
                          {item.icon}
                          <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-[#079BC4] text-white shadow"><Plus size={18} /></span>
                        </span>
                        <span className="text-[11px] font-medium leading-4 text-slate-900">{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              <section className="rounded-[18px] border border-slate-100 bg-white p-3.5 shadow-[0_3px_10px_rgba(0,0,0,0.09)]">
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { label: "Customers", path: "/customers", icon: NavUserRound },
                    { label: "Customer Groups", path: "/groups", icon: Users },
                    { label: "Jar Management", path: "/jars", icon: Package },
                    { label: "Products", path: "/products", icon: Box },
                    { label: "Deliveries", path: "/deliveries", icon: Truck },
                    { label: "Bulk Delivery", path: "/deliveries/bulk", icon: ClipboardList },
                    { label: "Routes", path: "/routes", icon: Route },
                    { label: "Events", path: "/events", icon: CalendarDays },
                    { label: "Customer Payments", path: "/payments", icon: CreditCard },
                    { label: "Ledger", path: "/ledger", icon: BookOpen },
                    { label: "Employees", path: "/employees", icon: UserRoundCog },

                    { label: "Invoices", path: "/invoices", icon: FileText },
                    { label: "Expenses", path: "/expenses", icon: Receipt },
                    { label: "Wallet Transactions", path: "/wallet-transactions", icon: Wallet },
                    { label: "Employee Payments", path: "/employee-payments", icon: Wallet },
                    { label: "Monthly Card", path: "/monthly-card", icon: FileSpreadsheet },
                    { label: "Subscription", path: "/subscription", icon: CreditCard },
                    { label: "Reports", path: "/reports", icon: BarChart3 },
                    { label: "Bulk Report", path: "/reports/bulk", icon: ClipboardList },
                    { label: "SMS Center", path: "/sms", icon: MessageSquare },
                    { label: "WhatsApp Center", path: "/whatsapp", icon: MessageCircle },
                    { label: "Announcement Centre", path: "/announcements", icon: Megaphone },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.path}
                        type="button"
                        onClick={() => navigate(item.path)}
                        className="flex min-h-[94px] min-w-0 flex-col items-center justify-center gap-2 rounded-[14px] border border-slate-100 bg-[#FCFEFF] px-1.5 py-3 text-center shadow-[0_2px_5px_rgba(0,0,0,0.06)] transition active:scale-[0.97]"
                      >
                        <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.label.includes("Customer") ? "bg-violet-50 text-violet-700" :
                            item.label.includes("Jar") || item.label.includes("Inventory") ? "bg-amber-50 text-amber-700" :
                              item.label.includes("Product") ? "bg-cyan-50 text-cyan-700" :
                                item.label.includes("Deliver") || item.label.includes("Route") ? "bg-sky-50 text-sky-700" :
                                  item.label.includes("Payment") || item.label.includes("Wallet") ? "bg-emerald-50 text-emerald-700" :
                                    item.label.includes("Expense") || item.label.includes("Invoice") ? "bg-rose-50 text-rose-700" :
                                      item.label.includes("Event") ? "bg-fuchsia-50 text-fuchsia-700" :
                                        "bg-indigo-50 text-indigo-700"
                          }`}>
                          <Icon size={25} strokeWidth={1.9} />
                        </span>
                        <span className="break-words text-[10px] font-semibold leading-[14px] text-slate-800">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* DESKTOP DASHBOARD CONTENT — preserved */}
            <div className="hidden md:block">
              {/* MOBILE QUICK ACTIONS - independent horizontal swipe */}
              <section className="space-y-2 md:hidden">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold text-slate-800">Quick Actions</h2>
                  <span className="text-[10px] font-medium text-slate-400">Swipe to explore</span>
                </div>
                <div className="-mx-3 overflow-x-auto overscroll-x-contain px-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <div className="flex w-max gap-2.5">
                    {[
                      { label: "Create Delivery", icon: <Truck size={19} />, path: "/deliveries", tone: "bg-sky-50 text-sky-700" },
                      { label: "Create Customer", icon: <UserPlus size={19} />, path: "/customers", tone: "bg-violet-50 text-violet-700" },
                      { label: "Create Payment", icon: <HandCoins size={19} />, path: "/payments", tone: "bg-emerald-50 text-emerald-700" },
                      { label: "Create Expense", icon: <Receipt size={19} />, path: "/expenses", tone: "bg-rose-50 text-rose-700" },
                      { label: "Inventory", icon: <Boxes size={19} />, path: "/jars", tone: "bg-amber-50 text-amber-700" },
                      { label: "Create Product", icon: <Package size={19} />, path: "/products", tone: "bg-cyan-50 text-cyan-700" },
                      { label: "Create Group", icon: <Users size={19} />, path: "/groups", tone: "bg-indigo-50 text-indigo-700" },
                      { label: "Create Event", icon: <CalendarPlus size={19} />, path: "/events", tone: "bg-fuchsia-50 text-fuchsia-700" },
                    ].map((item) => (
                      <button key={item.label} type="button" onClick={() => navigate(item.path)}
                        className="flex w-[92px] shrink-0 flex-col items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-3 text-center shadow-sm transition active:scale-[0.97]">
                        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.tone}`}>{item.icon}</span>
                        <span className="text-[10px] font-semibold leading-4 text-slate-700">{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </section>
              <section className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4 mb-4">
                <SummaryCard
                  title="Today's Payment"
                  value={currency(summary?.todayCollection)}
                  subtitle={`${summary?.todayPaymentCount ?? 0} payments recorded`}
                  icon={<HandCoins size={24} />}
                  color="bg-teal-50 text-teal-700"
                  onClick={() => navigate("/payments")}
                />

                <SummaryCard
                  title="Today's Expenses"
                  value={currency(summary?.todayExpenses)}
                  subtitle={`${summary?.todayExpenseCount ?? 0} expenses recorded`}
                  icon={<Wallet size={24} />}
                  color="bg-rose-50 text-rose-600"
                  onClick={() => navigate("/expenses")}
                />

                <SummaryCard
                  title="Today's Earning"
                  value={currency(summary?.todayDeliveryValue)}
                  subtitle="Recorded delivery value"
                  icon={<TrendingUp size={24} />}
                  color="bg-sky-50 text-sky-700"
                  onClick={() => navigate("/deliveries")}
                />

                <SummaryCard
                  title="Security Deposit"
                  value="Not connected"
                  subtitle="Deposit summary requires ledger integration"
                  icon={<CreditCard size={24} />}
                  color="bg-orange-50 text-orange-700"
                  onClick={() => navigate("/customers")}
                />
              </section>

              <section className="grid grid-cols-1 gap-3.5 xl:grid-cols-3 mb-4">
                {/* EVENTS */}

                <Section
                  title="Today's Events"
                  subtitle={`${events.length} events scheduled today`}
                  className="flex flex-col"
                  action={
                    <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
                      <CalendarDays size={22} />
                    </div>
                  }
                >
                  {events.length ? (
                    <div className="space-y-2">
                      {events.map((event) => (
                        <div
                          key={event.id}
                          className="rounded-lg border border-slate-200 p-3"
                        >
                          <p className="font-semibold text-slate-800">
                            {event.title}
                          </p>

                          {(event.startTime || event.endTime) && (
                            <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                              <Clock size={14} />
                              {formatTime(event.startTime)}
                              {event.endTime
                                ? ` – ${formatTime(event.endTime)}`
                                : ""}
                            </p>
                          )}

                          {event.location && (
                            <p className="mt-1 text-xs text-slate-500">
                              {event.location}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <InfoPlaceholder
                      icon={<CalendarDays size={24} />}
                      title="No events today"
                      description="Events scheduled for today will appear here."
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => navigate("/events")}
                    className="mt-auto flex w-full items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-700 hover:bg-violet-100"
                  >
                    Manage Events
                    <ArrowRight size={16} />
                  </button>
                </Section>

                {/* INVOICES */}

                <Section
                  title="Invoices"
                  subtitle="Billing overview"
                  className="xl:col-span-2"
                  action={
                    <button
                      type="button"
                      onClick={() => navigate("/invoices")}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50"
                    >
                      All Invoices
                      <ArrowRight size={16} />
                    </button>
                  }
                >
                  <div className="mb-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      Total Outstanding Invoices
                    </p>
                    <p className="mt-2 text-2xl font-bold tracking-tight text-slate-950">
                      {currency(invoiceSummary.outstanding)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {invoiceStats.unpaidCount} unpaid invoices in recent records
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-rose-200 bg-rose-50 p-3">
                      <p className="flex items-center gap-2 text-sm text-rose-700">
                        <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                        Overdue
                      </p>
                      <p className="mt-2 text-lg font-bold text-rose-700">
                        {currency(invoiceStats.overdueAmount)}
                      </p>
                      <p className="mt-1 text-xs text-rose-600">
                        Based on invoice due dates
                      </p>
                    </div>

                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                      <p className="flex items-center gap-2 text-sm text-amber-700">
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                        Not Due Yet
                      </p>
                      <p className="mt-2 text-lg font-bold text-amber-700">
                        {currency(invoiceStats.notDueAmount)}
                      </p>
                      <p className="mt-1 text-xs text-amber-600">
                        Based on invoice due dates
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
                      <span>
                        Paid: {currency(invoiceSummary.totalPaid)}
                      </span>
                      <span>
                        Total: {currency(invoiceSummary.totalAmount)}
                      </span>
                    </div>

                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{
                          width: `${safePercent(
                            invoiceSummary.totalPaid,
                            invoiceSummary.totalAmount
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </Section>
              </section>

              {/* DELIVERY TABLE */}

              <Section
                title="Today's Deliveries"
                subtitle={`Delivery records · ${formatDate(summary?.today)}`}
                action={
                  <button
                    type="button"
                    onClick={() => navigate("/deliveries")}
                    className="text-sm font-semibold text-teal-800 hover:text-teal-950"
                  >
                    View All
                  </button>
                }
              >
                <DataTable
                  loading={loading}
                  rows={deliveries}
                  emptyMessage="No deliveries recorded today."
                  columns={[
                    {
                      key: "customerName",
                      label: "Customer Name",
                    },
                    {
                      key: "quantity",
                      label: "Quantity",
                      align: "right",
                      render: (row) => `${formatNumber(row.quantity)} jars`,
                    },
                    {
                      key: "date",
                      label: "Delivery Date",
                      render: (row) => formatDate(row.date),
                    },
                    {
                      key: "amount",
                      label: "Amount",
                      align: "right",
                      render: (row) => currency(row.amount),
                    },
                  ]}
                />
              </Section>

              {/* EXPECTED DELIVERY */}

              <Section
                className="mt-4"
                title="Expected Product Deliveries"
                subtitle="Planned deliveries by customer group"
              >
                <InfoPlaceholder
                  icon={<CalendarClock size={24} />}
                  title="Schedule integration pending"
                  description="Expected quantities require a configured recurring delivery schedule. No estimated quantities are shown without that data."
                />
              </Section>

              {/* LOW STOCK */}

              <Section
                className="mt-4"
                title="Low Stock Products"
                subtitle="Inventory overview"
                action={
                  <button
                    type="button"
                    onClick={() => navigate("/products")}
                    className="text-sm font-semibold text-teal-800 hover:text-teal-950"
                  >
                    Manage Products
                  </button>
                }
              >
                <InfoPlaceholder
                  icon={<Package size={24} />}
                  title="Stock tracking not connected"
                  description="Product stock quantity and low-stock thresholds are not available in the current dashboard data."
                />
              </Section>

              {/* EMPLOYEE */}

              <Section
                className="mt-4"
                title="Employee Deliveries and Payment Collection"
                subtitle={`Daily employee activity · ${formatDate(summary?.today)}`}
              >
                <InfoPlaceholder
                  icon={<Users size={24} />}
                  title="Employee-wise reporting pending"
                  description="This section needs employee-linked delivery and collection data. It will not display estimated or fabricated figures."
                />
              </Section>

              {/* RECENT RECORDS */}

              <section className="grid grid-cols-1 gap-3.5 xl:grid-cols-2 mt-4">
                <Section
                  title="Recent Deliveries"
                  subtitle="Today's latest delivery records"
                  action={
                    <button
                      type="button"
                      onClick={() => navigate("/deliveries")}
                      className="text-sm font-semibold text-teal-800"
                    >
                      View All
                    </button>
                  }
                >
                  {deliveries.length ? (
                    <div className="divide-y divide-slate-100">
                      {deliveries.map((row) => (
                        <div
                          key={row.id}
                          className="flex items-center justify-between gap-3 py-3"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="rounded-lg bg-teal-50 p-2.5 text-teal-800">
                              <Droplets size={20} />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-semibold">
                                {row.customerName}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {formatNumber(row.quantity)} jars ·{" "}
                                {formatDate(row.date)}
                              </p>
                            </div>
                          </div>
                          <p className="shrink-0 font-bold">
                            {currency(row.amount)}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <InfoPlaceholder
                      icon={<Droplets size={24} />}
                      title="No deliveries today"
                      description="New delivery records will appear here."
                    />
                  )}
                </Section>

                <Section
                  title="Recent Payments"
                  subtitle="Today's latest collections"
                  action={
                    <button
                      type="button"
                      onClick={() => navigate("/payments")}
                      className="text-sm font-semibold text-teal-800"
                    >
                      View All
                    </button>
                  }
                >
                  {payments.length ? (
                    <div className="divide-y divide-slate-100">
                      {payments.map((row) => (
                        <div
                          key={row.id}
                          className="flex items-center justify-between gap-3 py-3"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-700">
                              <ArrowDownLeft size={20} />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-semibold">
                                {row.customerName}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {row.method || "Payment"} ·{" "}
                                {formatDate(row.date)}
                              </p>
                            </div>
                          </div>
                          <p className="shrink-0 font-bold text-emerald-700">
                            +{currency(row.amount)}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <InfoPlaceholder
                      icon={<Wallet size={24} />}
                      title="No payments today"
                      description="New payment records will appear here."
                    />
                  )}
                </Section>
              </section>
            </div>
          </>
        )}

        {/* =====================================
            FINANCE TAB
        ===================================== */}

        {activeTab === "finance" && (
          <>
            {/* BUSINESS TREND */}

            <BusinessTrendChart data={summary?.financeTrend} />

            {/* OVERVIEW METRICS */}

            <section className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 xl:grid-cols-5">
              <MetricCard
                label="Earning"
                value={currency(financeTotals.earning)}
                icon={<TrendingUp size={19} />}
                tone="blue"
                description="Delivery value"
              />

              <MetricCard
                label="Expense"
                value={currency(financeTotals.expense)}
                icon={<TrendingDown size={19} />}
                tone="red"
                description="Recorded expenses"
              />

              <MetricCard
                label="Payment"
                value={currency(financeTotals.payment)}
                icon={<HandCoins size={19} />}
                tone="green"
                description="Customer collections"
              />

              <MetricCard
                label="Net Collection"
                value={currency(netCollection)}
                icon={<Wallet size={19} />}
                tone="violet"
                description="Payment minus expense"
              />

              <MetricCard
                label="Due"
                value={currency(summary?.outstandingBalance)}
                icon={<CreditCard size={19} />}
                tone="amber"
                description="Customer outstanding balance"
              />
            </section>

            {/* FINANCE OVERVIEW */}

            <Section
              title="Finance Overview"
              subtitle="Last 12 months of recorded financial activity"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-3.5">
                  <p className="text-sm text-blue-800">Total Earning</p>
                  <p className="mt-3 text-xl font-bold text-blue-900">
                    {currency(financeTotals.earning)}
                  </p>
                </div>

                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3.5">
                  <p className="text-sm text-rose-800">Total Expense</p>
                  <p className="mt-3 text-xl font-bold text-rose-900">
                    {currency(financeTotals.expense)}
                  </p>
                </div>

                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5">
                  <p className="text-sm text-emerald-800">Total Payment</p>
                  <p className="mt-3 text-xl font-bold text-emerald-900">
                    {currency(financeTotals.payment)}
                  </p>
                </div>

                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5">
                  <p className="text-sm text-amber-800">Outstanding Due</p>
                  <p className="mt-3 text-xl font-bold text-amber-900">
                    {currency(summary?.outstandingBalance)}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-xs leading-5 text-slate-500">
                Net Collection is calculated as customer payments received
                minus recorded expenses. It is a cash-flow indicator, not
                accounting profit.
              </p>
            </Section>

            {/* CATEGORY + TOP PRODUCTS */}

            <section className="grid grid-cols-1 gap-3.5 xl:grid-cols-2">
              <Section
                title="Expenses by Category"
                subtitle="Recorded expense distribution"
                action={
                  <button
                    type="button"
                    onClick={() => navigate("/expenses")}
                    className="text-sm font-semibold text-teal-800"
                  >
                    View Expenses
                  </button>
                }
              >
                <ExpenseCategoryList
                  categories={summary?.expensesByCategory || []}
                />
              </Section>

              <Section
                title="Top Selling Products"
                subtitle="Based on net delivered quantity and value"
                action={
                  <button
                    type="button"
                    onClick={() => navigate("/products")}
                    className="text-sm font-semibold text-teal-800"
                  >
                    View Products
                  </button>
                }
              >
                {summary?.topSellingProducts?.length ? (
                  <div className="space-y-3.5">
                    {summary.topSellingProducts.map((product, index) => (
                      <div
                        key={product.productId}
                        className="flex items-center justify-between gap-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-sm font-bold text-teal-800">
                            {index + 1}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-slate-800">
                              {product.productName}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              Net quantity: {formatNumber(product.netQuantity)}{" "}
                              {product.unit}
                            </p>
                          </div>
                        </div>
                        <p className="shrink-0 text-[13px] font-bold text-slate-900">
                          {currency(product.netSales)}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <InfoPlaceholder
                    icon={<Package size={24} />}
                    title="No product sales data"
                    description="Product-wise sales will appear after delivery items are recorded."
                  />
                )}
              </Section>
            </section>

            {/* PAYMENT HISTORY */}

            <Section
              title="Today's Payment History"
              subtitle="Customer collections recorded today"
              action={
                <button
                  type="button"
                  onClick={() => navigate("/payments")}
                  className="text-sm font-semibold text-teal-800"
                >
                  View All
                </button>
              }
            >
              <DataTable
                loading={loading}
                rows={payments}
                emptyMessage="No payments recorded today."
                columns={[
                  {
                    key: "customerName",
                    label: "Customer Name",
                  },
                  {
                    key: "date",
                    label: "Payment Date",
                    render: (row) => formatDate(row.date),
                  },
                  {
                    key: "method",
                    label: "Payment Method",
                  },
                  {
                    key: "amount",
                    label: "Amount",
                    align: "right",
                    render: (row) => currency(row.amount),
                  },
                ]}
              />
            </Section>
          </>
        )}

        {/* =====================================
            ACCOUNT TAB
        ===================================== */}

        {activeTab === "account" && (
          <>
            {/* MY BUSINESS — compact reference-style mobile overview */}
            <div className="space-y-3 md:hidden">
              <section className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate("/customers")}
                  className="flex h-[116px] min-w-0 flex-col justify-between rounded-xl bg-white p-3 text-left shadow-[0_3px_8px_rgba(0,0,0,0.15)]"
                >
                  <span className="text-[12px] font-semibold text-slate-900">Customers</span>
                  <div className="flex flex-1 items-center justify-center">
                    <MobileUsageRing
                      value={summary?.subscription?.activeCount ?? summary?.subscription?.activeCustomerCount ?? 0}
                      limit={summary?.subscription?.limit ?? summary?.subscription?.customerLimit}
                      planName={summary?.subscription?.planName || summary?.subscription?.plan?.name || "Current plan"}
                      unlimited={Boolean(summary?.subscription?.unlimited)}
                      size={78}
                    />
                  </div>
                </button>
                <button type="button" onClick={() => navigate("/customers")} className="flex h-[116px] flex-col justify-between rounded-xl bg-white p-3 text-left shadow-[0_3px_8px_rgba(0,0,0,0.15)]">
                  <span className="text-[12px] font-semibold">Security Deposit</span>
                  <strong className="mb-5 text-center text-[20px] font-bold text-[#079BC4]">Not linked</strong>
                </button>
              </section>
              <button type="button" onClick={() => navigate("/wallet-transactions")} className="flex min-h-[78px] w-full items-center justify-between rounded-2xl bg-gradient-to-r from-[#079BC4] to-[#50C2DE] px-4 py-3 text-left text-white shadow-[0_4px_9px_rgba(0,0,0,0.17)]"><span><span className="block text-[11px]">Wallet Balance</span><strong className="mt-1 block text-[19px]">{summary?.walletBalance == null ? "Not linked" : currency(summary.walletBalance)}</strong></span><span className="text-[11px]">View More <ArrowRight className="ml-1 inline" size={15} /></span></button>
              <section className="rounded-xl bg-gradient-to-r from-[#079BC4] to-[#50C2DE] p-4 text-white shadow-[0_4px_9px_rgba(0,0,0,0.16)]"><div className="flex justify-between text-[12px]"><span>Today Events</span><b>{events.length}</b></div><div className="my-3 flex justify-between border-t border-white/30 pt-3 text-[12px]"><span>7 Days Upcoming Events</span><b>—</b></div><button type="button" onClick={() => navigate("/events")} className="block w-full text-right text-[12px]">View More <ArrowRight className="ml-1 inline" size={15} /></button></section>
              <button type="button" onClick={() => navigate("/payments")} className="w-full rounded-xl bg-gradient-to-r from-[#079BC4] to-[#50C2DE] p-4 text-left text-white shadow-[0_4px_9px_rgba(0,0,0,0.16)]"><span className="block text-[12px]">Today's Payment Received</span><strong className="mt-1 block text-[21px]">{currency(summary?.todayCollection)}</strong></button>
              <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm"><h2 className="mb-2 text-[12px] font-semibold">Unbalance Jar</h2><div className="grid grid-cols-2 rounded-t-md bg-[#079BC4] px-3 py-1.5 text-[10px] font-medium text-white"><span>Products</span><span className="text-right">Unbalance Jar</span></div><div className="bg-slate-50 px-3 py-2 text-[11px] text-slate-500">Jar-wise balance data is not connected.</div></section>
              <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm"><div className="flex items-center justify-between gap-2"><h2 className="text-[12px] font-bold">PRODUCT DELIVERIES</h2><MobileFilterSelect label="Filter product deliveries" value={deliveryKindFilter} onChange={setDeliveryKindFilter} options={[["all", "All"], ["event", "Event"], ["regular", "Regular"]]} /></div><div className="flex justify-center py-4"><MobileUsageRing value={filteredDeliveryCount} label="Product deliveries" recordMode color="green" size={108} /></div><div className="grid grid-cols-4 rounded-md bg-[#079BC4] px-1 py-1.5 text-center text-[9px] font-medium text-white"><span>Products</span><span>Delivered</span><span>Received</span><span>Income</span></div><p className="mt-2 text-[10px] text-slate-500">{filteredDeliveryCount} {deliveryKindFilter === "all" ? "total" : deliveryKindFilter} delivery records</p><button type="button" onClick={() => navigate("/deliveries")} className="mt-2 w-full text-right text-[10px] font-semibold text-[#087FAD]">View deliveries <ArrowRight className="inline" size={12} /></button></section>
              <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm"><h2 className="mb-2 text-[12px] font-bold">Low Stock Products</h2><div className="grid grid-cols-5 rounded-md bg-[#079BC4] px-1 py-2 text-center text-[9px] font-medium text-white"><span>Product</span><span>Alert Qty</span><span>Current</span><span>DLVD</span><span>AVL</span></div><p className="py-3 text-center text-[10px] text-slate-400">Stock tracking not connected</p></section>
              <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm"><div className="flex items-center justify-between gap-2"><h2 className="text-[12px] font-bold">INVOICES</h2><MobileFilterSelect label="Filter invoices" value={invoiceKindFilter} onChange={setInvoiceKindFilter} options={[["all", "All"], ["event", "Event"], ["regular", "Regular"]]} /></div><p className="mt-3 text-[11px]">{currency(filteredInvoiceOutstanding)} Outstanding</p><div className="mt-2 flex justify-between text-[11px]"><span><b>{filteredInvoices.length}</b><small className="block text-slate-400">Invoices</small></span><span className="text-right"><b>{currency(filteredInvoices.reduce((total, row) => total + Number(row.total_amount || 0), 0))}</b><small className="block text-slate-400">Invoice value</small></span></div><div className="mt-2 h-2.5 overflow-hidden bg-slate-100"><div className="h-full bg-rose-500" style={{ width: `${safePercent(filteredInvoiceOutstanding, filteredInvoices.reduce((total, row) => total + Number(row.total_amount || 0), 0))}%` }} /></div><button type="button" onClick={() => navigate("/invoices")} className="mt-2 w-full text-right text-[10px] font-semibold text-[#087FAD]">View invoices <ArrowRight className="inline" size={12} /></button></section>
              <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm"><div className="flex items-center justify-between gap-2"><h2 className="text-[12px] font-bold">PROFIT &amp; LOSS</h2><MobileFilterSelect label="Profit and loss date range" value={profitDateFilter} onChange={setProfitDateFilter} options={DATE_FILTER_OPTIONS} /></div><strong className="mt-3 block text-[13px]">{currency(filteredProfitEarning - filteredProfitExpense)}</strong><p className="text-[10px] text-slate-400">Net cash movement · {DATE_FILTER_OPTIONS.find(([key]) => key === profitDateFilter)?.[1]}</p><div className="mt-3 grid grid-cols-2 gap-2 text-[10px]"><div className="rounded-md bg-emerald-50 p-2"><span className="text-emerald-700">Earning</span><b className="mt-1 block text-emerald-800">{currency(filteredProfitEarning)}</b></div><div className="rounded-md bg-rose-50 p-2"><span className="text-rose-700">Expense</span><b className="mt-1 block text-rose-800">{currency(filteredProfitExpense)}</b></div></div></section>
              <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm"><div className="flex items-center justify-between gap-2"><h2 className="text-[12px] font-bold">EXPENSES</h2><MobileFilterSelect label="Expense date range" value={expenseDateFilter} onChange={setExpenseDateFilter} options={DATE_FILTER_OPTIONS} /></div><div className="flex justify-center py-4"><MobileUsageRing value={filteredExpenseCount} label="Expenses" recordMode color="green" size={108} /></div><div className="flex justify-between rounded-md bg-[#DDF7F6] px-3 py-2 text-[11px]"><span>Total Expense</span><b>{currency(filteredExpenseTotal)}</b></div><p className="mt-2 text-[10px] text-slate-400">{DATE_FILTER_OPTIONS.find(([key]) => key === expenseDateFilter)?.[1]}</p><button type="button" onClick={() => navigate("/expenses")} className="mt-2 w-full text-right text-[10px] font-semibold text-[#087FAD]">View expenses <ArrowRight className="inline" size={12} /></button></section>
              <button type="button" onClick={() => navigate("/settings")} className="w-full rounded-xl border border-[#079BC4]/30 bg-white p-3 text-left text-[12px] font-semibold text-[#087FAD]">Agency Profile &amp; Business Settings <ArrowRight className="inline" size={15} /></button>
            </div>

            {/* Existing full account management view remains desktop-only */}
            <div className="hidden md:block">
              <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 xl:grid-cols-5">
                <SummaryCard
                  title="All Customers"
                  value={summary?.totalCustomers ?? 0}
                  subtitle="Total customer records"
                  icon={<Users size={20} />}
                  color="bg-teal-50 text-teal-700"
                  onClick={() => navigate("/customers")}
                />

                <SummaryCard
                  title="Active Customers"
                  value={summary?.activeCustomers ?? 0}
                  subtitle="Available for regular service"
                  icon={<Users size={20} />}
                  color="bg-blue-50 text-blue-700"
                  onClick={() => navigate("/customers")}
                />

                <SummaryCard
                  title="Archived Customers"
                  value={Math.max(
                    0,
                    Number(summary?.totalCustomers || 0) -
                    Number(summary?.activeCustomers || 0)
                  )}
                  subtitle="Inactive customer records"
                  icon={<Users size={20} />}
                  color="bg-amber-50 text-amber-700"
                  onClick={() => navigate("/customers")}
                />

                <SummaryCard
                  title="Total Outstanding"
                  value={currency(summary?.outstandingBalance)}
                  subtitle="Customer outstanding balance"
                  icon={<Wallet size={20} />}
                  color="bg-violet-50 text-violet-700"
                  onClick={() => navigate("/customers")}
                />

                <SummaryCard
                  title="Products"
                  value={products.length}
                  subtitle="Saved product records"
                  icon={<Package size={20} />}
                  color="bg-orange-50 text-orange-700"
                  onClick={() => navigate("/products")}
                />
              </section>

              {/* SUBSCRIPTION PLANS */}

              <Section
                title="Subscription & Plans"
                subtitle="Your Amrit Jal app and web subscription overview"
              >
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
                  <div className="min-w-0 rounded-lg border border-teal-200 bg-teal-50/40 p-3 sm:p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-700 sm:h-11 sm:w-11 sm:rounded-xl">
                          <Smartphone size={19} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-[13px] font-bold text-slate-900 sm:text-base">App Plan</h3>
                          <p className="text-[11px] text-slate-500 sm:text-xs">Mobile application</p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-amber-100 px-2 py-1 text-[10px] font-semibold text-amber-800 sm:px-3 sm:text-xs">
                        Not configured
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3 border-t border-teal-100 pt-2.5 sm:mt-5 sm:pt-4">
                      <span className="text-[11px] text-slate-500 sm:text-sm">Subscription validity</span>
                      <span className="text-right text-xs font-semibold text-slate-700 sm:text-sm">Not available yet</span>
                    </div>
                    <p className="mt-1.5 text-[10px] leading-4 text-slate-500 sm:text-xs sm:leading-5">App plan activation and renewal details will appear when subscription records are configured.</p>
                  </div>

                  <div className="min-w-0 rounded-lg border border-blue-200 bg-blue-50/40 p-3 sm:p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700 sm:h-11 sm:w-11 sm:rounded-xl">
                          <Globe size={19} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-[13px] font-bold text-slate-900 sm:text-base">Web Plan</h3>
                          <p className="text-[11px] text-slate-500 sm:text-xs">Web application</p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-amber-100 px-2 py-1 text-[10px] font-semibold text-amber-800 sm:px-3 sm:text-xs">
                        Not configured
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3 border-t border-blue-100 pt-2.5 sm:mt-5 sm:pt-4">
                      <span className="text-[11px] text-slate-500 sm:text-sm">Subscription validity</span>
                      <span className="text-right text-xs font-semibold text-slate-700 sm:text-sm">Not available yet</span>
                    </div>
                    <p className="mt-1.5 text-[10px] leading-4 text-slate-500 sm:text-xs sm:leading-5">Web plan activation, renewal and expiry details will appear when subscription records are configured.</p>
                  </div>
                </div>
              </Section>

              {/* PRODUCT INVENTORY */}

              <Section
                title="Product Inventory"
                subtitle="Saved product information"
                action={
                  <button
                    type="button"
                    onClick={() => navigate("/products")}
                    className="text-sm font-semibold text-teal-800"
                  >
                    Manage Products
                  </button>
                }
              >
                <DataTable
                  loading={loading}
                  rows={products}
                  emptyMessage="No products found."
                  compactMobile
                  mobileColumns={[
                    { key: "name", label: "Product" },
                    {
                      key: "salePrice",
                      label: "Price",
                      render: (row) => currency(row.salePrice),
                    },
                    {
                      key: "stockQuantity",
                      label: "Stock",
                      render: (row) =>
                        row.stockQuantity == null
                          ? "Not tracked"
                          : formatNumber(row.stockQuantity),
                    },
                  ]}
                  columns={[
                    {
                      key: "name",
                      label: "Product Name",
                    },
                    {
                      key: "sku",
                      label: "SKU",
                    },
                    {
                      key: "salePrice",
                      label: "Sale Price",
                      align: "right",
                      render: (row) => currency(row.salePrice),
                    },
                    {
                      key: "unit",
                      label: "Unit",
                    },
                    {
                      key: "stockQuantity",
                      label: "Current Stock",
                      align: "right",
                      render: (row) =>
                        row.stockQuantity == null
                          ? "Not tracked"
                          : formatNumber(row.stockQuantity),
                    },
                  ]}
                />
              </Section>

              {/* ACCOUNT MANAGEMENT */}

              <Section title="Account Management">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => navigate("/customers")}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-4 text-left hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-3">
                      <Users size={20} className="text-teal-800" />
                      <span>
                        <span className="block font-semibold">
                          Customers
                        </span>
                        <span className="mt-1 block text-xs text-slate-500">
                          Customer profiles and accounts
                        </span>
                      </span>
                    </span>
                    <ArrowRight size={18} />
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate("/products")}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-4 text-left hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-3">
                      <Package size={20} className="text-teal-800" />
                      <span>
                        <span className="block font-semibold">
                          Products
                        </span>
                        <span className="mt-1 block text-xs text-slate-500">
                          Product pricing and details
                        </span>
                      </span>
                    </span>
                    <ArrowRight size={18} />
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate("/employees")}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-4 text-left hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-3">
                      <Users size={20} className="text-teal-800" />
                      <span>
                        <span className="block font-semibold">
                          Employees
                        </span>
                        <span className="mt-1 block text-xs text-slate-500">
                          Employee management
                        </span>
                      </span>
                    </span>
                    <ArrowRight size={18} />
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate("/settings")}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-4 text-left hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-3">
                      <ShieldCheck size={20} className="text-teal-800" />
                      <span>
                        <span className="block font-semibold">
                          Business Settings
                        </span>
                        <span className="mt-1 block text-xs text-slate-500">
                          Business profile and preferences
                        </span>
                      </span>
                    </span>
                    <ArrowRight size={18} />
                  </button>
                </div>
              </Section>
            </div>
          </>
        )}

        {/* FOOTER */}

        <footer className="hidden pb-3 pt-1 text-center text-xs text-slate-400 md:block">
          Amrit Jal · Business Management Dashboard
        </footer>

        {/* MOBILE BOTTOM APP NAVIGATION */}
        <nav aria-label="Dashboard navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 px-3 pb-[max(env(safe-area-inset-bottom),10px)] pt-2 shadow-[0_-8px_24px_rgba(15,23,42,0.07)] backdrop-blur md:hidden">
          <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
            {[
              { id: "finance", label: "Wallet", icon: <Wallet size={20} className="text-emerald-600" /> },
              { id: "today", label: "Home", icon: <Home size={20} className="text-sky-600" /> },
              { id: "account", label: "Business", icon: <Store size={20} className="text-violet-600" /> },
              { id: "financeDashboard", label: "Finance", icon: <ChartNoAxesCombined size={20} className="text-amber-600" /> },
              { id: "settings", label: "Settings", icon: <Settings size={20} className="text-rose-600" /> },
            ].map((item) => {
              const isActive =
                (item.id === "today" && activeTab === "today") ||
                (item.id === "account" && activeTab === "account") ||
                (item.id === "financeDashboard" && activeTab === "finance");

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === "settings") navigate("/settings");
                    else if (item.id === "finance") navigate("/wallet-transactions");
                    else if (item.id === "financeDashboard") setActiveTab("finance");
                    else setActiveTab(item.id);
                  }}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-semibold transition active:scale-95 ${isActive
                      ? "bg-teal-50 text-teal-800"
                      : "text-slate-400 hover:bg-slate-50 hover:text-slate-700"
                    }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </main>
  );
}
