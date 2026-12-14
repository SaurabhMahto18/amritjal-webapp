import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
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
  Settings,
  ChevronDown,
  Crown,
  CheckCircle2,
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
  ["lastWeek", "Last week"],
  ["thisMonth", "This month"],
  ["lastMonth", "Last month"],
  ["thisYear", "This year"],
  ["last7", "Last 7 days"],
  ["last15", "Last 15 days"],
  ["last30", "Last 30 days"],
  ["currentFY", "Current financial year"],
  ["previousFY", "Prev financial year"],
  ["allTime", "All time"],
];

const getLocalDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getDateRange = (filter, todayValue) => {
  if (filter === "allTime") {
    return { start: "0000-01-01", end: "9999-12-31" };
  }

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
  } else if (filter === "lastWeek") {
    const daysSinceMonday = (day + 6) % 7;
    end.setDate(today.getDate() - daysSinceMonday - 1);
    start.setDate(end.getDate() - 6);
  } else if (filter === "thisMonth") {
    start.setDate(1);
  } else if (filter === "lastMonth") {
    start.setFullYear(today.getFullYear(), today.getMonth() - 1, 1);
    end.setFullYear(today.getFullYear(), today.getMonth(), 0);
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
  if (filter === "allTime") return true;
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
    ? used > 0
      ? 100
      : 0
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
            <strong className="text-[17px] font-bold leading-none text-[#20223A]">
              {formatNumber(used)}
            </strong>
            <span className="mt-1 text-[9px] font-medium text-slate-500">Records</span>
          </>
        ) : (
          <>
            <span className="max-w-[75px] truncate text-[10px] font-semibold text-slate-700">
              {unlimited ? "Unlimited" : planName}
            </span>
            <strong className="mt-1 text-[12px] font-bold leading-none text-[#20223A]">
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
    <label className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E7E5DE] bg-white px-2 py-1 text-[10px] font-semibold text-slate-600 shadow-2xs transition hover:border-indigo-200">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        className="max-w-[138px] cursor-pointer bg-transparent outline-none"
      >
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
      <ChevronDown size={12} aria-hidden="true" className="text-slate-400" />
    </label>
  );
}

/* =========================================
   REUSABLE COMPONENTS
========================================= */

