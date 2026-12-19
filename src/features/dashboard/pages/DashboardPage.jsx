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
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const safePercent = (value, total) => {
  if (!total || total <= 0) return 0;
  return Math.min(100, Math.max(0, (value / total) * 100));
};

const parseTimestamp = (value, endOfDay = false) => {
  if (!value) return null;
  const raw = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const parsed = new Date(`${raw}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}`);
    return Number.isNaN(parsed.getTime()) ? null : parsed.getTime();
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed.getTime();
};

const getActiveAnnouncement = (summary) => {
  const candidates = [
    summary?.activeAnnouncement,
    summary?.announcement,
    ...(Array.isArray(summary?.announcements) ? summary.announcements : []),
  ].filter(Boolean);

  const now = Date.now();

  return (
    candidates.find((item) => {
      if (item.isActive === false || item.active === false) return false;
      const hasContent = Boolean(
        item.imageUrl || item.image_url || item.bannerUrl || item.title || item.message
      );
      if (!hasContent) return false;

      const start = parseTimestamp(
        item.startsAt || item.startDate || item.start_date || item.validFrom || item.valid_from,
        false
      );
      const end = parseTimestamp(
        item.expiresAt || item.endDate || item.end_date || item.validUntil || item.valid_until,
        true
      );

      if (start !== null && now < start) return false;
      if (end !== null && now > end) return false;
      return true;
    }) || null
  );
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

/* =========================================
   SMALL UI BLOCKS
========================================= */

function RecordStatBadge({ value = 0, label = "Records", tone = "emerald" }) {
  const styles =
    tone === "emerald"
      ? "bg-emerald-50 text-emerald-800 border-emerald-200/80"
      : "bg-indigo-50 text-indigo-800 border-indigo-200/80";
  return (
    <div
      className={`flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl border text-center ${styles}`}
    >
      <strong className="text-base font-extrabold leading-none tabular-nums">
        {formatNumber(value)}
      </strong>
      <span className="mt-1 text-[9px] font-semibold uppercase tracking-wide opacity-80">
        {label}
      </span>
    </div>
  );
}

function CustomerCapacityMeter({
  activeCount = 0,
  totalCount = 0,
  archivedCount = 0,
  limit = null,
  unlimited = false,
  planName = "Current plan",
}) {
  const active = Math.max(0, Number(activeCount) || 0);
  const total = Math.max(active, Number(totalCount) || 0);
  const archived = Math.max(0, Number(archivedCount) || 0);
  const hasLimit = Number.isFinite(Number(limit)) && Number(limit) > 0;
  const ratio = unlimited
    ? 100
    : hasLimit
      ? safePercent(active, Number(limit))
      : safePercent(active, Math.max(total, 1));

  return (
    <div className="min-w-0 rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3 sm:rounded-2xl sm:p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-indigo-700 shadow-2xs ring-1 ring-indigo-100">
            <Users size={11} /> Customer base
          </span>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <strong className="text-[20px] font-extrabold tracking-tight text-[#20223A] tabular-nums sm:text-[22px]">
              {formatNumber(active)}
            </strong>
            <span className="text-[11px] font-medium text-slate-500">
              {unlimited
                ? "active · unlimited"
                : hasLimit
                  ? `of ${formatNumber(limit)} plan cap`
                  : `of ${formatNumber(total)} total`}
            </span>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
          {unlimited ? "∞" : `${Math.round(ratio)}%`}
        </span>
      </div>

      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#30366A] to-[#4F46E5] transition-all duration-700 ease-out"
          style={{ width: `${ratio}%` }}
        />
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-medium text-slate-600">
        <span>
          <strong className="font-bold text-emerald-700">{formatNumber(active)}</strong> Active
        </span>
        <span>
          <strong className="font-bold text-slate-800">{formatNumber(archived)}</strong> Archived
        </span>
        <span className="text-slate-400">· {planName}</span>
      </div>
    </div>
  );
}

function AnnouncementBanner({ announcement, onOpen }) {
  if (!announcement) return null;

  const imageUrl =
    announcement.imageUrl || announcement.image_url || announcement.bannerUrl || "";
  const title = announcement.title || "Business announcement";
  const validUntil =
    announcement.expiresAt ||
    announcement.endDate ||
    announcement.end_date ||
    announcement.validUntil ||
    announcement.valid_until;

  return (
    <section className="overflow-hidden rounded-[20px] border border-[#E6E4DD] bg-white shadow-[0_6px_24px_rgba(32,34,58,0.04)] transition-transform duration-200 active:scale-[0.99]">
      <button
        type="button"
        onClick={onOpen}
        className="group relative block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
        aria-label={`View announcement: ${title}`}
      >
        {imageUrl ? (
          <div className="relative aspect-[16/7] w-full overflow-hidden bg-[#FAF9F5]">
            <img
              src={imageUrl}
              alt={announcement.imageAlt || title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171B35]/80 via-[#171B35]/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3 text-white">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider backdrop-blur-xs">
                  <Megaphone size={10} /> Announcement
                </span>
                <p className="mt-1 truncate text-xs font-bold">{title}</p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-[#20223A]">
                Details <ArrowRight size={11} />
              </span>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 p-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200/70">
                <Megaphone size={17} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#20223A]">{title}</p>
                {validUntil && (
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    Valid until {formatDate(validUntil)}
                  </p>
                )}
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold text-indigo-700">
              View <ArrowRight size={12} />
            </span>
          </div>
        )}
      </button>
    </section>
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
        <p className="mt-1.5 break-words text-base font-bold tracking-tight text-[#20223A] tabular-nums sm:mt-2 sm:text-xl">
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
      className={`inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all duration-200 sm:px-5 sm:py-2.5 ${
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
              className={`rounded-2xl border border-[#E7E5DE]/80 bg-white ${
                compactMobile ? "p-2.5" : "p-3 sm:p-4"
              }`}
            >
              {mobileDisplayColumns.map((column, columnIndex) => (
                <div
                  key={column.key}
                  className={`flex items-start justify-between gap-2 ${
                    compactMobile ? "py-1" : "py-1.5"
                  } ${columnIndex === 0 ? "border-b border-slate-100 pb-2" : ""}`}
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
              className="h-full rounded-full bg-rose-400 transition-all duration-500"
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
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);

  useEffect(() => {
    if (!quickCreate && !selectedAnnouncement) return undefined;
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setQuickCreate(null);
        setSelectedAnnouncement(null);
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [quickCreate, selectedAnnouncement]);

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

  const businessName = summary?.business?.name || "Amrit Jal";
  const activeAnnouncement = useMemo(() => getActiveAnnouncement(summary), [summary]);

  useEffect(() => {
    const tabLabel =
      activeTab === "today" ? "Overview" : activeTab === "finance" ? "Finance" : "My Business";
    document.title = `${tabLabel} | ${businessName}`;
  }, [activeTab, businessName]);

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

  const totalCustomersCount = Number(summary?.totalCustomers ?? 0);
  const activeCustomersCount = Number(summary?.activeCustomers ?? 0);
  const archivedCustomersCount = Math.max(0, totalCustomersCount - activeCustomersCount);

  const securityDepositTotal = Number(
    summary?.securityDepositTotal ?? summary?.securityDepositSummary?.totalDeposit ?? 0
  );
  const securityDepositCount = Number(
    summary?.securityDepositCount ?? summary?.securityDepositSummary?.depositedCustomers ?? 0
  );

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

  const tabs = [
    { id: "today", label: "Overview", icon: <CalendarDays size={18} /> },
    { id: "finance", label: "Finance", icon: <ChartNoAxesCombined size={18} /> },
    { id: "account", label: "My Business", icon: <Store size={18} /> },
  ];

  const currentTabTitle =
    activeTab === "today" ? "Overview" : activeTab === "finance" ? "Finance" : "My Business";

  return (
    <main className="min-h-screen w-full overflow-x-clip bg-[#F4F5F8] px-3 pb-24 pt-0 font-sans text-[#20223A] antialiased sm:px-5 sm:py-6 lg:px-8 xl:px-10">
      <div className="relative mx-auto w-full max-w-[1720px] space-y-4 sm:space-y-6 lg:space-y-7">
        {/* COMPACT DARK MOBILE HEADER */}
        <header className="relative -mx-3 mb-1 overflow-hidden rounded-b-[22px] border-b border-white/10 bg-gradient-to-r from-[#13162B] via-[#1B2040] to-[#242B55] px-3 py-3 text-white shadow-[0_12px_30px_rgba(19,22,43,0.28)] md:hidden">
          <div className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-indigo-500/20 blur-2xl" />
          <div className="relative flex items-center justify-between gap-2.5">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => window.dispatchEvent(new Event("amrit-jal-open-sidebar"))}
              className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.08] text-white transition active:scale-95"
            >
              <Menu size={18} />
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate text-[14px] font-bold tracking-tight text-white">
                  {businessName}
                </h1>
                <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-emerald-400" />
              </div>
              <p className="truncate text-[10px] font-medium text-indigo-200/80">
                {currentTabTitle} · {formatDate(summary?.today)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate("/settings")}
              aria-label="Open settings"
              className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.08] text-indigo-100 transition active:scale-95"
            >
              <UserRound size={17} />
            </button>
          </div>
        </header>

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

        {/* OVERVIEW TAB */}
        {activeTab === "today" && (
          <div className="space-y-3 md:space-y-5 lg:space-y-6">
            {/* MOBILE VIEW */}
            <div className="space-y-3 md:hidden">
              <AnnouncementBanner
                announcement={activeAnnouncement}
                onOpen={() => setSelectedAnnouncement(activeAnnouncement)}
              />

              <section className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => navigate("/payments")}
                  className="rounded-2xl border border-[#E6E4DD] bg-white p-3 text-left shadow-2xs active:scale-[0.98]"
                >
                  <span className="text-[10px] font-semibold text-slate-500">Collected today</span>
                  <strong className="mt-1 block truncate text-sm font-extrabold text-[#20223A] tabular-nums">
                    {currency(summary?.todayCollection)}
                  </strong>
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/customers")}
                  className="rounded-2xl border border-[#E6E4DD] bg-white p-3 text-left shadow-2xs active:scale-[0.98]"
                >
                  <span className="text-[10px] font-semibold text-slate-500">Security deposit</span>
                  <strong className="mt-1 block truncate text-sm font-extrabold text-indigo-700 tabular-nums">
                    {currency(securityDepositTotal)}
                  </strong>
                </button>
              </section>

              <section className="rounded-[20px] border border-[#E6E4DD] bg-white p-3 shadow-[0_6px_24px_rgba(32,34,58,0.04)]">
                <div className="mb-2.5 flex items-center justify-between px-0.5">
                  <h2 className="text-[13px] font-bold tracking-tight text-[#20223A]">
                    Quick Create
                  </h2>
                  <span className="text-[9px] font-semibold uppercase tracking-wider text-indigo-600">
                    Tap to add
                  </span>
                </div>

                <div
                  className="-mx-1 overflow-x-auto overscroll-x-contain px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  style={{ WebkitOverflowScrolling: "touch", scrollBehavior: "smooth" }}
                >
                  <div className="flex w-max gap-3">
                    {[
                      { label: "Delivery", icon: <Truck size={19} />, path: "/deliveries" },
                      { label: "Payment", icon: <HandCoins size={19} />, path: "/payments" },
                      { label: "Customer", icon: <UserPlus size={19} />, path: "/customers" },
                      { label: "Expense", icon: <Receipt size={19} />, path: "/expenses" },
                      { label: "Inventory", icon: <Boxes size={19} />, path: "/jars" },
                      { label: "Product", icon: <Package size={19} />, path: "/products" },
                      { label: "Groups", icon: <Users size={19} />, path: "/groups" },
                      { label: "Event", icon: <CalendarPlus size={19} />, path: "/events" },
                    ].map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => navigate(item.path)}
                        className="flex w-[58px] shrink-0 flex-col items-center gap-1.5 text-center transition-transform duration-150 active:scale-90"
                      >
                        <span className="relative flex size-11 items-center justify-center rounded-2xl border border-indigo-200/60 bg-gradient-to-br from-[#EEF0FF] via-[#F5F6FF] to-white text-[#4F46E5] shadow-2xs">
                          {item.icon}
                          <span className="absolute -bottom-1 -right-1 flex size-4 items-center justify-center rounded-full bg-[#4F46E5] text-white shadow-xs ring-2 ring-white">
                            <Plus size={10} strokeWidth={2.5} />
                          </span>
                        </span>
                        <span className="text-[10px] font-semibold leading-3 text-[#20223A]">
                          {item.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {[
                {
                  groupTitle: "Operations & Stock",
                  items: [
                    { label: "Deliveries", path: "/deliveries", icon: Truck, tone: "bg-sky-50 text-sky-700 ring-sky-100" },
                    { label: "Bulk Delivery", path: "/deliveries/bulk", icon: ClipboardList, tone: "bg-sky-50 text-sky-700 ring-sky-100" },
                    { label: "Routes", path: "/routes", icon: Route, tone: "bg-sky-50 text-sky-700 ring-sky-100" },
                    { label: "Jar Management", path: "/jars", icon: Package, tone: "bg-amber-50 text-amber-700 ring-amber-100" },
                    { label: "Products", path: "/products", icon: Box, tone: "bg-indigo-50 text-indigo-700 ring-indigo-100" },
                    { label: "Events", path: "/events", icon: CalendarDays, tone: "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-100" },
                  ],
                },
                {
                  groupTitle: "Billing, Accounts & Reports",
                  items: [
                    { label: "Customer Payments", path: "/payments", icon: CreditCard, tone: "bg-emerald-50 text-emerald-700 ring-emerald-100" },
                    { label: "Invoices", path: "/invoices", icon: FileText, tone: "bg-rose-50 text-rose-700 ring-rose-100" },
                    { label: "Ledger", path: "/ledger", icon: BookOpen, tone: "bg-indigo-50 text-indigo-700 ring-indigo-100" },
                    { label: "Expenses", path: "/expenses", icon: Receipt, tone: "bg-rose-50 text-rose-700 ring-rose-100" },
                    { label: "Wallet Transactions", path: "/wallet-transactions", icon: Wallet, tone: "bg-emerald-50 text-emerald-700 ring-emerald-100" },
                    { label: "Monthly Card", path: "/monthly-card", icon: FileSpreadsheet, tone: "bg-indigo-50 text-indigo-700 ring-indigo-100" },
                    { label: "Reports", path: "/reports", icon: BarChart3, tone: "bg-violet-50 text-violet-700 ring-violet-100" },
                    { label: "Bulk Report", path: "/reports/bulk", icon: ClipboardList, tone: "bg-violet-50 text-violet-700 ring-violet-100" },
                    { label: "Subscription", path: "/subscription", icon: CreditCard, tone: "bg-amber-50 text-amber-700 ring-amber-100" },
                  ],
                },
                {
                  groupTitle: "People & Communication",
                  items: [
                    { label: "Customers", path: "/customers", icon: NavUserRound, tone: "bg-violet-50 text-violet-700 ring-violet-100" },
                    { label: "Customer Groups", path: "/groups", icon: Users, tone: "bg-violet-50 text-violet-700 ring-violet-100" },
                    { label: "Employees", path: "/employees", icon: UserRoundCog, tone: "bg-indigo-50 text-indigo-700 ring-indigo-100" },
                    { label: "Employee Payments", path: "/employee-payments", icon: Wallet, tone: "bg-emerald-50 text-emerald-700 ring-emerald-100" },
                    { label: "WhatsApp Center", path: "/whatsapp", icon: MessageCircle, tone: "bg-emerald-50 text-emerald-700 ring-emerald-100" },
                    { label: "SMS Center", path: "/sms", icon: MessageSquare, tone: "bg-sky-50 text-sky-700 ring-sky-100" },
                    { label: "Announcement Centre", path: "/announcements", icon: Megaphone, tone: "bg-amber-50 text-amber-700 ring-amber-100" },
                  ],
                },
              ].map((group) => (
                <section
                  key={group.groupTitle}
                  className="rounded-[20px] border border-[#E6E4DD] bg-white p-3 shadow-[0_6px_24px_rgba(32,34,58,0.04)]"
                >
                  <h3 className="mb-2.5 px-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {group.groupTitle}
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.path}
                          type="button"
                          onClick={() => navigate(item.path)}
                          className="flex min-h-[68px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] px-1.5 py-2 text-center transition-all duration-150 active:scale-[0.94] active:bg-white"
                        >
                          <span
                            className={`flex size-8 items-center justify-center rounded-xl ring-1 ${item.tone}`}
                          >
                            <Icon size={17} strokeWidth={2} />
                          </span>
                          <span className="line-clamp-2 break-words text-[9.5px] font-bold leading-3 text-[#20223A]">
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>

            {/* TABLET & DESKTOP VIEW */}
            <div className="hidden space-y-5 md:block lg:space-y-6">
              <AnnouncementBanner
                announcement={activeAnnouncement}
                onOpen={() => setSelectedAnnouncement(activeAnnouncement)}
              />

              <section className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
                <SummaryCard
                  title="Collected today"
                  value={currency(summary?.todayCollection)}
                  subtitle={`${summary?.todayPaymentCount ?? 0} payments received`}
                  icon={<HandCoins size={21} />}
                  color="bg-emerald-50 text-emerald-700"
                  onClick={() => navigate("/payments")}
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
                <SummaryCard
                  title="Security deposit"
                  value={currency(securityDepositTotal)}
                  subtitle={`${formatNumber(securityDepositCount)} customers with deposit`}
                  icon={<ShieldCheck size={21} />}
                  color="bg-indigo-50 text-indigo-700"
                  onClick={() => navigate("/customers")}
                />
              </section>

              <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_350px] 2xl:grid-cols-[minmax(0,1fr)_370px]">
                <div className="min-w-0 space-y-5">
                  <Section
                    title="Today's delivery register"
                    subtitle={`Latest delivery records · ${formatDate(summary?.today)}`}
                    action={
                      <button
                        type="button"
                        onClick={() => navigate("/deliveries")}
                        className="group/btn inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-800 transition-all hover:bg-indigo-600 hover:text-white"
                      >
                        <span>View all deliveries</span>
                        <ArrowRight size={12} />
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

                  <Section
                    title="Invoice & collection health"
                    subtitle="Paid, overdue and upcoming invoice breakdown"
                    action={
                      <button
                        type="button"
                        onClick={() => navigate("/invoices")}
                        className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-[11px] font-bold text-indigo-800 transition-all hover:bg-indigo-600 hover:text-white"
                      >
                        <span>Open invoices</span>
                        <ArrowRight size={13} />
                      </button>
                    }
                  >
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-center">
                      <div className="rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-5">
                        <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-slate-500">
                          Total outstanding
                        </p>
                        <p className="mt-2 text-[28px] font-extrabold leading-none tracking-tight text-[#20223A] tabular-nums lg:text-[32px]">
                          {currency(invoiceSummary.outstanding)}
                        </p>
                        <p className="mt-2 text-[11px] text-slate-500">
                          <strong className="font-semibold text-[#20223A]">
                            {invoiceStats.unpaidCount}
                          </strong>{" "}
                          unpaid invoices in recent records
                        </p>
                        <div className="mt-5">
                          <div className="mb-2 flex items-center justify-between text-[10px] font-semibold text-slate-600">
                            <span>Paid {currency(invoiceSummary.totalPaid)}</span>
                            <span>Total {currency(invoiceSummary.totalAmount)}</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-200/80 p-0.5">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-700 ease-out"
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
                        <div className="flex min-h-[130px] flex-col justify-between rounded-2xl border border-rose-200/80 bg-gradient-to-br from-rose-50/80 via-rose-50/40 to-white p-4">
                          <p className="flex items-center gap-2 text-[11px] font-bold text-rose-800">
                            <span className="size-2 animate-pulse rounded-full bg-rose-500" />
                            Overdue invoices
                          </p>
                          <div>
                            <p className="text-xl font-extrabold tracking-tight text-rose-900 tabular-nums lg:text-2xl">
                              {currency(invoiceStats.overdueAmount)}
                            </p>
                            <p className="mt-1 text-[10px] font-medium text-rose-700/80">
                              Past their due date
                            </p>
                          </div>
                        </div>

                        <div className="flex min-h-[130px] flex-col justify-between rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/80 via-amber-50/40 to-white p-4">
                          <p className="flex items-center gap-2 text-[11px] font-bold text-amber-800">
                            <span className="size-2 rounded-full bg-amber-500" />
                            Not due yet
                          </p>
                          <div>
                            <p className="text-xl font-extrabold tracking-tight text-amber-900 tabular-nums lg:text-2xl">
                              {currency(invoiceStats.notDueAmount)}
                            </p>
                            <p className="mt-1 text-[10px] font-medium text-amber-700/80">
                              Within payment terms
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Section>

                  <Section
                    title="Recent payment activity"
                    subtitle="Today's latest customer collections"
                    action={
                      <button
                        type="button"
                        onClick={() => navigate("/payments")}
                        className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-800 transition-all hover:bg-indigo-600 hover:text-white"
                      >
                        <span>View all payments</span>
                        <ArrowRight size={12} />
                      </button>
                    }
                  >
                    {payments.length ? (
                      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                        {payments.map((row) => (
                          <div
                            key={row.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3 transition-all hover:border-emerald-200 hover:bg-white"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
                                <ArrowDownLeft size={17} />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-[#20223A]">
                                  {row.customerName}
                                </p>
                                <p className="mt-0.5 text-[10px] text-slate-500">
                                  {row.method || "Payment"} · {formatDate(row.date)}
                                </p>
                              </div>
                            </div>
                            <p className="shrink-0 text-xs font-extrabold text-emerald-700 tabular-nums">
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

                <aside className="min-w-0 space-y-4 xl:sticky xl:top-24 xl:self-start">
                  <section className="rounded-[22px] border border-[#E6E4DD] bg-white p-4 shadow-[0_6px_24px_rgba(32,34,58,0.04)]">
                    <div className="mb-3 flex items-center justify-between">
                      <div>
                        <h3 className="text-[13px] font-bold tracking-tight text-[#20223A]">
                          Quick actions
                        </h3>
                        <p className="text-[10px] text-slate-500">One-click daily entries</p>
                      </div>
                      <span className="flex size-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                        <Plus size={14} />
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { label: "New delivery", icon: Truck, path: "/deliveries", tone: "bg-sky-50 text-sky-700 group-hover:bg-sky-600 group-hover:text-white" },
                        { label: "Record payment", icon: HandCoins, path: "/payments", tone: "bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white" },
                        { label: "Add customer", icon: UserPlus, path: "/customers", tone: "bg-violet-50 text-violet-700 group-hover:bg-violet-600 group-hover:text-white" },
                        { label: "Add expense", icon: Receipt, path: "/expenses", tone: "bg-rose-50 text-rose-700 group-hover:bg-rose-600 group-hover:text-white" },
                        { label: "Manage jars", icon: Boxes, path: "/jars", tone: "bg-amber-50 text-amber-700 group-hover:bg-amber-600 group-hover:text-white" },
                        { label: "Create event", icon: CalendarPlus, path: "/events", tone: "bg-fuchsia-50 text-fuchsia-700 group-hover:bg-fuchsia-600 group-hover:text-white" },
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
                            className="group flex items-center gap-2 rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-2.5 text-left transition-all duration-200 hover:border-indigo-200 hover:bg-white active:scale-[0.98]"
                          >
                            <span
                              className={`flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors duration-200 ${item.tone}`}
                            >
                              <Icon size={14} />
                            </span>
                            <span className="truncate text-[11px] font-bold text-[#20223A]">
                              {item.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <Section
                    title="Today's agenda"
                    subtitle={`${events.length} events scheduled`}
                    action={
                      <span className="flex size-8 items-center justify-center rounded-xl bg-violet-50 text-violet-700 ring-1 ring-violet-100">
                        <CalendarDays size={16} />
                      </span>
                    }
                  >
                    {events.length ? (
                      <div className="space-y-2">
                        {events.map((event) => (
                          <div
                            key={event.id}
                            className="rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3"
                          >
                            <p className="text-xs font-bold text-[#20223A]">{event.title}</p>
                            {(event.startTime || event.endTime) && (
                              <p className="mt-1.5 flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
                                <Clock size={12} className="text-violet-600" />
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
                      className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50/80 px-3 py-2 text-[11px] font-bold text-violet-800 transition-all hover:bg-violet-600 hover:text-white"
                    >
                      <span>Manage events</span>
                      <ArrowRight size={13} />
                    </button>
                  </Section>
                </aside>
              </section>

              <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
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
                      className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-800 transition-all hover:bg-indigo-600 hover:text-white"
                    >
                      <span>Manage</span>
                      <ArrowRight size={11} />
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
              </section>
            </div>
          </div>
        )}

        {/* FINANCE TAB */}
        {activeTab === "finance" && (() => {
          const collectionRate = Math.min(
            100,
            Math.max(
              0,
              Math.round(
                (Number(financeTotals.payment || 0) / (Number(financeTotals.earning) || 1)) * 100
              )
            )
          );
          const todayCollected = (payments || []).reduce(
            (sum, p) => sum + Number(p.amount || 0),
            0
          );
          const topProductMaxSales = summary?.topSellingProducts?.[0]?.netSales || 1;

          return (
            <div className="space-y-3.5 sm:space-y-4 lg:space-y-6">
              <section className="overflow-hidden rounded-[18px] border border-[#E6E4DD] bg-white shadow-[0_6px_24px_rgba(32,34,58,0.04)] sm:rounded-[22px] lg:rounded-[24px]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] px-3 py-2.5 sm:px-4 sm:py-3.5 lg:px-6 lg:py-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100 sm:size-9">
                      <HandCoins size={16} />
                    </span>
                    <div>
                      <h2 className="text-[13px] font-bold tracking-tight text-[#20223A] sm:text-[15px] lg:text-[16px]">
                        Financial overview
                      </h2>
                      <p className="mt-0.5 text-[10px] text-slate-500 sm:text-[11px]">
                        Cashflow, collections & recovery health
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/80 px-2.5 py-1 text-[10px] font-bold text-emerald-900 sm:text-[11px]">
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    Today: {currency(todayCollected)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 sm:gap-3 sm:p-4 lg:p-6 xl:grid-cols-12">
                  <button
                    type="button"
                    onClick={() => navigate("/payments")}
                    className="group relative col-span-2 overflow-hidden rounded-2xl bg-gradient-to-br from-[#20223A] via-[#282B4A] to-[#1A1C30] p-3.5 text-left text-white shadow-md transition-all active:scale-[0.99] sm:col-span-3 sm:p-4 xl:col-span-4"
                  >
                    <div className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-indigo-500/25 blur-2xl" />
                    <div className="relative flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-indigo-200 sm:text-[10px]">
                          Net collection
                        </span>
                        <strong className="mt-2 block text-[22px] font-extrabold tracking-tight text-white tabular-nums sm:text-[26px]">
                          {currency(netCollection)}
                        </strong>
                        <p className="mt-0.5 text-[10px] text-slate-300 sm:text-[11px]">
                          Payment − Expense
                        </p>
                      </div>
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-indigo-200 ring-1 ring-white/15 sm:size-10">
                        <Wallet size={18} />
                      </span>
                    </div>
                    <div className="relative mt-3 border-t border-white/10 pt-2.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-300">Collection efficiency</span>
                        <span className="font-bold text-emerald-300 tabular-nums">
                          {collectionRate}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-emerald-400 transition-all duration-700"
                          style={{ width: `${collectionRate}%` }}
                        />
                      </div>
                    </div>
                  </button>

                  {[
                    {
                      label: "Earning",
                      value: financeTotals.earning,
                      detail: "Delivery value",
                      icon: <TrendingUp size={15} />,
                      route: "/deliveries",
                      accent: "border-t-2 border-t-sky-500",
                      iconTone: "bg-sky-50 text-sky-700",
                    },
                    {
                      label: "Expense",
                      value: financeTotals.expense,
                      detail: "Recorded spend",
                      icon: <TrendingDown size={15} />,
                      route: "/expenses",
                      accent: "border-t-2 border-t-rose-500",
                      iconTone: "bg-rose-50 text-rose-700",
                    },
                    {
                      label: "Payment",
                      value: financeTotals.payment,
                      detail: "Collected",
                      icon: <HandCoins size={15} />,
                      route: "/payments",
                      accent: "border-t-2 border-t-emerald-500",
                      iconTone: "bg-emerald-50 text-emerald-700",
                    },
                    {
                      label: "Outstanding due",
                      value: Number(summary?.outstandingBalance) || 0,
                      detail: "Pending dues",
                      icon: <CreditCard size={15} />,
                      route: "/customers",
                      accent: "border-t-2 border-t-amber-500",
                      iconTone: "bg-amber-50 text-amber-700",
                    },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => navigate(item.route)}
                      className={`min-w-0 rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-2.5 text-left transition-all active:scale-[0.98] hover:bg-white sm:rounded-2xl sm:p-3.5 xl:col-span-2 ${item.accent}`}
                    >
                      <span className="flex items-center justify-between gap-1.5">
                        <span className="truncate text-[10px] font-bold text-slate-600 sm:text-[11px]">
                          {item.label}
                        </span>
                        <span
                          className={`flex size-6 shrink-0 items-center justify-center rounded-lg sm:size-7 ${item.iconTone}`}
                        >
                          {item.icon}
                        </span>
                      </span>
                      <strong className="mt-2 block truncate text-[14px] font-extrabold tracking-tight text-[#20223A] tabular-nums sm:text-[17px]">
                        {currency(item.value)}
                      </strong>
                      <span className="mt-0.5 block truncate text-[9px] text-slate-500 sm:text-[10px]">
                        {item.detail}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="border-t border-[#F1EFEA] bg-[#FAF9F5]/40">
                  <BusinessTrendChart data={summary?.financeTrend} />
                </div>
              </section>

              <section className="grid grid-cols-1 gap-3.5 sm:gap-4 xl:grid-cols-2">
                <Section
                  title="Expenses by Category"
                  subtitle="Recorded expense distribution"
                  action={
                    <button
                      type="button"
                      onClick={() => navigate("/expenses")}
                      className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-800 transition-all hover:bg-indigo-600 hover:text-white"
                    >
                      <span>View expenses</span>
                      <ArrowRight size={12} />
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
                      className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-800 transition-all hover:bg-indigo-600 hover:text-white"
                    >
                      <span>View products</span>
                      <ArrowRight size={12} />
                    </button>
                  }
                >
                  {summary?.topSellingProducts?.length ? (
                    <div className="space-y-2 sm:space-y-2.5">
                      {summary.topSellingProducts.map((product, index) => {
                        const sharePercent = Math.max(
                          8,
                          Math.round(
                            (Number(product.netSales || 0) / topProductMaxSales) * 100
                          )
                        );
                        const rankStyle =
                          index === 0
                            ? "bg-amber-100 text-amber-900 ring-1 ring-amber-200"
                            : index === 1
                              ? "bg-indigo-100 text-indigo-900 ring-1 ring-indigo-200"
                              : "bg-[#F4F3EE] text-slate-600";

                        return (
                          <div
                            key={product.productId}
                            className="rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-2.5 sm:p-3"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                                <span
                                  className={`flex size-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold sm:size-8 sm:text-xs ${rankStyle}`}
                                >
                                  #{index + 1}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-[12px] font-bold text-[#20223A] sm:text-[13px]">
                                    {product.productName}
                                  </p>
                                  <p className="mt-0.5 text-[10px] text-slate-500">
                                    Net qty:{" "}
                                    <span className="font-semibold text-slate-700">
                                      {formatNumber(product.netQuantity)} {product.unit}
                                    </span>
                                  </p>
                                </div>
                              </div>
                              <p className="shrink-0 text-[12px] font-extrabold text-[#20223A] tabular-nums sm:text-[13px]">
                                {currency(product.netSales)}
                              </p>
                            </div>
                            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-200/70">
                              <div
                                className="h-full rounded-full bg-indigo-500/80 transition-all duration-500"
                                style={{ width: `${sharePercent}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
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
                    className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-800 transition-all hover:bg-indigo-600 hover:text-white"
                  >
                    <span>View all</span>
                    <ArrowRight size={12} />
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
            </div>
          );
        })()}

        {/* MY BUSINESS TAB */}
        {activeTab === "account" && (
          <div className="space-y-3.5 sm:space-y-4 lg:space-y-6">
            <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5">
              <button
                type="button"
                onClick={() => navigate("/payments")}
                className="rounded-2xl border border-[#E7E5DE] bg-white p-3.5 text-left shadow-[0_6px_20px_rgba(34,36,68,0.04)] transition active:scale-[0.98] hover:border-emerald-200"
              >
                <span className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                  <HandCoins size={13} className="text-emerald-600" /> Payment today
                </span>
                <strong className="mt-1.5 block break-all text-[15px] font-bold tracking-tight text-[#20223A] tabular-nums">
                  {currency(summary?.todayCollection)}
                </strong>
              </button>
              <button
                type="button"
                onClick={() => navigate("/customers")}
                className="rounded-2xl border border-[#E7E5DE] bg-white p-3.5 text-left shadow-[0_6px_20px_rgba(34,36,68,0.04)] transition active:scale-[0.98] hover:border-indigo-200"
              >
                <span className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                  <ShieldCheck size={13} className="text-indigo-600" /> Security deposit
                </span>
                <strong className="mt-1.5 block truncate text-[15px] font-bold tracking-tight text-[#20223A] tabular-nums">
                  {currency(securityDepositTotal)}
                </strong>
              </button>
              <button
                type="button"
                onClick={() => navigate("/expenses")}
                className="rounded-2xl border border-[#E7E5DE] bg-white p-3.5 text-left shadow-[0_6px_20px_rgba(34,36,68,0.04)] transition active:scale-[0.98] hover:border-rose-200"
              >
                <span className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                  <Receipt size={13} className="text-rose-600" /> Expenses today
                </span>
                <strong className="mt-1.5 block break-all text-[15px] font-bold tracking-tight text-[#20223A] tabular-nums">
                  {currency(summary?.todayExpenses)}
                </strong>
              </button>
              <button
                type="button"
                onClick={() => navigate("/customers")}
                className="rounded-2xl border border-[#E7E5DE] bg-white p-3.5 text-left shadow-[0_6px_20px_rgba(34,36,68,0.04)] transition active:scale-[0.98] hover:border-violet-200"
              >
                <span className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                  <Users size={13} className="text-violet-600" /> Customers
                </span>
                <strong className="mt-1.5 block text-[15px] font-bold tracking-tight text-[#20223A] tabular-nums">
                  {formatNumber(summary?.totalCustomers)}
                </strong>
              </button>
            </section>

            {/* Plan Usage + Wallet + Activity */}
            <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12">
              <section className="rounded-[18px] border border-[#E6E4DD] bg-white p-3 shadow-[0_6px_24px_rgba(32,34,58,0.04)] sm:rounded-[22px] sm:p-4 lg:col-span-7 lg:p-5">
                <div className="mb-2.5 flex items-center justify-between gap-2 sm:mb-3.5">
                  <div>
                    <h3 className="text-[13px] font-bold tracking-tight text-[#20223A] sm:text-[15px]">
                      Plan & account usage
                    </h3>
                    <p className="mt-0.5 text-[10px] text-slate-500 sm:text-[11px]">
                      Subscription & wallet overview
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/70 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-800 sm:px-3 sm:py-1">
                    <span className="size-1.5 rounded-full bg-indigo-600" />
                    {activePlanName}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                  <CustomerCapacityMeter
                    activeCount={activeCustomersCount}
                    totalCount={totalCustomersCount}
                    archivedCount={archivedCustomersCount}
                    limit={planCustomerLimit}
                    unlimited={isPlanUnlimited}
                    planName={activePlanName}
                  />

                  <button
                    type="button"
                    onClick={() => navigate("/wallet-transactions")}
                    className="flex w-full items-center justify-between rounded-xl border border-indigo-200/70 bg-gradient-to-br from-[#EEF0FF] via-[#F5F6FF] to-white p-3 text-left shadow-2xs transition-all active:scale-[0.98] sm:rounded-2xl sm:p-3.5"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-700 ring-1 ring-indigo-100 sm:size-11 sm:rounded-2xl">
                        <Wallet size={18} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[9px] font-bold uppercase tracking-wider text-indigo-700/80 sm:text-[10px]">
                          Wallet balance
                        </span>
                        <strong className="mt-0.5 block truncate text-[15px] font-extrabold tracking-tight text-[#20223A] tabular-nums sm:text-[17px]">
                          {summary?.walletBalance == null
                            ? "Not linked"
                            : currency(summary.walletBalance)}
                        </strong>
                      </span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[9px] font-bold text-indigo-800 ring-1 ring-indigo-100 sm:text-[10px]">
                      History <ArrowRight size={11} />
                    </span>
                  </button>
                </div>
              </section>

              <section className="flex flex-col justify-between rounded-[18px] border border-[#E6E4DD] bg-white p-3 shadow-[0_6px_24px_rgba(32,34,58,0.04)] sm:rounded-[22px] sm:p-4 lg:col-span-5 lg:p-5">
                <div>
                  <div className="mb-2.5 flex items-center justify-between sm:mb-3.5">
                    <div>
                      <h3 className="text-[13px] font-bold tracking-tight text-[#20223A] sm:text-[15px]">
                        Business activity
                      </h3>
                      <p className="mt-0.5 text-[10px] text-slate-500 sm:text-[11px]">
                        Events & customer status
                      </p>
                    </div>
                    <span className="flex size-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 sm:size-9">
                      <CalendarDays size={16} />
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                    <div className="rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-2 sm:rounded-2xl sm:p-2.5">
                      <span className="block text-[9px] font-medium text-slate-500 sm:text-[10px]">
                        Today events
                      </span>
                      <strong className="mt-0.5 block text-[15px] font-extrabold text-[#20223A] tabular-nums sm:text-[18px]">
                        {events.length}
                      </strong>
                    </div>
                    <div className="rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-2 sm:rounded-2xl sm:p-2.5">
                      <span className="block text-[9px] font-medium text-slate-500 sm:text-[10px]">
                        Active
                      </span>
                      <strong className="mt-0.5 block text-[15px] font-extrabold text-emerald-700 tabular-nums sm:text-[18px]">
                        {formatNumber(activeCustomersCount)}
                      </strong>
                    </div>
                    <div className="rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-2 sm:rounded-2xl sm:p-2.5">
                      <span className="block text-[9px] font-medium text-slate-500 sm:text-[10px]">
                        Archived
                      </span>
                      <strong className="mt-0.5 block text-[15px] font-extrabold text-[#20223A] tabular-nums sm:text-[18px]">
                        {formatNumber(archivedCustomersCount)}
                      </strong>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate("/events")}
                  className="mt-2.5 flex w-full items-center justify-between rounded-xl bg-[#FAF9F5] px-2.5 py-2 text-[10px] font-bold text-indigo-800 transition-all hover:bg-indigo-50/80 sm:mt-3.5 sm:text-[11px]"
                >
                  <span>Manage events</span>
                  <ArrowRight size={13} />
                </button>
              </section>
            </div>

            {/* Finance Snapshot */}
            <section className="rounded-[18px] border border-[#E6E4DD] bg-white p-3 shadow-[0_6px_24px_rgba(32,34,58,0.04)] sm:rounded-[22px] sm:p-4 lg:p-6">
              <div className="mb-3.5 flex items-center gap-2.5 border-b border-[#F1EFEA] pb-2.5 sm:mb-5 sm:pb-3.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100 sm:size-10">
                  <ChartNoAxesCombined size={16} />
                </span>
                <div>
                  <h3 className="text-[14px] font-bold tracking-tight text-[#20223A] sm:text-[16px]">
                    Finance snapshot
                  </h3>
                  <p className="mt-0.5 text-[10px] text-slate-500 sm:text-[11px]">
                    Payments, P&L, invoices, dues & expenses
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
                <div className="flex flex-col justify-between rounded-xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50/85 via-emerald-50/40 to-white p-3 sm:rounded-2xl sm:p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-950 sm:text-[12px]">
                        <HandCoins size={14} className="text-emerald-700" /> Payments received
                      </span>
                      <MobileFilterSelect
                        label="Payment date range"
                        value={paymentDateFilter}
                        onChange={setPaymentDateFilter}
                        options={DATE_FILTER_OPTIONS}
                      />
                    </div>
                    <strong className="mt-2.5 block text-[20px] font-extrabold tracking-tight text-emerald-950 tabular-nums sm:text-[23px]">
                      {currency(filteredPaymentTotal)}
                    </strong>
                    <p className="mt-0.5 text-[10px] text-emerald-800/80 sm:text-[11px]">
                      {DATE_FILTER_OPTIONS.find(([key]) => key === paymentDateFilter)?.[1]} · Total:{" "}
                      <span className="font-semibold">{currency(totalPaymentsAmount)}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/payments")}
                    className="mt-3 flex w-full items-center justify-between border-t border-emerald-200/70 pt-2.5 text-[10px] font-bold text-emerald-800 sm:text-[11px]"
                  >
                    <span>View all payments</span>
                    <ArrowRight size={13} />
                  </button>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3 sm:rounded-2xl sm:p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#20223A] sm:text-[12px]">
                        Profit & loss
                      </span>
                      <MobileFilterSelect
                        label="Profit and loss date range"
                        value={profitDateFilter}
                        onChange={setProfitDateFilter}
                        options={DATE_FILTER_OPTIONS}
                      />
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                      <strong
                        className={`text-[20px] font-extrabold tracking-tight tabular-nums sm:text-[23px] ${
                          filteredProfitEarning - filteredProfitExpense >= 0
                            ? "text-[#20223A]"
                            : "text-rose-700"
                        }`}
                      >
                        {currency(filteredProfitEarning - filteredProfitExpense)}
                      </strong>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider sm:text-[9px] ${
                          filteredProfitEarning - filteredProfitExpense >= 0
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {filteredProfitEarning - filteredProfitExpense >= 0 ? "Surplus" : "Deficit"}
                      </span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      <div className="rounded-lg border border-emerald-200/60 bg-white p-2">
                        <span className="text-[9px] font-semibold text-emerald-700">Earning</span>
                        <strong className="mt-0.5 block text-[12px] font-extrabold text-emerald-950 tabular-nums">
                          {currency(filteredProfitEarning)}
                        </strong>
                      </div>
                      <div className="rounded-lg border border-rose-200/60 bg-white p-2">
                        <span className="text-[9px] font-semibold text-rose-700">Expense</span>
                        <strong className="mt-0.5 block text-[12px] font-extrabold text-rose-950 tabular-nums">
                          {currency(filteredProfitExpense)}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3 sm:rounded-2xl sm:p-4">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-[11px] font-bold text-[#20223A] sm:text-[12px]">
                        Invoices & dues
                      </span>
                      <div className="flex items-center gap-1">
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
                    <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-lg border border-[#ECEAE2] bg-white p-2">
                      <div>
                        <strong className="block text-[13px] font-extrabold text-[#20223A] tabular-nums">
                          {formatNumber(filteredInvoices.length || invoiceSummary.totalInvoices)}
                        </strong>
                        <span className="text-[9px] text-slate-500">Invoices</span>
                      </div>
                      <div>
                        <strong className="block truncate text-[13px] font-extrabold text-[#20223A] tabular-nums">
                          {currency(filteredInvoiceTotal || invoiceSummary.totalAmount)}
                        </strong>
                        <span className="text-[9px] text-slate-500">Billed</span>
                      </div>
                      <div className="text-right">
                        <strong className="block truncate text-[13px] font-extrabold text-emerald-700 tabular-nums">
                          {currency(filteredInvoicePaid || invoiceSummary.totalPaid)}
                        </strong>
                        <span className="text-[9px] text-slate-500">Paid</span>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-[10px]">
                      <span className="font-medium text-slate-600">Outstanding due</span>
                      <strong className="font-bold text-rose-700 tabular-nums">
                        {currency(filteredInvoiceOutstanding || summary?.outstandingBalance || 0)}
                      </strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/invoices")}
                    className="mt-3 flex w-full items-center justify-between border-t border-slate-200/80 pt-2.5 text-[10px] font-bold text-indigo-800 sm:text-[11px]"
                  >
                    <span>Open invoices</span>
                    <ArrowRight size={13} />
                  </button>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3 sm:rounded-2xl sm:p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#20223A] sm:text-[12px]">
                        Expenses
                      </span>
                      <MobileFilterSelect
                        label="Expense date range"
                        value={expenseDateFilter}
                        onChange={setExpenseDateFilter}
                        options={DATE_FILTER_OPTIONS}
                      />
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <RecordStatBadge value={filteredExpenseCount} label="Records" tone="emerald" />
                      <div className="min-w-0">
                        <strong className="block truncate text-[18px] font-extrabold tracking-tight text-[#20223A] tabular-nums sm:text-[21px]">
                          {currency(filteredExpenseTotal)}
                        </strong>
                        <p className="mt-0.5 text-[10px] text-slate-500">
                          Total: {currency(totalExpensesAmount)}
                        </p>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/expenses")}
                    className="mt-3 flex w-full items-center justify-between border-t border-slate-200/80 pt-2.5 text-[10px] font-bold text-indigo-800 sm:text-[11px]"
                  >
                    <span>View expenses</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            </section>

            {/* Deliveries & Inventory */}
            <section className="rounded-[18px] border border-[#E6E4DD] bg-white p-3 shadow-[0_6px_24px_rgba(32,34,58,0.04)] sm:rounded-[22px] sm:p-4 lg:p-6">
              <div className="mb-3.5 flex items-center gap-2.5 border-b border-[#F1EFEA] pb-2.5 sm:mb-5 sm:pb-3.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100 sm:size-10">
                  <Package size={16} />
                </span>
                <div>
                  <h3 className="text-[14px] font-bold tracking-tight text-[#20223A] sm:text-[16px]">
                    Delivery & inventory
                  </h3>
                  <p className="mt-0.5 text-[10px] text-slate-500 sm:text-[11px]">
                    Operational summary & product catalog
                  </p>
                </div>
              </div>

              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3 sm:rounded-2xl sm:p-4">
                <div className="flex items-center gap-3">
                  <RecordStatBadge value={filteredDeliveryCount} label="Orders" tone="indigo" />
                  <div>
                    <p className="text-xs font-bold text-[#20223A]">Product deliveries</p>
                    <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">
                      {formatNumber(filteredDeliveryQty)} jars · {currency(filteredDeliveryAmount)}
                    </p>
                  </div>
                </div>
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
            </section>

            {/* Account Management */}
            <Section title="Account Management">
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
                {[
                  { title: "Customers", desc: "Profiles & accounts", path: "/customers", icon: <Users size={17} /> },
                  { title: "Products", desc: "Pricing & details", path: "/products", icon: <Package size={17} /> },
                  { title: "Employees", desc: "Staff management", path: "/employees", icon: <UserRoundCog size={17} /> },
                  { title: "Settings", desc: "Business preferences", path: "/settings", icon: <Settings size={17} /> },
                ].map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => navigate(item.path)}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-[#E6E4DD] bg-white p-3 text-left transition-all active:scale-[0.98] sm:flex-row sm:items-center sm:rounded-2xl sm:p-4 lg:hover:border-indigo-300"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#F4F3EE] text-[#4F46E5] sm:size-10 sm:rounded-xl">
                        {item.icon}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[12px] font-bold text-[#20223A] sm:text-[13px]">
                          {item.title}
                        </span>
                        <span className="mt-0.5 block truncate text-[10px] text-slate-500">
                          {item.desc}
                        </span>
                      </span>
                    </span>
                    <ArrowRight size={14} className="hidden shrink-0 text-slate-400 sm:block" />
                  </button>
                ))}
              </div>
            </Section>
          </div>
        )}

        {/* ANNOUNCEMENT DETAILS MODAL */}
        {selectedAnnouncement && (
          <div
            className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/45 p-0 backdrop-blur-[3px] sm:items-center sm:p-4"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setSelectedAnnouncement(null);
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="announcement-details-title"
              className="w-full max-w-[460px] overflow-hidden rounded-t-[26px] border border-slate-200 bg-white shadow-[0_28px_90px_rgba(15,23,42,0.24)] sm:rounded-[26px]"
            >
              {(selectedAnnouncement.imageUrl ||
                selectedAnnouncement.image_url ||
                selectedAnnouncement.bannerUrl) && (
                <div className="aspect-[16/9] w-full overflow-hidden bg-[#FAF9F5]">
                  <img
                    src={
                      selectedAnnouncement.imageUrl ||
                      selectedAnnouncement.image_url ||
                      selectedAnnouncement.bannerUrl
                    }
                    alt={selectedAnnouncement.title || "Announcement"}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                      <Megaphone size={11} /> Announcement details
                    </span>
                    <h2
                      id="announcement-details-title"
                      className="mt-2 text-base font-bold text-[#20223A]"
                    >
                      {selectedAnnouncement.title || "Business announcement"}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedAnnouncement(null)}
                    aria-label="Close announcement details"
                    className="flex size-8 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <span aria-hidden="true" className="text-xl leading-none">
                      ×
                    </span>
                  </button>
                </div>

                {selectedAnnouncement.message || selectedAnnouncement.description ? (
                  <p className="mt-3 text-xs leading-5 text-slate-600">
                    {selectedAnnouncement.message || selectedAnnouncement.description}
                  </p>
                ) : null}

                <div className="mt-5 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedAnnouncement(null)}
                    className="min-h-10 rounded-xl border border-slate-200 bg-white px-4 text-[11px] font-bold text-slate-600"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedAnnouncement.ctaPath || "/announcements";
                      setSelectedAnnouncement(null);
                      navigate(target);
                    }}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#25294D] px-4 text-[11px] font-bold text-white"
                  >
                    All announcements <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            </section>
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
                      className="mt-0.5 truncate text-base font-bold text-[#20223A]"
                    >
                      {quickCreate.label}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickCreate(null)}
                  aria-label="Close create dialog"
                  className="flex size-8 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100"
                >
                  <span aria-hidden="true" className="text-xl leading-none">
                    ×
                  </span>
                </button>
              </div>

              <div className="px-5 py-5">
                <p className="text-[12px] leading-5 text-slate-500">{quickCreate.description}</p>
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setQuickCreate(null)}
                  className="min-h-10 rounded-xl border border-slate-200 bg-white px-4 text-[11px] font-bold text-slate-600"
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
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#25294D] px-4 text-[11px] font-bold text-white"
                >
                  Continue <ArrowRight size={14} />
                </button>
              </div>
            </section>
          </div>
        )}

        {/* DESKTOP FLOATING TAB SWITCHER */}
        <div
          aria-label="Workspace sections"
          className="pointer-events-none fixed bottom-5 left-0 right-0 z-30 hidden justify-center px-3 md:left-[240px] md:flex md:px-5 lg:px-8 xl:px-10"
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
          {businessName} · Business Management Dashboard
        </footer>

        {/* COMPACT DARK FLOATING MOBILE BOTTOM BAR */}
        <nav
          aria-label="Dashboard navigation"
          className="fixed bottom-[max(env(safe-area-inset-bottom),10px)] left-1/2 z-40 w-[calc(100%-24px)] max-w-[390px] -translate-x-1/2 rounded-2xl border border-white/10 bg-[#13162B]/95 p-1.5 shadow-[0_14px_36px_rgba(10,12,26,0.42)] backdrop-blur-xl md:hidden"
        >
          <div className="grid grid-cols-3 gap-1">
            {[
              { id: "today", label: "Overview", icon: Home },
              { id: "finance", label: "Finance", icon: ChartNoAxesCombined },
              { id: "account", label: "Business", icon: Store },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-[11px] font-bold transition-all duration-200 active:scale-95 ${
                    isActive
                      ? "bg-[#4F46E5] text-white shadow-[0_6px_16px_rgba(79,70,229,0.45)]"
                      : "text-slate-300/80 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon
                    size={16}
                    className={`transition-transform duration-200 ${isActive ? "scale-110" : ""}`}
                  />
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