function Section({ title, subtitle, action, children, className = "" }) {
  return (
    <section
      className={`min-w-0 rounded-[18px] border border-slate-200 bg-white p-4 shadow-sm sm:p-5 ${className}`}
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2 sm:mb-4 sm:gap-3">
        <div>
          <h2 className="text-[14px] font-bold tracking-[-0.02em] text-[#20223A] sm:text-[15px]">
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
  color = "bg-indigo-50 text-indigo-700",
  onClick,
}) {
  const content = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-slate-500 sm:text-xs">{title}</p>
        <p className="mt-1.5 break-words text-base font-bold tracking-tight text-[#20223A] sm:mt-2 sm:text-xl">
          {value}
        </p>
        <p className="mt-1 hidden text-[11px] text-slate-400 sm:block">{subtitle}</p>
      </div>
      <div className={`shrink-0 rounded-2xl p-2.5 sm:p-3 ${color}`}>{icon}</div>
    </div>
  );

  if (!onClick) {
    return (
      <div className="rounded-[18px] border border-slate-200 bg-white p-3.5 shadow-sm sm:rounded-[20px] sm:p-4 lg:p-5">
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full rounded-[22px] border border-slate-200/80 bg-white p-4 text-left shadow-[0_8px_24px_rgba(15,23,42,0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-[0_14px_28px_rgba(15,23,42,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200 sm:rounded-[24px] sm:p-5"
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
      className={`inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition sm:px-5 sm:py-2.5 ${
        active
          ? "bg-[#25294D] text-white shadow-[0_8px_18px_rgba(37,41,77,0.22)]"
          : "text-slate-600 hover:bg-[#F5F4EF] hover:text-[#25294D]"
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
      <div className="mb-3 rounded-2xl bg-slate-100 p-3 text-slate-500">{icon}</div>
      <p className="font-semibold text-slate-800">{title}</p>
      <p className="mt-2 max-w-sm text-xs leading-5 text-slate-500">{description}</p>
    </div>
  );
}

function DataTable({ columns, rows, loading, emptyMessage, mobileColumns, compactMobile = false }) {
  const mobileDisplayColumns = mobileColumns || columns;
  const getCellValue = (row, column) => (column.render ? column.render(row) : row[column.key] ?? "—");

  return (
    <div className="space-y-2">
      <div className={`sm:hidden ${compactMobile ? "space-y-1.5" : "space-y-3"}`}>
        {loading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="animate-pulse rounded-xl border border-[#E7E5DE] p-3">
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
              className={`rounded-2xl border border-[#E7E5DE]/80 bg-white ${compactMobile ? "p-2.5" : "p-3 sm:p-4"}`}
            >
              {mobileDisplayColumns.map((column, columnIndex) => (
                <div
                  key={column.key}
                  className={`flex items-start justify-between gap-2 ${compactMobile ? "py-1" : "py-1.5"} ${
                    columnIndex === 0 ? "border-b border-slate-100 pb-2" : ""
                  }`}
                >
                  <span className="min-w-0 text-[11px] font-medium text-slate-500 sm:text-xs">
                    {column.label}
                  </span>
                  <span
                    className={`min-w-0 max-w-[62%] break-words text-right text-xs text-slate-800 sm:text-sm ${
                      columnIndex === 0 ? "font-semibold" : "font-medium"
                    }`}
                  >
                    {getCellValue(row, column)}
                  </span>
                </div>
              ))}
            </article>
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-[#E7E5DE] px-4 py-8 text-center text-xs text-slate-500">
            {emptyMessage}
          </div>
        )}
      </div>

      <div className="hidden overflow-x-auto rounded-2xl border border-[#E7E5DE] sm:block">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="bg-[#F5F4EF]">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`whitespace-nowrap px-3 py-2.5 text-xs font-medium text-slate-600 ${
                    column.align === "right" ? "text-right" : ""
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
                <tr key={row.id || index} className="transition-colors hover:bg-[#F8F7F3]">
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`px-3 py-2.5 text-xs text-slate-700 ${
                        column.align === "right" ? "text-right" : ""
                      }`}
                    >
                      {getCellValue(row, column)}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="px-4 py-9 text-center text-xs text-slate-500">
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

  const total = categories.reduce((sum, item) => sum + Number(item.totalAmount || 0), 0);

  return (
    <div className="space-y-3.5">
      {categories.map((item, index) => (
        <div key={item.category}>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-800">{item.category}</p>
              <p className="mt-0.5 text-xs text-slate-400">{item.transactionCount} transactions</p>
            </div>
            <p className="shrink-0 text-sm font-semibold text-[#20223A]">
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
  const [quickCreate, setQuickCreate] = useState(null);
  useEffect(() => {
    if (!quickCreate) return undefined;
    const handleEscape = (event) => {
      if (event.key === "Escape") setQuickCreate(null);
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [quickCreate]);

  // Filters for My Business tab
  const [deliveryKindFilter, setDeliveryKindFilter] = useState("all");
  const [deliveryDateFilter, setDeliveryDateFilter] = useState("allTime");
  const [invoiceKindFilter, setInvoiceKindFilter] = useState("all");
  const [invoiceDateFilter, setInvoiceDateFilter] = useState("allTime");
  const [profitDateFilter, setProfitDateFilter] = useState("allTime");
  const [expenseDateFilter, setExpenseDateFilter] = useState("today");
  const [paymentDateFilter, setPaymentDateFilter] = useState("today");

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
      setError(err.message || "Unable to load dashboard information.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = "Dashboard | Amrit Jal";

    let description = document.querySelector('meta[name="description"]');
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
  const allBusinessPayments = summary?.allPayments || payments;

  const filteredDeliveries = useMemo(() => {
    return allBusinessDeliveries.filter((row) => {
      const kindMatch =
        deliveryKindFilter === "all" || getRecordKind(row) === deliveryKindFilter;
      const dateMatch = isWithinDateFilter(
        row.delivery_date || row.date,
        deliveryDateFilter,
        summary?.today
      );
      return kindMatch && dateMatch;
    });
  }, [allBusinessDeliveries, deliveryKindFilter, deliveryDateFilter, summary?.today]);

  const filteredInvoices = useMemo(() => {
    return allBusinessInvoices.filter((row) => {
      const kindMatch =
        invoiceKindFilter === "all" || getRecordKind(row) === invoiceKindFilter;
      const dateMatch = isWithinDateFilter(
        row.invoice_date || row.created_at || row.date,
        invoiceDateFilter,
        summary?.today
      );
      return kindMatch && dateMatch;
    });
  }, [allBusinessInvoices, invoiceKindFilter, invoiceDateFilter, summary?.today]);

  const filteredProfitDeliveries = useMemo(
    () =>
      allBusinessDeliveries.filter((row) =>
        isWithinDateFilter(row.delivery_date || row.date, profitDateFilter, summary?.today)
      ),
    [allBusinessDeliveries, profitDateFilter, summary?.today]
  );

  const filteredProfitExpenses = useMemo(
    () =>
      allBusinessExpenses.filter((row) =>
        isWithinDateFilter(row.expense_date || row.date, profitDateFilter, summary?.today)
      ),
    [allBusinessExpenses, profitDateFilter, summary?.today]
  );

  const filteredDateExpenses = useMemo(
    () =>
      allBusinessExpenses.filter((row) =>
        isWithinDateFilter(row.expense_date || row.date, expenseDateFilter, summary?.today)
      ),
    [allBusinessExpenses, expenseDateFilter, summary?.today]
  );

  const filteredDatePayments = useMemo(
    () =>
      allBusinessPayments.filter((row) =>
        isWithinDateFilter(row.payment_date || row.date, paymentDateFilter, summary?.today)
      ),
    [allBusinessPayments, paymentDateFilter, summary?.today]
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
    const unpaid = invoices.filter((invoice) => Number(invoice.outstandingAmount || 0) > 0);
    const overdue = unpaid.filter(
      (invoice) => invoice.dueDate && invoice.dueDate < summary?.today
    );

    return {
      unpaidCount: unpaid.length,
      overdueAmount: overdue.reduce(
        (total, invoice) => total + Number(invoice.outstandingAmount || 0),
        0
      ),
      notDueAmount: unpaid
        .filter((invoice) => !overdue.includes(invoice))
        .reduce((total, invoice) => total + Number(invoice.outstandingAmount || 0), 0),
    };
  }, [summary]);

  const financeTotals = useMemo(() => {
    return financeTrend.reduce(
      (totals, item) => ({
        earning: totals.earning + Number(item.earning || 0),
        payment: totals.payment + Number(item.payment || 0),
        expense: totals.expense + Number(item.expense || 0),
      }),
      { earning: 0, payment: 0, expense: 0 }
    );
  }, [financeTrend]);

  const netCollection = financeTotals.payment - financeTotals.expense;

  // Derived metrics for My Business
  const totalCustomersCount = Number(summary?.totalCustomers ?? 0);
  const activeCustomersCount = Number(summary?.activeCustomers ?? 0);
  const archivedCustomersCount = Math.max(0, totalCustomersCount - activeCustomersCount);

  const totalPaymentsAmount = useMemo(() => {
    if (summary?.totalPayments != null) return Number(summary.totalPayments) || 0;
    if (financeTotals.payment > 0) return financeTotals.payment;
    return payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  }, [summary, financeTotals.payment, payments]);

  const totalExpensesAmount = useMemo(() => {
    if (summary?.totalExpenses != null) return Number(summary.totalExpenses) || 0;
    if (allBusinessExpenses.length > 0) {
      return allBusinessExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    }
    return financeTotals.expense;
  }, [summary, allBusinessExpenses, financeTotals.expense]);

  const totalEarningsAmount = useMemo(() => {
    if (summary?.totalEarnings != null) return Number(summary.totalEarnings) || 0;
    if (financeTotals.earning > 0) return financeTotals.earning;
    return allBusinessDeliveries.reduce((sum, d) => sum + Number(d.amount || 0), 0);
  }, [summary, financeTotals.earning, allBusinessDeliveries]);

  const filteredProfitEarning = useMemo(() => {
    if (
      profitDateFilter === "allTime" &&
      filteredProfitDeliveries.length === 0 &&
      totalEarningsAmount > 0
    ) {
      return totalEarningsAmount;
    }
    return filteredProfitDeliveries.reduce((total, row) => total + Number(row.amount || 0), 0);
  }, [profitDateFilter, filteredProfitDeliveries, totalEarningsAmount]);

  const filteredProfitExpense = useMemo(() => {
    if (
      profitDateFilter === "allTime" &&
      filteredProfitExpenses.length === 0 &&
      totalExpensesAmount > 0
    ) {
      return totalExpensesAmount;
    }
    return filteredProfitExpenses.reduce((total, row) => total + Number(row.amount || 0), 0);
  }, [profitDateFilter, filteredProfitExpenses, totalExpensesAmount]);

  const filteredExpenseTotal = useMemo(() => {
    if (
      expenseDateFilter === "today" &&
      filteredDateExpenses.length === 0 &&
      summary?.todayExpenses != null
    ) {
      return Number(summary.todayExpenses) || 0;
    }
    if (
      expenseDateFilter === "allTime" &&
      filteredDateExpenses.length === 0 &&
      totalExpensesAmount > 0
    ) {
      return totalExpensesAmount;
    }
    return filteredDateExpenses.reduce((total, row) => total + Number(row.amount || 0), 0);
  }, [expenseDateFilter, filteredDateExpenses, summary?.todayExpenses, totalExpensesAmount]);

  const filteredExpenseCount = filteredDateExpenses.length;

  const filteredPaymentTotal = useMemo(() => {
    if (
      paymentDateFilter === "today" &&
      filteredDatePayments.length === 0 &&
      summary?.todayCollection != null
    ) {
      return Number(summary.todayCollection) || 0;
    }
    if (
      paymentDateFilter === "allTime" &&
      filteredDatePayments.length === 0 &&
      totalPaymentsAmount > 0
    ) {
      return totalPaymentsAmount;
    }
    return filteredDatePayments.reduce((total, row) => total + Number(row.amount || 0), 0);
  }, [paymentDateFilter, filteredDatePayments, summary?.todayCollection, totalPaymentsAmount]);

  const filteredDeliveryCount = filteredDeliveries.length;
  const filteredDeliveryAmount = filteredDeliveries.reduce(
    (total, row) => total + Number(row.amount || 0),
    0
  );
  const filteredDeliveryQty = filteredDeliveries.reduce(
    (total, row) => total + Number(row.quantity || row.delivered_qty || 0),
    0
  );

  const filteredInvoiceTotal = filteredInvoices.reduce(
    (total, row) => total + Number(row.total_amount || row.totalAmount || 0),
    0
  );
  const filteredInvoicePaid = filteredInvoices.reduce(
    (total, row) => total + Number(row.amount_paid || row.paidAmount || 0),
    0
  );
  const filteredInvoiceOutstanding = filteredInvoices.reduce(
    (total, row) =>
      total +
      Math.max(
        0,
        Number(row.total_amount || row.totalAmount || 0) -
          Number(row.amount_paid || row.paidAmount || 0)
      ),
    0
  );

  const activePlanName =
    summary?.subscription?.planName ||
    summary?.subscription?.plan?.name ||
    "Current plan";
  const isPlanUnlimited = Boolean(summary?.subscription?.unlimited);
  const planCustomerLimit =
    summary?.subscription?.limit ?? summary?.subscription?.customerLimit ?? null;
  const planUsedCustomers =
    summary?.subscription?.activeCount ??
    summary?.subscription?.activeCustomerCount ??
    activeCustomersCount;

  const tabs = [
    { id: "today", label: "Today", icon: <CalendarDays size={18} /> },
    { id: "finance", label: "Finance", icon: <ChartNoAxesCombined size={18} /> },
    { id: "account", label: "My Business", icon: <Store size={18} /> },
  ];

  return (
    <main className="min-h-screen w-full overflow-x-clip bg-[#F4F5F8] px-3 pb-28 pt-0 font-sans text-[#20223A] antialiased sm:px-5 sm:py-6 md:pb-24 lg:px-8 xl:px-10">
      <div className="relative mx-auto w-full max-w-[1720px] space-y-5 sm:space-y-6 lg:space-y-8">
        {/* MOBILE DASHBOARD HEADER */}
        <header className="relative -mx-3 -mt-3 mb-2 overflow-hidden rounded-b-[28px] bg-gradient-to-br from-[#171B35] via-[#30366A] to-[#5965D8] px-4 pb-5 pt-4 text-white shadow-[0_20px_50px_rgba(23,27,53,0.22)] md:hidden">
          <div className="pointer-events-none absolute -right-12 -top-16 size-48 rounded-full border-[28px] border-white/[0.08]" />
          <div className="pointer-events-none absolute -bottom-20 left-1/3 size-40 rounded-full bg-[#C6F36A]/[0.10] blur-3xl" />
          <div className="relative flex items-center justify-between gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => window.dispatchEvent(new Event("amrit-jal-open-sidebar"))}
              className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.08] text-white transition active:scale-95"
            >
              <Menu size={20} />
            </button>
            <div className="min-w-0 flex-1 text-center">
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#D9E0FF]/80">
                Amrit Jal Workspace
              </p>
              <h1 className="mt-1 truncate text-[15px] font-bold tracking-tight text-white">
                {summary?.business?.name || "Amrit Jal Business"}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => navigate("/settings")}
              aria-label="Open agency profile"
              title="Agency profile"
              className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.08] text-[#D9E0FF] transition active:scale-95"
            >
              <UserRound size={19} />
            </button>
          </div>
          <div className="relative mt-5 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-medium text-slate-300">Business overview</p>
              <h2 className="mt-0.5 text-[23px] font-bold leading-tight tracking-[-0.04em]">
                {activeTab === "today" ? "Dashboard" : activeTab === "finance" ? "Finance" : "My Business"}
              </h2>
            </div>
            <span className="mb-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-2.5 py-1.5 text-[9px] font-semibold text-emerald-200">
              <span className="size-1.5 rounded-full bg-emerald-300" /> Workspace active
            </span>
          </div>
        </header>

        {/* MOBILE AT-A-GLANCE METRICS */}
        {activeTab === "today" && (
          <section className="grid grid-cols-2 gap-2 md:hidden">
            <button
              type="button"
              onClick={() => navigate("/payments")}
              className="rounded-2xl border border-[#E7E5DE] bg-white p-3.5 text-left shadow-[0_8px_22px_rgba(34,36,68,0.05)]"
            >
              <span className="flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
                <HandCoins size={13} className="text-emerald-600" /> Payment today
              </span>
              <strong className="mt-1.5 block break-all text-[15px] font-bold tracking-tight text-[#20223A]">
                {currency(summary?.todayCollection)}
              </strong>
            </button>
            <button
              type="button"
              onClick={() => navigate("/customers")}
              className="rounded-2xl border border-[#E7E5DE] bg-white p-3.5 text-left shadow-[0_8px_22px_rgba(34,36,68,0.05)]"
            >
              <span className="flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
                <ShieldCheck size={13} className="text-indigo-600" /> Security deposit
              </span>
              <strong className="mt-1.5 block text-[15px] font-bold tracking-tight text-[#20223A]">
                View details
              </strong>
            </button>
            <button
              type="button"
              onClick={() => navigate("/expenses")}
              className="rounded-2xl border border-[#E7E5DE] bg-white p-3.5 text-left shadow-[0_8px_22px_rgba(34,36,68,0.05)]"
            >
              <span className="flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
                <Receipt size={13} className="text-rose-600" /> Expenses today
              </span>
              <strong className="mt-1.5 block break-all text-[15px] font-bold tracking-tight text-[#20223A]">
                {currency(summary?.todayExpenses)}
              </strong>
            </button>
            <button
              type="button"
              onClick={() => navigate("/customers")}
              className="rounded-2xl border border-[#E7E5DE] bg-white p-3.5 text-left shadow-[0_8px_22px_rgba(34,36,68,0.05)]"
            >
              <span className="flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
                <Users size={13} className="text-violet-600" /> Customers
              </span>
              <strong className="mt-1.5 block text-[15px] font-bold tracking-tight text-[#20223A]">
                {formatNumber(summary?.totalCustomers)}
              </strong>
            </button>
          </section>
        )}

        {/* ERROR */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Dashboard could not be loaded</p>
              <p className="mt-1">{error}</p>
              <button type="button" onClick={loadDashboard} className="mt-2 font-semibold underline">
                Try again
              </button>
            </div>
          </div>
        )}

        {/* =====================================
            TODAY TAB (UNCHANGED)
        ===================================== */}
        {activeTab === "today" && (
          <>
            <div className="space-y-4 md:hidden">
              <section className="rounded-[26px] border border-white bg-white px-4 py-4 shadow-[0_14px_38px_rgba(34,36,68,0.07)]">
                <h2 className="mb-4 text-[15px] font-bold text-[#20223A]">Quick Actions</h2>
                <div
                  className="-mx-1 overflow-x-auto overscroll-x-contain px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  style={{ WebkitOverflowScrolling: "touch", scrollBehavior: "smooth" }}
                >
                  <div className="flex w-max gap-4">
                    {[
                      { label: "Delivery", icon: <Truck size={22} />, path: "/deliveries" },
                      { label: "Customer", icon: <UserPlus size={22} />, path: "/customers" },
                      { label: "Payment", icon: <HandCoins size={22} />, path: "/payments" },
                      { label: "Expense", icon: <Receipt size={22} />, path: "/expenses" },
                      { label: "Inventory", icon: <Boxes size={22} />, path: "/jars" },
                      { label: "Product", icon: <Package size={22} />, path: "/products" },
                      { label: "Groups", icon: <Users size={22} />, path: "/groups" },
                      { label: "Event", icon: <CalendarPlus size={22} />, path: "/events" },
                    ].map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => navigate(item.path)}
                        className="flex w-[68px] shrink-0 flex-col items-center gap-1.5 text-center active:scale-95"
                      >
                        <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#EEF0FF] to-[#E2E5FF] text-[#4F46E5] shadow-[0_7px_18px_rgba(8,124,134,0.13)]">
                          {item.icon}
                          <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#4F46E5] text-white shadow">
                            <Plus size={13} />
                          </span>
                        </span>
                        <span className="text-[10px] font-medium leading-3 text-slate-700">
                          {item.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              <section className="rounded-[26px] border border-white bg-white p-3.5 shadow-[0_14px_38px_rgba(34,36,68,0.06)]">
                <div className="grid grid-cols-3 gap-2">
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
                        className="flex min-h-[78px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-100/90 bg-gradient-to-b from-white to-[#F8FBFC] px-1.5 py-3 text-center shadow-[0_5px_14px_rgba(15,35,55,0.045)] transition active:scale-[0.97]"
                      >
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                            item.label.includes("Customer")
                              ? "bg-violet-50 text-violet-700"
                              : item.label.includes("Jar") || item.label.includes("Inventory")
                                ? "bg-amber-50 text-amber-700"
                                : item.label.includes("Product")
                                  ? "bg-indigo-50 text-indigo-700"
                                  : item.label.includes("Deliver") || item.label.includes("Route")
                                    ? "bg-blue-50 text-blue-700"
                                    : item.label.includes("Payment") || item.label.includes("Wallet")
                                      ? "bg-emerald-50 text-emerald-700"
                                      : item.label.includes("Expense") || item.label.includes("Invoice")
                                        ? "bg-rose-50 text-rose-700"
                                        : item.label.includes("Event")
                                          ? "bg-fuchsia-50 text-fuchsia-700"
                                          : "bg-indigo-50 text-indigo-700"
                          }`}
                        >
                          <Icon size={20} strokeWidth={1.9} />
                        </span>
                        <span className="break-words text-[9px] font-semibold leading-3 text-slate-700">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            <div className="hidden space-y-6 md:block">
             

              <section className="rounded-[20px] border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[13px] font-bold text-[#20223A]">Quick actions</h3>
                    <p className="mt-0.5 text-[10px] text-slate-500">Frequently used tasks</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
                  {[
                    { label: "New delivery", icon: Truck, path: "/deliveries", tone: "bg-cyan-50 text-cyan-700" },
                    { label: "Add customer", icon: UserPlus, path: "/customers", tone: "bg-violet-50 text-violet-700" },
                    { label: "Record payment", icon: HandCoins, path: "/payments", tone: "bg-emerald-50 text-emerald-700" },
                    { label: "Add expense", icon: Receipt, path: "/expenses", tone: "bg-rose-50 text-rose-700" },
                    { label: "Manage jars", icon: Boxes, path: "/jars", tone: "bg-amber-50 text-amber-700" },
                    { label: "Create event", icon: CalendarPlus, path: "/events", tone: "bg-fuchsia-50 text-fuchsia-700" },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.path}
                        type="button"
                        onClick={() =>
                          setQuickCreate({
                            ...item,
                            description: `Open the ${item.label.toLowerCase()} form to add a new record.`,
                            icon: item.icon,
                          })
                        }
                        className="flex min-h-[58px] items-center gap-2.5 rounded-xl border border-slate-200 bg-[#FCFCFE] px-3 py-2 text-left transition hover:border-indigo-200 hover:bg-indigo-50/50"
                      >
                        <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${item.tone}`}>
                          <Icon size={16} />
                        </span>
                        <span className="text-[10px] font-semibold leading-4 text-slate-700">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
                  <span className="rounded-lg bg-indigo-50 p-2 text-indigo-700">
                    <Plus size={15} />
                  </span>
                </div>
                
              </section>

              <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                <SummaryCard
                  title="Collected today"
                  value={currency(summary?.todayCollection)}
                  subtitle={`${summary?.todayPaymentCount ?? 0} payments received`}
                  icon={<HandCoins size={21} />}
                  color="bg-emerald-50 text-emerald-700"
                  onClick={() => navigate("/payments")}
                />
                <SummaryCard
                  title="Security deposit"
                  value="View details"
                  subtitle="Review customer security deposits"
                  icon={<ShieldCheck size={21} />}
                  color="bg-indigo-50 text-indigo-700"
                  onClick={() => navigate("/customers")}
                />
                <SummaryCard
                  title="Expenses today"
                  value={currency(summary?.todayExpenses)}
                  subtitle={`${summary?.todayExpenseCount ?? 0} expenses recorded`}
                  icon={<Receipt size={21} />}
                  color="bg-rose-50 text-rose-700"
                  onClick={() => navigate("/expenses")}
                />
                <SummaryCard
                  title="Outstanding balance"
                  value={currency(summary?.outstandingBalance)}
                  subtitle="Customer dues across accounts"
                  icon={<Wallet size={21} />}
                  color="bg-amber-50 text-amber-700"
                  onClick={() => navigate("/ledger")}
                />
              </section>

              <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_360px]">
                <div className="min-w-0 space-y-5">
                  <Section
                    title="Invoice & collection health"
                    subtitle="A clear view of paid, overdue and upcoming invoice amounts"
                    action={
                      <button
                        type="button"
                        onClick={() => navigate("/invoices")}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50"
                      >
                        Open invoices <ArrowRight size={14} />
                      </button>
                    }
                  >
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center">
                      <div className="rounded-2xl bg-[#F7F8FC] p-5">
                        <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-slate-400">
                          Total outstanding
                        </p>
                        <p className="mt-2 text-[30px] font-bold leading-none tracking-[-0.045em] text-[#20223A]">
                          {currency(invoiceSummary.outstanding)}
                        </p>
                        <p className="mt-2 text-[11px] text-slate-500">
                          {invoiceStats.unpaidCount} unpaid invoices in recent records
                        </p>
                        <div className="mt-5">
                          <div className="mb-2 flex items-center justify-between text-[10px] font-medium text-slate-500">
                            <span>Paid {currency(invoiceSummary.totalPaid)}</span>
                            <span>Total {currency(invoiceSummary.totalAmount)}</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-200">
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
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="flex min-h-[126px] flex-col justify-between rounded-2xl border border-rose-100 bg-rose-50/70 p-4">
                          <p className="flex items-center gap-2 text-[11px] font-semibold text-rose-700">
                            <span className="size-2 rounded-full bg-rose-500" /> Overdue invoices
                          </p>
                          <div>
                            <p className="text-xl font-bold tracking-tight text-rose-800">
                              {currency(invoiceStats.overdueAmount)}
                            </p>
                            <p className="mt-1 text-[10px] text-rose-600">Past their due date</p>
                          </div>
                        </div>
                        <div className="flex min-h-[126px] flex-col justify-between rounded-2xl border border-amber-100 bg-amber-50/70 p-4">
                          <p className="flex items-center gap-2 text-[11px] font-semibold text-amber-700">
                            <span className="size-2 rounded-full bg-amber-500" /> Not due yet
                          </p>
                          <div>
                            <p className="text-xl font-bold tracking-tight text-amber-800">
                              {currency(invoiceStats.notDueAmount)}
                            </p>
                            <p className="mt-1 text-[10px] text-amber-600">Within payment terms</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Section>

                  <Section
                    title="Today's delivery register"
                    subtitle={`Latest delivery records · ${formatDate(summary?.today)}`}
                    action={
                      <button
                        type="button"
                        onClick={() => navigate("/deliveries")}
                        className="text-[11px] font-bold text-indigo-700 hover:text-indigo-900"
                      >
                        View all deliveries <ArrowRight className="ml-1 inline" size={13} />
                      </button>
                    }
                  >
                    <DataTable
                      loading={loading}
                      rows={deliveries}
                      emptyMessage="No deliveries recorded today."
                      columns={[
                        { key: "customerName", label: "Customer" },
                        {
                          key: "quantity",
                          label: "Quantity",
                          align: "right",
                          render: (row) => `${formatNumber(row.quantity)} jars`,
                        },
                        {
                          key: "date",
                          label: "Delivery date",
                          render: (row) => formatDate(row.date),
                        },
                        {
                          key: "amount",
                          label: "Value",
                          align: "right",
                          render: (row) => currency(row.amount),
                        },
                      ]}
                    />
                  </Section>
                </div>

                <aside className="min-w-0 space-y-4 xl:sticky xl:top-24 xl:self-start">
                  

                  <Section
                    title="Today's agenda"
                    subtitle={`${events.length} events scheduled`}
                    action={
                      <span className="flex size-9 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                        <CalendarDays size={17} />
                      </span>
                    }
                  >
                    {events.length ? (
                      <div className="space-y-2">
                        {events.map((event) => (
                          <div
                            key={event.id}
                            className="rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                          >
                            <p className="text-xs font-bold text-slate-800">{event.title}</p>
                            {(event.startTime || event.endTime) && (
                              <p className="mt-2 flex items-center gap-2 text-[10px] text-slate-500">
                                <Clock size={12} />
                                {formatTime(event.startTime)}
                                {event.endTime ? ` – ${formatTime(event.endTime)}` : ""}
                              </p>
                            )}
                            {event.location && (
                              <p className="mt-1 text-[10px] text-slate-500">{event.location}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <InfoPlaceholder
                        icon={<CalendarDays size={21} />}
                        title="Nothing scheduled today"
                        description="Events you schedule will appear here."
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => navigate("/events")}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2.5 text-[11px] font-bold text-violet-700 transition hover:bg-violet-100"
                    >
                      Manage events <ArrowRight size={13} />
                    </button>
                  </Section>

                  <button
                    type="button"
                    onClick={() => navigate("/customers")}
                    className="flex w-full items-center justify-between gap-3 rounded-[22px] border border-orange-100 bg-orange-50/70 p-4 text-left transition hover:border-orange-200 hover:bg-orange-50"
                  >
                    <span className="min-w-0">
                      <span className="block text-[9px] font-bold uppercase tracking-[0.15em] text-orange-700">
                        Customer ledger
                      </span>
                      <strong className="mt-1 block text-xs font-bold text-slate-800">
                        Review security deposits
                      </strong>
                      <span className="mt-1 block text-[10px] leading-4 text-slate-500">
                        Open customer records for deposit details.
                      </span>
                    </span>
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-orange-700">
                      <CreditCard size={18} />
                    </span>
                  </button>
                </aside>
              </section>

              <section className="space-y-3">
                <div className="flex flex-wrap items-end justify-between gap-2 px-1">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-700">
                      Operations overview
                    </p>
                    <h3 className="mt-1 text-lg font-bold tracking-tight text-[#20223A]">
                      Keep the business moving
                    </h3>
                  </div>
                  <span className="text-[10px] font-medium text-slate-400">
                    Operational modules
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                  <Section
                    title="Expected product deliveries"
                    subtitle="Planned quantities by customer group"
                  >
                    <InfoPlaceholder
                      icon={<CalendarClock size={22} />}
                      title="Schedule data unavailable"
                      description="Expected quantities will appear when recurring delivery schedules are connected."
                    />
                  </Section>
                  <Section
                    title="Inventory watch"
                    subtitle="Stock levels and product availability"
                    action={
                      <button
                        type="button"
                        onClick={() => navigate("/products")}
                        className="text-[10px] font-bold text-indigo-700"
                      >
                        Manage <ArrowRight className="ml-1 inline" size={12} />
                      </button>
                    }
                  >
                    <InfoPlaceholder
                      icon={<Package size={22} />}
                      title="Stock tracking not connected"
                      description="Current stock and low-stock thresholds are not included in the available dashboard data."
                    />
                  </Section>
                  <Section
                    title="Team performance"
                    subtitle={`Employee activity · ${formatDate(summary?.today)}`}
                  >
                    <InfoPlaceholder
                      icon={<Users size={22} />}
                      title="Employee report unavailable"
                      description="Employee-linked deliveries and collections are not available in the current summary."
                    />
                  </Section>
                </div>
              </section>

              <Section
                title="Recent payment activity"
                subtitle="Today's latest customer collections"
                action={
                  <button
                    type="button"
                    onClick={() => navigate("/payments")}
                    className="text-[10px] font-bold text-indigo-700"
                  >
                    View all payments <ArrowRight className="ml-1 inline" size={12} />
                  </button>
                }
              >
                {payments.length ? (
                  <div className="grid grid-cols-1 divide-y divide-slate-100 md:grid-cols-2 md:gap-x-8 md:divide-y-0">
                    {payments.map((row) => (
                      <div
                        key={row.id}
                        className="flex items-center justify-between gap-3 border-b border-slate-100 py-3 last:border-0"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                            <ArrowDownLeft size={17} />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-800">
                              {row.customerName}
                            </p>
                            <p className="mt-1 text-[10px] text-slate-500">
                              {row.method || "Payment"} · {formatDate(row.date)}
                            </p>
                          </div>
                        </div>
                        <p className="shrink-0 text-xs font-bold text-emerald-700">
                          +{currency(row.amount)}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <InfoPlaceholder
                    icon={<Wallet size={22} />}
                    title="No payments today"
                    description="New customer collections will appear here."
                  />
                )}
              </Section>
            </div>
          </>
        )}

        {/* =====================================
            FINANCE TAB (UNCHANGED)
        ===================================== */}
        {activeTab === "finance" && (
          <>
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between gap-2 px-3 pt-3 sm:px-4 sm:pt-4">
                <div>
                  <h2 className="text-sm font-semibold tracking-tight text-slate-800">
                    Financial overview
                  </h2>
                  <p className="mt-0.5 text-[10px] text-slate-400 sm:hidden">
                    Your business at a glance
                  </p>
                </div>
                <span className="hidden text-[10px] text-slate-400 sm:inline">
                  All recorded activity
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1 px-2.5 pb-2.5 pt-2 sm:hidden">
                {[
                  { label: "Earning", value: financeTotals.earning, icon: <TrendingUp size={13} />, route: "/deliveries", tone: "border-sky-100 bg-sky-50/70", iconTone: "bg-sky-100 text-sky-700" },
                  { label: "Expense", value: financeTotals.expense, icon: <TrendingDown size={13} />, route: "/expenses", tone: "border-rose-100 bg-rose-50/70", iconTone: "bg-rose-100 text-rose-700" },
                  { label: "Payment", value: financeTotals.payment, icon: <HandCoins size={13} />, route: "/payments", tone: "border-emerald-100 bg-emerald-50/70", iconTone: "bg-emerald-100 text-emerald-700" },
                  { label: "Net collection", value: netCollection, icon: <Wallet size={13} />, route: "/payments", tone: "border-violet-100 bg-violet-50/70", iconTone: "bg-violet-100 text-violet-700" },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => navigate(item.route)}
                    className={`min-w-0 overflow-hidden rounded-lg border p-1.5 text-left transition active:scale-[0.98] ${item.tone}`}
                  >
                    <span className="flex min-w-0 items-center justify-between gap-0.5">
                      <span className="min-w-0 truncate text-[8px] font-semibold leading-tight text-slate-600">
                        {item.label}
                      </span>
                      <span className={`flex size-[18px] shrink-0 items-center justify-center rounded-md ${item.iconTone}`}>
                        {item.icon}
                      </span>
                    </span>
                    <strong className="mt-1 block truncate text-[10px] font-bold tracking-tight text-slate-900 tabular-nums">
                      {currency(item.value)}
                    </strong>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => navigate("/customers")}
                  className="col-span-4 flex min-w-0 items-center justify-between gap-3 rounded-lg border border-amber-100 bg-amber-50/70 px-2.5 py-2 text-left transition active:scale-[0.99]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                      <CreditCard size={14} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[10px] font-semibold text-slate-600">
                        Outstanding due
                      </span>
                      <span className="block truncate text-[9px] text-slate-500">
                        Customer balance
                      </span>
                    </span>
                  </span>
                  <strong className="shrink-0 text-sm font-bold tabular-nums text-slate-900">
                    {currency(Number(summary?.outstandingBalance) || 0)}
                  </strong>
                </button>
              </div>

              <div className="hidden grid-cols-2 gap-2 px-3 pb-3 pt-2 sm:grid sm:grid-cols-3 sm:px-4 xl:grid-cols-5">
                {[
                  { label: "Earning", value: financeTotals.earning, detail: "Delivery value", icon: <TrendingUp size={16} />, route: "/deliveries" },
                  { label: "Expense", value: financeTotals.expense, detail: "Recorded expenses", icon: <TrendingDown size={16} />, route: "/expenses" },
                  { label: "Payment", value: financeTotals.payment, detail: "Customer collections", icon: <HandCoins size={16} />, route: "/payments" },
                  { label: "Net collection", value: netCollection, detail: "Payment − expense", icon: <Wallet size={16} />, route: "/payments" },
                  { label: "Outstanding due", value: Number(summary?.outstandingBalance) || 0, detail: "Customer balance", icon: <CreditCard size={16} />, route: "/customers" },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => navigate(item.route)}
                    className="group min-w-0 rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[11px] font-medium text-slate-500">
                        {item.label}
                      </span>
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                        {item.icon}
                      </span>
                    </span>
                    <strong className="mt-2 block truncate text-base font-semibold tracking-tight text-slate-900 tabular-nums sm:text-lg">
                      {currency(item.value)}
                    </strong>
                    <span className="mt-0.5 block truncate text-[10px] text-slate-400">
                      {item.detail}
                    </span>
                  </button>
                ))}
              </div>

              <div className="border-t border-slate-200">
                <BusinessTrendChart data={summary?.financeTrend} />
              </div>
            </section>

            <section className="grid grid-cols-1 gap-3.5 xl:grid-cols-2">
              <Section
                title="Expenses by Category"
                subtitle="Recorded expense distribution"
                action={
                  <button
                    type="button"
                    onClick={() => navigate("/expenses")}
                    className="text-xs font-semibold text-slate-700 hover:text-slate-950"
                  >
                    View expenses <ArrowRight className="ml-1 inline" size={12} />
                  </button>
                }
              >
                <ExpenseCategoryList categories={summary?.expensesByCategory || []} />
              </Section>

              <Section
                title="Top Selling Products"
                subtitle="Based on net delivered quantity and value"
                action={
                  <button
                    type="button"
                    onClick={() => navigate("/products")}
                    className="text-xs font-semibold text-slate-700 hover:text-slate-950"
                  >
                    View products <ArrowRight className="ml-1 inline" size={12} />
                  </button>
                }
              >
                {summary?.topSellingProducts?.length ? (
                  <div className="space-y-3">
                    {summary.topSellingProducts.map((product, index) => (
                      <div
                        key={product.productId}
                        className="flex items-center justify-between gap-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-600">
                            {index + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-800">
                              {product.productName}
                            </p>
                            <p className="mt-0.5 text-[10px] text-slate-400">
                              Net quantity: {formatNumber(product.netQuantity)} {product.unit}
                            </p>
                          </div>
                        </div>
                        <p className="shrink-0 text-xs font-semibold text-slate-800">
                          {currency(product.netSales)}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <InfoPlaceholder
                    icon={<Package size={22} />}
                    title="No product sales data"
                    description="Product-wise sales will appear after delivery items are recorded."
                  />
                )}
              </Section>
            </section>

            <Section
              title="Today's Payment History"
              subtitle="Customer collections recorded today"
              action={
                <button
                  type="button"
                  onClick={() => navigate("/payments")}
                  className="text-xs font-semibold text-slate-700 hover:text-slate-950"
                >
                  View all <ArrowRight className="ml-1 inline" size={12} />
                </button>
              }
            >
              <DataTable
                loading={loading}
                rows={payments}
                emptyMessage="No payments recorded today."
                columns={[
                  { key: "customerName", label: "Customer Name" },
                  { key: "date", label: "Payment Date", render: (row) => formatDate(row.date) },
                  { key: "method", label: "Payment Method" },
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
            MY BUSINESS (ACCOUNT) TAB
            Audited, deduplicated, with all mobile features + filters
        ===================================== */}
        {activeTab === "account" && (
          <div className="space-y-4 sm:space-y-5">
            {/* 01 · HERO WORKSPACE & CUSTOMER COUNTS (Single source of customer counts) */}
            <section className="overflow-hidden rounded-[26px] bg-gradient-to-br from-[#171B35] via-[#30366A] to-[#5965D8] p-4 text-white shadow-[0_14px_34px_rgba(11,33,52,0.18)] sm:p-6">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="min-w-0">
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#D9E0FF]/80">
                    Business workspace
                  </p>
                  <h2 className="mt-1 truncate text-[19px] font-bold tracking-tight sm:text-2xl">
                    {summary?.business?.name || "My Business"}
                  </h2>
                  <p className="mt-1 text-[11px] text-slate-200/85 sm:text-xs">
                    Your business activity, plan usage, payments, expenses, profit & dues at a glance
                  </p>
                </div>

                <div className="flex items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => navigate("/customers")}
                    className="rounded-xl border border-white/10 bg-white/10 px-3.5 py-2.5 text-left transition hover:bg-white/15"
                  >
                    <span className="flex items-center gap-1.5 text-[10px] text-[#D9E0FF]">
                      <CheckCircle2 size={12} className="text-emerald-300" /> Active / Total
                    </span>
                    <strong className="mt-0.5 block text-[16px] font-bold sm:text-lg">
                      {formatNumber(activeCustomersCount)}{" "}
                      <span className="text-xs font-normal text-indigo-200">
                        / {formatNumber(totalCustomersCount)}
                      </span>
                    </strong>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate("/subscription")}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3.5 py-2.5 text-[11px] font-bold text-[#20223A] transition hover:bg-indigo-50 active:scale-95"
                  >
                    <Crown size={14} className="text-amber-600" /> {activePlanName}
                  </button>
                </div>
              </div>
            </section>

            {/* 02 · PLAN USAGE + WALLET/APP/WEB + BUSINESS ACTIVITY (Single clean row) */}
            <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
              {/* Plan & Account Usage */}
              <section className="rounded-[20px] border border-[#E7E5DE] bg-white p-3.5 shadow-[0_10px_28px_rgba(34,36,68,0.055)] sm:p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[13px] font-bold text-[#20223A]">Plan & account usage</h3>
                    <p className="mt-0.5 text-[10px] text-slate-500">Current subscription overview</p>
                  </div>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold text-indigo-800">
                    {activePlanName}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="flex min-w-0 items-center gap-2.5 rounded-xl bg-[#F8F7F3] p-2.5">
                    <MobileUsageRing
                      value={planUsedCustomers}
                      limit={planCustomerLimit}
                      planName={activePlanName}
                      unlimited={isPlanUnlimited}
                      size={70}
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-slate-800">Customers</p>
                      <p className="mt-0.5 text-[10px] leading-4 text-slate-500">
                        {formatNumber(activeCustomersCount)} active of {formatNumber(totalCustomersCount)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/customers")}
                    className="flex min-w-0 flex-col justify-between rounded-xl bg-[#F8F7F3] p-3 text-left transition hover:bg-indigo-50/50 active:scale-[0.98]"
                  >
                    <span className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-700">
                      <ShieldCheck size={14} className="text-indigo-700" /> Security deposit
                    </span>
                    <strong className="text-[13px] text-slate-600">
                      {summary?.securityDeposit != null
                        ? currency(summary.securityDeposit)
                        : "Not linked"}
                    </strong>
                    <span className="text-[9px] font-semibold text-indigo-800">
                      Customer records <ArrowRight size={11} className="inline" />
                    </span>
                  </button>
                </div>
              </section>

              {/* Wallet Balance + App/Web Plan */}
              <section className="flex flex-col justify-between gap-2.5 rounded-[20px] border border-[#E7E5DE] bg-white p-3.5 shadow-[0_10px_28px_rgba(34,36,68,0.055)] sm:p-4">
                <button
                  type="button"
                  onClick={() => navigate("/wallet-transactions")}
                  className="flex w-full items-center justify-between rounded-xl border border-indigo-100 bg-gradient-to-r from-[#EEF0FF] to-[#F7F7FF] p-3 text-left transition hover:border-indigo-200 active:scale-[0.99]"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-800 shadow-2xs">
                      <Wallet size={19} />
                    </span>
                    <span>
                      <span className="block text-[10px] font-medium text-slate-500">
                        Wallet balance
                      </span>
                      <strong className="mt-0.5 block text-[16px] text-[#20223A]">
                        {summary?.walletBalance == null
                          ? "Not linked"
                          : currency(summary.walletBalance)}
                      </strong>
                    </span>
                  </span>
                  <span className="shrink-0 text-[10px] font-bold text-indigo-800">
                    Transactions <ArrowRight size={13} className="ml-1 inline" />
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/40 px-3 py-2.5">
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#20223A]">
                      <Smartphone size={14} className="text-indigo-700" /> App Plan
                    </span>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-semibold text-amber-800">
                      Not configured
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50/40 px-3 py-2.5">
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#20223A]">
                      <Globe size={14} className="text-blue-700" /> Web Plan
                    </span>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-semibold text-amber-800">
                      Not configured
                    </span>
                  </div>
                </div>
              </section>

              {/* Business Activity */}
              <section className="flex flex-col justify-between rounded-[20px] border border-[#E7E5DE] bg-white p-3.5 shadow-[0_10px_28px_rgba(34,36,68,0.055)] sm:p-4">
                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <div>
                      <h3 className="text-[13px] font-bold text-[#20223A]">Business activity</h3>
                      <p className="mt-0.5 text-[10px] text-slate-500">Events and customer status</p>
                    </div>
                    <CalendarDays size={17} className="text-indigo-700" />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-[#F8F7F3] p-2.5">
                      <span className="text-[9px] text-slate-500">Today events</span>
                      <strong className="mt-1 block text-[16px] text-[#20223A]">
                        {events.length}
                      </strong>
                    </div>
                    <div className="rounded-xl bg-[#F8F7F3] p-2.5">
                      <span className="text-[9px] text-slate-500">Upcoming · 7d</span>
                      <strong className="mt-1 block text-[16px] text-[#20223A]">—</strong>
                    </div>
                    <div className="rounded-xl bg-[#F8F7F3] p-2.5">
                      <span className="text-[9px] text-slate-500">Archived</span>
                      <strong className="mt-1 block text-[16px] text-[#20223A]">
                        {formatNumber(archivedCustomersCount)}
                      </strong>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/events")}
                  className="mt-2.5 flex w-full items-center justify-between rounded-lg px-1 py-1 text-[10px] font-semibold text-indigo-800 hover:underline"
                >
                  Manage events <ArrowRight size={13} />
                </button>
              </section>
            </div>

            {/* 03 · FINANCE SNAPSHOT (Payments, Profit & Loss, Invoices & Dues, Expenses — all with filters) */}
            <section className="rounded-[22px] border border-[#E7E5DE] bg-white p-4 shadow-[0_10px_28px_rgba(34,36,68,0.055)] sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-[14px] font-bold text-[#20223A] sm:text-[15px]">
                    Finance snapshot
                  </h3>
                  <p className="mt-0.5 text-[10px] text-slate-500 sm:text-xs">
                    Payments, profit & loss, invoices, dues & expenses with date/type filters
                  </p>
                </div>
                <ChartNoAxesCombined size={18} className="text-indigo-700" />
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {/* Payments (Filterable) */}
                <div className="flex flex-col justify-between rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3.5 sm:p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-900">
                        <HandCoins size={15} className="text-emerald-700" /> Payments received
                      </span>
                      <MobileFilterSelect
                        label="Payment date range"
                        value={paymentDateFilter}
                        onChange={setPaymentDateFilter}
                        options={DATE_FILTER_OPTIONS}
                      />
                    </div>
                    <strong className="mt-2.5 block text-[20px] font-bold text-emerald-950 tabular-nums">
                      {currency(filteredPaymentTotal)}
                    </strong>
                    <p className="mt-0.5 text-[10px] text-emerald-800/80">
                      {DATE_FILTER_OPTIONS.find(([key]) => key === paymentDateFilter)?.[1]} · Total
                      payments: {currency(totalPaymentsAmount)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/payments")}
                    className="mt-3 flex w-full items-center justify-between border-t border-emerald-200/70 pt-2.5 text-[11px] font-bold text-emerald-800 hover:text-emerald-950"
                  >
                    View all payments <ArrowRight size={13} />
                  </button>
                </div>

                {/* Profit & Loss (Filterable: Last 7 days, Last week, Last month, Last FY, etc.) */}
                <div className="flex flex-col justify-between rounded-2xl bg-[#F8F7F3] p-3.5 sm:p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-800">Profit & loss</span>
                      <MobileFilterSelect
                        label="Profit and loss date range"
                        value={profitDateFilter}
                        onChange={setProfitDateFilter}
                        options={DATE_FILTER_OPTIONS}
                      />
                    </div>
                    <strong
                      className={`mt-2 block text-[20px] font-bold tabular-nums ${
                        filteredProfitEarning - filteredProfitExpense >= 0
                          ? "text-[#20223A]"
                          : "text-rose-700"
                      }`}
                    >
                      {currency(filteredProfitEarning - filteredProfitExpense)}
                    </strong>
                    <p className="text-[10px] text-slate-500">
                      Net cash movement ·{" "}
                      {DATE_FILTER_OPTIONS.find(([key]) => key === profitDateFilter)?.[1]}
                    </p>
                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      <div className="rounded-xl bg-emerald-50 p-2.5">
                        <span className="text-[9px] font-medium text-emerald-700">Earning</span>
                        <strong className="mt-0.5 block text-[12px] font-bold text-emerald-900 tabular-nums">
                          {currency(filteredProfitEarning)}
                        </strong>
                      </div>
                      <div className="rounded-xl bg-rose-50 p-2.5">
                        <span className="text-[9px] font-medium text-rose-700">Expense</span>
                        <strong className="mt-0.5 block text-[12px] font-bold text-rose-900 tabular-nums">
                          {currency(filteredProfitExpense)}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Invoices & Dues (Filterable by Kind + Date) */}
                <div className="flex flex-col justify-between rounded-2xl bg-[#F8F7F3] p-3.5 sm:p-4">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-800">Invoices & dues</span>
                      <div className="flex items-center gap-1.5">
                        <MobileFilterSelect
                          label="Filter invoices type"
                          value={invoiceKindFilter}
                          onChange={setInvoiceKindFilter}
                          options={[
                            ["all", "All"],
                            ["event", "Event"],
                            ["regular", "Regular"],
                          ]}
                        />
                        <MobileFilterSelect
                          label="Filter invoices date"
                          value={invoiceDateFilter}
                          onChange={setInvoiceDateFilter}
                          options={DATE_FILTER_OPTIONS}
                        />
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      <div>
                        <strong className="block text-[15px] font-bold text-[#20223A]">
                          {formatNumber(filteredInvoices.length || invoiceSummary.totalInvoices)}
                        </strong>
                        <span className="text-[9px] text-slate-500">Invoices</span>
                      </div>
                      <div>
                        <strong className="block truncate text-[14px] font-bold text-[#20223A] tabular-nums">
                          {currency(filteredInvoiceTotal || invoiceSummary.totalAmount)}
                        </strong>
                        <span className="text-[9px] text-slate-500">Invoice value</span>
                      </div>
                      <div className="text-right">
                        <strong className="block truncate text-[14px] font-bold text-emerald-700 tabular-nums">
                          {currency(filteredInvoicePaid || invoiceSummary.totalPaid)}
                        </strong>
                        <span className="text-[9px] text-slate-500">Paid</span>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-[10px]">
                      <span className="text-slate-500">Outstanding due</span>
                      <strong className="text-rose-700 tabular-nums">
                        {currency(filteredInvoiceOutstanding || summary?.outstandingBalance || 0)}
                      </strong>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-rose-500 transition-all"
                        style={{
                          width: `${safePercent(
                            filteredInvoiceOutstanding || summary?.outstandingBalance || 0,
                            filteredInvoiceTotal || invoiceSummary.totalAmount || 1
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/invoices")}
                    className="mt-3 flex w-full items-center justify-between border-t border-slate-200/80 pt-2.5 text-[11px] font-bold text-indigo-800 hover:text-indigo-950"
                  >
                    Open invoices <ArrowRight size={13} />
                  </button>
                </div>

                {/* Expenses (Filterable by Date + Ring) */}
                <div className="flex flex-col justify-between rounded-2xl bg-[#F8F7F3] p-3.5 sm:p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-800">Expenses</span>
                      <MobileFilterSelect
                        label="Expense date range"
                        value={expenseDateFilter}
                        onChange={setExpenseDateFilter}
                        options={DATE_FILTER_OPTIONS}
                      />
                    </div>
                    <div className="mt-3 flex items-center gap-3.5">
                      <MobileUsageRing
                        value={filteredExpenseCount}
                        label="Expenses"
                        recordMode
                        color="green"
                        size={72}
                      />
                      <div className="min-w-0">
                        <strong className="block truncate text-[18px] font-bold text-[#20223A] tabular-nums">
                          {currency(filteredExpenseTotal)}
                        </strong>
                        <p className="mt-0.5 text-[10px] text-slate-500">
                          {formatNumber(filteredExpenseCount)} records ·{" "}
                          {DATE_FILTER_OPTIONS.find(([key]) => key === expenseDateFilter)?.[1]}
                        </p>
                        <p className="mt-0.5 text-[9px] text-slate-400">
                          Total expenses: {currency(totalExpensesAmount)}
                        </p>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/expenses")}
                    className="mt-3 flex w-full items-center justify-between border-t border-slate-200/80 pt-2.5 text-[11px] font-bold text-indigo-800 hover:text-indigo-950"
                  >
                    View expenses <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            </section>

            {/* 04 · DELIVERY & INVENTORY (Deliveries with Kind + Date Filter, Unbalanced Jars, Low Stock) */}
            <section className="rounded-[22px] border border-[#E7E5DE] bg-white p-4 shadow-[0_10px_28px_rgba(34,36,68,0.055)] sm:p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-[14px] font-bold text-[#20223A] sm:text-[15px]">
                    Delivery & inventory
                  </h3>
                  <p className="mt-0.5 text-[10px] text-slate-500 sm:text-xs">
                    Operational status, jar balance & low stock alerts
                  </p>
                </div>
                <Package size={18} className="text-indigo-700" />
              </div>

              <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
                <div className="flex flex-col justify-between rounded-2xl bg-[#F8F7F3] p-3.5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-700">
                        Product deliveries
                      </span>
                      <div className="flex items-center gap-1.5">
                        <MobileFilterSelect
                          label="Filter product deliveries type"
                          value={deliveryKindFilter}
                          onChange={setDeliveryKindFilter}
                          options={[
                            ["all", "All"],
                            ["event", "Event"],
                            ["regular", "Regular"],
                          ]}
                        />
                        <MobileFilterSelect
                          label="Filter product deliveries date"
                          value={deliveryDateFilter}
                          onChange={setDeliveryDateFilter}
                          options={DATE_FILTER_OPTIONS}
                        />
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <MobileUsageRing
                        value={filteredDeliveryCount}
                        label="Product deliveries"
                        recordMode
                        color="green"
                        size={76}
                      />
                      <div>
                        <strong className="block text-[19px] font-bold text-[#20223A]">
                          {formatNumber(filteredDeliveryCount)}
                        </strong>
                        <p className="text-[10px] text-slate-500">
                          {deliveryKindFilter === "all" ? "Total" : deliveryKindFilter} delivery
                          records
                        </p>
                        <p className="mt-0.5 text-[10px] font-semibold text-emerald-700">
                          {formatNumber(filteredDeliveryQty)} jars ·{" "}
                          {currency(filteredDeliveryAmount)}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-4 rounded-xl bg-[#EEF0FF] px-1 py-2 text-center text-[8px] font-semibold text-[#4F46E5]">
                      <span>Products</span>
                      <span>Delivered</span>
                      <span>Received</span>
                      <span>Income</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/deliveries")}
                    className="mt-3 flex w-full items-center justify-between border-t border-slate-200/80 pt-2.5 text-[11px] font-bold text-indigo-800"
                  >
                    View deliveries <ArrowRight size={13} />
                  </button>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-amber-100 bg-amber-50/70 p-3.5">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-800">Unbalanced jars</span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[9px] font-semibold text-amber-700">
                        Inventory
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 border-b border-amber-200/60 pb-1.5 text-[10px] font-semibold text-slate-600">
                      <span>Products</span>
                      <span className="text-right">Unbalanced jars</span>
                    </div>
                    <p className="mt-3 text-[10px] leading-4 text-slate-600">
                      Jar-wise balance data is not connected.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/jars")}
                    className="mt-3 flex w-full items-center justify-between border-t border-amber-200/60 pt-2.5 text-[11px] font-bold text-amber-800"
                  >
                    Manage jars <ArrowRight size={13} />
                  </button>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-rose-100 bg-rose-50/60 p-3.5">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-800">
                        Low stock products
                      </span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[9px] font-semibold text-rose-700">
                        Stock alert
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-5 border-b border-rose-200/60 pb-1.5 text-center text-[9px] font-semibold text-slate-600">
                      <span>Product</span>
                      <span>Alert</span>
                      <span>Current</span>
                      <span>DLVD</span>
                      <span>AVL</span>
                    </div>
                    <p className="mt-4 text-center text-[10px] text-slate-500">
                      Stock tracking not connected
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/products")}
                    className="mt-3 flex w-full items-center justify-between border-t border-rose-200/60 pt-2.5 text-[11px] font-bold text-rose-800"
                  >
                    Check inventory <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            </section>

            {/* 05 · PRODUCT INVENTORY TABLE */}
            <Section
              title="Product Inventory"
              subtitle="Saved product information"
              action={
                <button
                  type="button"
                  onClick={() => navigate("/products")}
                  className="text-xs font-bold text-[#4F46E5] hover:underline"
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
                  { key: "salePrice", label: "Price", render: (row) => currency(row.salePrice) },
                  {
                    key: "stockQuantity",
                    label: "Stock",
                    render: (row) =>
                      row.stockQuantity == null ? "Not tracked" : formatNumber(row.stockQuantity),
                  },
                ]}
                columns={[
                  { key: "name", label: "Product Name" },
                  { key: "sku", label: "SKU" },
                  {
                    key: "salePrice",
                    label: "Sale Price",
                    align: "right",
                    render: (row) => currency(row.salePrice),
                  },
                  { key: "unit", label: "Unit" },
                  {
                    key: "stockQuantity",
                    label: "Current Stock",
                    align: "right",
                    render: (row) =>
                      row.stockQuantity == null ? "Not tracked" : formatNumber(row.stockQuantity),
                  },
                ]}
              />
            </Section>

            {/* 06 · ACCOUNT MANAGEMENT & SETTINGS */}
            <Section title="Account Management">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    title: "Customers",
                    desc: "Customer profiles and accounts",
                    path: "/customers",
                    icon: <Users size={19} className="text-[#4F46E5]" />,
                  },
                  {
                    title: "Products",
                    desc: "Product pricing and details",
                    path: "/products",
                    icon: <Package size={19} className="text-[#4F46E5]" />,
                  },
                  {
                    title: "Employees",
                    desc: "Employee management",
                    path: "/employees",
                    icon: <UserRoundCog size={19} className="text-[#4F46E5]" />,
                  },
                  {
                    title: "Business Settings",
                    desc: "Business profile and preferences",
                    path: "/settings",
                    icon: <Settings size={19} className="text-[#4F46E5]" />,
                  },
                ].map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => navigate(item.path)}
                    className="flex items-center justify-between rounded-2xl border border-[#E7E5DE] p-3.5 text-left transition hover:bg-[#F8F7F3] active:scale-[0.99]"
                  >
                    <span className="flex items-center gap-3">
                      {item.icon}
                      <span>
                        <span className="block text-xs font-bold text-[#20223A]">
                          {item.title}
                        </span>
                        <span className="mt-0.5 block text-[10px] text-slate-500">
                          {item.desc}
                        </span>
                      </span>
                    </span>
                    <ArrowRight size={16} className="text-slate-400" />
                  </button>
                ))}
              </div>
            </Section>
          </div>
        )}

        {/* QUICK CREATE MODAL */}
        {quickCreate && (
          <div
            className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/40 p-0 backdrop-blur-[3px] sm:items-center sm:p-4"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setQuickCreate(null);
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="quick-create-title"
              className="w-full max-w-[420px] overflow-hidden rounded-t-[26px] border border-slate-200 bg-white shadow-[0_28px_90px_rgba(15,23,42,0.24)] sm:rounded-[26px]"
            >
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
                    {quickCreate.icon ? <quickCreate.icon size={20} /> : <Plus size={20} />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-indigo-700">
                      Quick create
                    </p>
                    <h2
                      id="quick-create-title"
                      className="mt-0.5 truncate text-base font-bold tracking-tight text-[#20223A]"
                    >
                      {quickCreate.label?.startsWith("New") ||
                      quickCreate.label?.startsWith("Add") ||
                      quickCreate.label?.startsWith("Record") ||
                      quickCreate.label?.startsWith("Create")
                        ? quickCreate.label
                        : `Create ${quickCreate.label || "record"}`}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickCreate(null)}
                  aria-label="Close create dialog"
                  className="flex size-8 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <span aria-hidden="true" className="text-xl leading-none">
                    ×
                  </span>
                </button>
              </div>

              <div className="px-5 py-5">
                <p className="text-[12px] leading-5 text-slate-500">
                  {quickCreate.description}
                </p>
                <div className="mt-4 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-3.5">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-700">
                      <FileText size={13} />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold text-slate-800">Ready to create</p>
                      <p className="mt-1 text-[10px] leading-4 text-slate-500">
                        Continue to the existing {quickCreate.label?.toLowerCase()} screen to enter
                        details and save the record.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setQuickCreate(null)}
                  className="min-h-10 rounded-xl border border-slate-200 bg-white px-4 text-[11px] font-bold text-slate-600 transition hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const path = quickCreate.path;
                    setQuickCreate(null);
                    if (path) navigate(path);
                  }}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#25294D] px-4 text-[11px] font-bold text-white transition hover:bg-[#30365F]"
                >
                  Continue to create <ArrowRight size={14} />
                </button>
              </div>
            </section>
          </div>
        )}

        {/* LAPTOP / DESKTOP BOTTOM-CENTER FLOATING TAB SWITCHER (centered inside white content area, right of sidebar) */}
        <div
          aria-label="Workspace sections"
          className="pointer-events-none fixed bottom-5 left-0 right-0 z-30 hidden justify-center px-3 md:flex md:left-[240px] md:px-5 lg:px-8 xl:px-10"
        >
          <div className="mx-auto flex w-full max-w-[1720px] justify-center">
            <div className="pointer-events-auto inline-flex items-center gap-1 rounded-2xl border border-slate-200/90 bg-white/95 p-1.5 shadow-[0_14px_34px_rgba(23,27,53,0.16)] backdrop-blur-xl">
              {tabs.map((tab) => (
                <TabButton
                  key={tab.id}
                  active={activeTab === tab.id}
                  icon={tab.icon}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </TabButton>
              ))}
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <footer className="hidden pb-3 pt-1 text-center text-xs text-slate-400 md:block">
          Amrit Jal · Business Management Dashboard
        </footer>

        {/* MOBILE BOTTOM APP NAVIGATION */}
        <nav
          aria-label="Dashboard navigation"
          className="fixed bottom-[max(env(safe-area-inset-bottom),10px)] left-1/2 z-40 w-[calc(100%-24px)] max-w-[420px] -translate-x-1/2 rounded-2xl border border-slate-200/90 bg-white/95 px-2 py-1.5 shadow-[0_8px_30px_rgba(31,41,55,0.14)] backdrop-blur-xl md:hidden"
        >
          <div className="mx-auto grid w-full grid-cols-3 gap-2">
            {[
              { id: "today", label: "Home", icon: <Home size={19} /> },
              { id: "financeDashboard", label: "Finance", icon: <ChartNoAxesCombined size={19} /> },
              { id: "account", label: "My Business", icon: <Store size={19} /> },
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
                    if (item.id === "financeDashboard") setActiveTab("finance");
                    else setActiveTab(item.id);
                  }}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex min-h-[46px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-[10px] font-semibold transition active:scale-95 ${
                    isActive
                      ? "bg-indigo-50 text-[#4F46E5]"
                      : "text-slate-400 hover:bg-[#F8F7F3] hover:text-slate-700"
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