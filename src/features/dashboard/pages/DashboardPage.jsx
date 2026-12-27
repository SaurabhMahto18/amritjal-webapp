import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useLanguage } from "../../../i18n/LanguageProvider";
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
  Truck,
  UserPlus,
  Plus,
  Boxes,
  CalendarPlus,
  Home,
  Store,
  Settings,
  ChevronDown,
  RefreshCw,
  Sparkles,
  Droplets,
  Sun,
  Moon,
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

const getTimeGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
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
   SMALL STYLISH UI BLOCKS
========================================= */

function RecordStatBadge({ value = 0, label = "Records", tone = "emerald" }) {
  const styles =
    tone === "emerald"
      ? "bg-gradient-to-br from-emerald-50 to-teal-50/70 text-emerald-900 border-emerald-200/80 shadow-2xs"
      : "bg-gradient-to-br from-indigo-50 to-violet-50/70 text-indigo-900 border-indigo-200/80 shadow-2xs";
  return (
    <div
      className={`flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl border text-center ${styles}`}
    >
      <strong className="text-base font-extrabold leading-none tabular-nums">
        {formatNumber(value)}
      </strong>
      <span className="mt-1 text-[9px] font-bold uppercase tracking-wider opacity-80">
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
  const { t: amritStaticT } = useAmritStaticLanguage();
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
    <div className="min-w-0 rounded-2xl border border-[#ECEAE2] bg-gradient-to-br from-[#FAF9F5] to-white p-3.5 shadow-2xs">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-indigo-700 shadow-2xs ring-1 ring-indigo-100">
            <Users size={11} /> Customer base
          </span>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <strong className="text-[21px] font-extrabold tracking-tight text-[#20223A] tabular-nums sm:text-[23px]">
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
        <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-800 ring-1 ring-indigo-100">
          {unlimited ? "∞" : `${Math.round(ratio)}%`}
        </span>
      </div>

      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80 p-0.5">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#20223A] via-[#3B4284] to-[#4F46E5] transition-all duration-700 ease-out"
          style={{ width: `${ratio}%` }}
        />
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-medium text-slate-600">
        <span className="inline-flex items-center gap-1">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          <strong className="font-bold text-emerald-700">{formatNumber(active)}</strong>{" " + amritStaticT("Active")}</span>
        <span className="inline-flex items-center gap-1">
          <span className="size-1.5 rounded-full bg-slate-400" />
          <strong className="font-bold text-slate-800">{formatNumber(archived)}</strong>{" " + amritStaticT("Archived")}</span>
        <span className="text-slate-400">· {planName}</span>
      </div>
    </div>
  );
}

function AnnouncementBanner({ announcement, onOpen }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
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
    <section className="overflow-hidden rounded-[22px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.05)] transition-transform duration-200 active:scale-[0.99]">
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
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171B35]/85 via-[#171B35]/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3.5 text-white">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider backdrop-blur-xs">
                  <Megaphone size={10} /> Announcement
                </span>
                <p className="mt-1 truncate text-xs font-bold sm:text-sm">{title}</p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-[10px] font-bold text-[#20223A] shadow-xs transition group-hover:bg-indigo-600 group-hover:text-white">{amritStaticT("Details") + " "}<ArrowRight size={11} />
              </span>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-amber-50/70 via-white to-indigo-50/40 p-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100/80 text-amber-800 ring-1 ring-amber-200/80">
                <Megaphone size={18} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#20223A] sm:text-sm">{title}</p>
                {validUntil && (
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    Valid until {formatDate(validUntil)}
                  </p>
                )}
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-indigo-700 shadow-2xs ring-1 ring-indigo-100">{amritStaticT("View") + " "}<ArrowRight size={12} />
            </span>
          </div>
        )}
      </button>
    </section>
  );
}

function MobileFilterSelect({ value, onChange, options, label }) {
  return (
    <label className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#E7E5DE] bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-700 shadow-2xs transition hover:border-indigo-300">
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
      className={`min-w-0 rounded-[22px] border border-[#E6E4DD] bg-white p-4 shadow-[0_6px_24px_rgba(32,34,58,0.04)] sm:p-5 ${className}`}
    >
      <div className="mb-3.5 flex flex-wrap items-start justify-between gap-2 sm:mb-4 sm:gap-3">
        <div>
          <h2 className="text-[14px] font-extrabold tracking-[-0.02em] text-[#20223A] sm:text-[15px]">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-[11px] leading-4 text-slate-500 sm:text-xs">{subtitle}</p>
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
  accentBorder = "border-t-indigo-500",
  badgeText,
  onClick,
}) {
  const content = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="text-[11px] font-bold text-slate-500 sm:text-xs">{title}</p>
          {badgeText && (
            <span className="rounded-full bg-[#FAF9F5] px-1.5 py-0.5 text-[9px] font-bold text-slate-600 ring-1 ring-slate-200/80">
              {badgeText}
            </span>
          )}
        </div>
        <p className="mt-2 break-words text-lg font-extrabold tracking-tight text-[#20223A] tabular-nums sm:text-[22px]">
          {value}
        </p>
        <p className="mt-1 hidden text-[11px] font-medium text-slate-400 sm:block">{subtitle}</p>
      </div>
      <div
        className={`shrink-0 rounded-2xl p-2.5 ring-1 ring-black/5 transition-transform duration-200 group-hover:scale-105 sm:p-3 ${color}`}
      >
        {icon}
      </div>
    </div>
  );

  if (!onClick) {
    return (
      <div
        className={`rounded-[22px] border border-[#E6E4DD] border-t-[3px] ${accentBorder} bg-white p-4 shadow-[0_6px_24px_rgba(32,34,58,0.04)] sm:p-5`}
      >
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group w-full rounded-[22px] border border-[#E6E4DD] border-t-[3px] ${accentBorder} bg-white p-4 text-left shadow-[0_6px_24px_rgba(32,34,58,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-[0_14px_30px_rgba(32,34,58,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 sm:p-5`}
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
      className={`inline-flex min-h-9.5 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all duration-200 sm:px-5 sm:py-2.5 ${active
        ? "bg-gradient-to-r from-[#20223A] to-[#34396B] text-white shadow-[0_8px_20px_rgba(32,34,58,0.28)]"
        : "text-slate-600 hover:bg-[#F5F4EF] hover:text-[#20223A]"
        }`}
    >
      {icon}
      {children}
    </button>
  );
}

function InfoPlaceholder({ icon, title, description }) {
  return (
    <div className="flex min-h-32 flex-col items-center justify-center rounded-2xl border border-dashed border-[#E6E4DD] bg-[#FAF9F5]/60 px-4 py-6 text-center">
      <div className="mb-2.5 rounded-2xl bg-white p-3 text-slate-400 shadow-2xs ring-1 ring-slate-100">
        {icon}
      </div>
      <p className="text-xs font-bold text-slate-800 sm:text-sm">{title}</p>
      <p className="mt-1 max-w-sm text-[11px] leading-4 text-slate-500">{description}</p>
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
              className={`rounded-2xl border border-[#E7E5DE]/90 bg-[#FAF9F5]/60 ${compactMobile ? "p-2.5" : "p-3 sm:p-4"
                }`}
            >
              {mobileDisplayColumns.map((column, columnIndex) => (
                <div
                  key={column.key}
                  className={`flex items-start justify-between gap-2 ${compactMobile ? "py-1" : "py-1.5"
                    } ${columnIndex === 0 ? "border-b border-slate-200/70 pb-2" : ""}`}
                >
                  <span className="min-w-0 text-[11px] font-medium text-slate-500 sm:text-xs">
                    {column.label}
                  </span>
                  <span
                    className={`min-w-0 max-w-[62%] break-words text-right text-xs text-[#20223A] sm:text-sm ${columnIndex === 0 ? "font-bold" : "font-semibold"
                      }`}
                  >
                    {getCellValue(row, column)}
                  </span>
                </div>
              ))}
            </article>
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-[#E7E5DE] bg-[#FAF9F5]/60 px-4 py-8 text-center text-xs text-slate-500">
            {emptyMessage}
          </div>
        )}
      </div>

      <div className="hidden overflow-x-auto rounded-2xl border border-[#E7E5DE] sm:block">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="bg-[#FAF9F5]">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`whitespace-nowrap px-3.5 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 ${column.align === "right" ? "text-right" : ""
                    }`}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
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
                <tr key={row.id || index} className="transition-colors hover:bg-[#FAF9F5]">
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`px-3.5 py-3 text-xs font-medium text-slate-700 ${column.align === "right" ? "text-right" : ""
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
  const { t: amritStaticT } = useAmritStaticLanguage();
  if (!categories.length) {
    return (
      <InfoPlaceholder
        icon={<Receipt size={24} />}
        title={amritStaticT("No expenses recorded")}
        description={amritStaticT("Your expense categories will appear here.")}
      />
    );
  }

  const total = categories.reduce((sum, item) => sum + Number(item.totalAmount || 0), 0);

  return (
    <div className="space-y-3.5">
      {categories.map((item, index) => (
        <div key={item.category} className="rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3">
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#20223A] sm:text-sm">
                {item.category}
              </p>
              <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                {item.transactionCount}{" " + amritStaticT("transactions")}</p>
            </div>
            <p className="shrink-0 text-xs font-extrabold text-[#20223A] tabular-nums sm:text-sm">
              {currency(item.totalAmount)}
            </p>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-200/70 p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all duration-500"
              style={{
                width: `${safePercent(item.totalAmount, total)}%`,
                opacity: Math.max(0.5, 1 - index * 0.08),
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
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("today");
  const [quickCreate, setQuickCreate] = useState(null);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);

    const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem("amrit_jal_sidebar_collapsed_v1") === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handleSidebarToggle = (event) => {
      setSidebarCollapsed(Boolean(event.detail?.collapsed));
    };
    window.addEventListener("amrit-jal-sidebar-collapsed", handleSidebarToggle);
    return () => {
      window.removeEventListener("amrit-jal-sidebar-collapsed", handleSidebarToggle);
    };
  }, []);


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

  const todayJarStats = useMemo(() => {
    const delivered = deliveries.reduce(
      (sum, row) => sum + Number(row.quantity || row.delivered_qty || 0),
      0
    );
    const returned = deliveries.reduce(
      (sum, row) => sum + Number(row.returned_qty || row.quantity_returned || 0),
      0
    );
    const value = deliveries.reduce((sum, row) => sum + Number(row.amount || 0), 0);
    return { delivered, returned, value };
  }, [deliveries]);

  const activePlanName =
    summary?.subscription?.planName ||
    summary?.subscription?.plan?.name ||
    "Current plan";
  const isPlanUnlimited = Boolean(summary?.subscription?.unlimited);
  const planCustomerLimit =
    summary?.subscription?.limit ?? summary?.subscription?.customerLimit ?? null;

  const tabs = [
    { id: "today", label: "Overview", icon: <CalendarDays size={17} /> },
    { id: "finance", label: "Finance", icon: <ChartNoAxesCombined size={17} /> },
    { id: "account", label: "My Business", icon: <Store size={17} /> },
  ];

  return (
    <main className="min-h-screen w-full overflow-x-clip bg-[#F4F5F8] px-3 pb-24 pt-2 font-sans text-[#20223A] antialiased sm:px-5 sm:py-6 lg:px-8 xl:px-10">
      <div className="relative mx-auto w-full max-w-[1720px] space-y-4 sm:space-y-6">
        {/* TOP STYLISH COMMAND HEADER */}
        <header className="relative overflow-hidden rounded-[22px] border border-[#E6E4DD] bg-gradient-to-r from-[#20223A] via-[#272A49] to-[#1B1D33] p-4 text-white shadow-[0_12px_32px_rgba(32,34,58,0.14)] sm:rounded-[26px] sm:px-6 sm:py-5">
          <div className="pointer-events-none absolute -right-12 -top-14 size-48 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 left-1/3 size-44 rounded-full bg-emerald-400/10 blur-3xl" />

          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-200 ring-1 ring-white/15">
                  <Sparkles size={11} /> {businessName}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-400/25">
                  <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
                  {activePlanName}
                </span>
              </div>

              <h1 className="mt-2 truncate text-lg font-extrabold tracking-tight text-white sm:text-2xl">
                {t(getTimeGreeting())}, {t("Welcome back")}
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-300 sm:text-xs">
                {formatDate(summary?.today || new Date().toISOString())} · {t("Daily water supply & cashflow command center")}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate("/deliveries/bulk")}
                className="hidden items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-white ring-1 ring-white/15 transition hover:bg-white/20 sm:inline-flex"
              >
                <ClipboardList size={15} />
                <span>{t("Bulk Delivery")}</span>
              </button>

              <button
                type="button"
                onClick={() => navigate("/invoices")}
                className="hidden items-center gap-1.5 rounded-xl bg-[#4F46E5] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#4338CA] sm:inline-flex"
              >
                <FileText size={15} />
                <span>{t("Invoices")}</span>
              </button>

              
            </div>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">{t("Dashboard could not be loaded")}</p>
              <p className="mt-1">{error}</p>
              <button type="button" onClick={loadDashboard} className="mt-2 font-semibold underline">
                {t("Try again")}
              </button>
            </div>
          </div>
        )}

        {/* OVERVIEW TAB (REDESIGNED + NORMAL CUSTOMER DUE AMOUNT) */}
        {activeTab === "today" && (
          <div className="space-y-4 md:space-y-5 lg:space-y-6">
            {/* MOBILE VIEW */}
            <div className="space-y-3.5 md:hidden">
              <AnnouncementBanner
                announcement={activeAnnouncement}
                onOpen={() => setSelectedAnnouncement(activeAnnouncement)}
              />

              {/* Mobile Today Pulse Card */}
              <section className="rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_24px_rgba(32,34,58,0.04)]">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => navigate("/payments")}
                    className="flex items-center gap-2.5 rounded-2xl border border-emerald-200/70 bg-gradient-to-r from-emerald-50/80 to-white p-2.5 text-left active:scale-[0.98]"
                  >
                    <span className="flex size-8.5 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                      <HandCoins size={15} />
                    </span>
                    <div className="min-w-0">
                      <span className="block truncate text-[10px] font-bold text-emerald-800">
                        {t("Collected today")}
                      </span>
                      <strong className="block truncate text-sm font-extrabold text-[#20223A] tabular-nums">
                        {currency(summary?.todayCollection)}
                      </strong>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate("/ledger")}
                    className="flex items-center gap-2.5 rounded-2xl border border-amber-200/70 bg-gradient-to-r from-amber-50/80 to-white p-2.5 text-left active:scale-[0.98]"
                  >
                    <span className="flex size-8.5 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                      <Wallet size={15} />
                    </span>
                    <div className="min-w-0">
                      <span className="block truncate text-[10px] font-bold text-amber-800">
                        {t("Customer due")}
                      </span>
                      <strong className="block truncate text-sm font-extrabold text-[#20223A] tabular-nums">
                        {currency(summary?.outstandingBalance)}
                      </strong>
                    </div>
                  </button>
                </div>

                {/* Today Jar Circulation Mini Bar */}
                <div className="mt-2.5 flex items-center justify-between rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] px-3 py-2 text-[11px]">
                  <span className="flex items-center gap-1.5 font-bold text-[#20223A]">
                    <Droplets size={14} className="text-sky-600" /> {t("Today Jars:")}
                  </span>
                  <span className="font-semibold text-slate-600 tabular-nums">
                    <strong className="font-extrabold text-sky-700">
                      {formatNumber(todayJarStats.delivered)}
                    </strong>{" "}
                    Del ·{" "}
                    <strong className="font-extrabold text-emerald-700">
                      {formatNumber(todayJarStats.returned)}
                    </strong>{" "}{amritStaticT("Ret")}</span>
                </div>
              </section>

              {/* Quick Create Strip */}
              <section className="rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_24px_rgba(32,34,58,0.04)]">
                <div className="mb-2.5 flex items-center justify-between px-0.5">
                  <h2 className="text-[13px] font-extrabold tracking-tight text-[#20223A]">
                    {t("Quick Create")}
                  </h2>
                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-indigo-700">
                    {t("Tap to add")}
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
                        <span className="text-[10px] font-bold leading-3 text-[#20223A]">
                          {t(item.label)}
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
                  className="rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_6px_24px_rgba(32,34,58,0.04)]"
                >
                  <h3 className="mb-2.5 px-0.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    {t(group.groupTitle)}
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.path}
                          type="button"
                          onClick={() => navigate(item.path)}
                          className="flex min-h-[70px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] px-1.5 py-2 text-center transition-all duration-150 active:scale-[0.94] active:bg-white"
                        >
                          <span
                            className={`flex size-8.5 items-center justify-center rounded-xl ring-1 ${item.tone}`}
                          >
                            <Icon size={17} strokeWidth={2} />
                          </span>
                          <span className="line-clamp-2 break-words text-[9.5px] font-bold leading-3 text-[#20223A]">
                            {t(item.label)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>

            {/* TABLET & DESKTOP VIEW */}
            <div className="hidden space-y-4 md:block lg:space-y-5">
              <AnnouncementBanner
                announcement={activeAnnouncement}
                onOpen={() => setSelectedAnnouncement(activeAnnouncement)}
              />

              {/* 1. SLIM HORIZONTAL KPI RIBBON */}
              <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {[
                  {
                    title: "Collected today",
                    badge: `${summary?.todayPaymentCount ?? 0} txns`,
                    value: currency(summary?.todayCollection),
                    icon: <HandCoins size={17} />,
                    route: "/payments",
                    cardBg: "border-emerald-200/80 bg-gradient-to-r from-emerald-50/75 to-white hover:border-emerald-300",
                    iconBg: "bg-emerald-100 text-emerald-700",
                    badgeBg: "bg-emerald-100/80 text-emerald-800",
                  },
                  {
                    title: "Expenses today",
                    badge: `${summary?.todayExpenseCount ?? 0} txns`,
                    value: currency(summary?.todayExpenses),
                    icon: <Receipt size={17} />,
                    route: "/expenses",
                    cardBg: "border-rose-200/80 bg-gradient-to-r from-rose-50/75 to-white hover:border-rose-300",
                    iconBg: "bg-rose-100 text-rose-700",
                    badgeBg: "bg-rose-100/80 text-rose-800",
                  },
                  {
                    title: "Customer due",
                    badge: "Ledger",
                    value: currency(summary?.outstandingBalance),
                    icon: <Wallet size={17} />,
                    route: "/ledger",
                    cardBg: "border-amber-200/80 bg-gradient-to-r from-amber-50/75 to-white hover:border-amber-300",
                    iconBg: "bg-amber-100 text-amber-700",
                    badgeBg: "bg-amber-100/80 text-amber-800",
                  },
                  {
                    title: "Security deposit",
                    badge: `${formatNumber(securityDepositCount)} held`,
                    value: currency(securityDepositTotal),
                    icon: <ShieldCheck size={17} />,
                    route: "/customers",
                    cardBg: "border-indigo-200/80 bg-gradient-to-r from-indigo-50/75 to-white hover:border-indigo-300",
                    iconBg: "bg-indigo-100 text-indigo-700",
                    badgeBg: "bg-indigo-100/80 text-indigo-800",
                  },
                ].map((kpi) => (
                  <button
                    key={kpi.title}
                    type="button"
                    onClick={() => navigate(kpi.route)}
                    className={`group flex min-w-0 items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.98] ${kpi.cardBg}`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex size-9 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${kpi.iconBg}`}
                      >
                        {kpi.icon}
                      </span>
                      <div className="min-w-0">
                        <span className="block truncate text-[10.5px] font-bold text-slate-500">
                          {t(kpi.title)}
                        </span>
                        <strong className="mt-0.5 block truncate text-[16px] font-extrabold leading-tight text-[#20223A] tabular-nums">
                          {kpi.value}
                        </strong>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold ${kpi.badgeBg}`}
                    >
                      {kpi.badge}
                    </span>
                  </button>
                ))}
              </section>

              {/* 2. DAILY OPERATIONS & JAR PULSE STRIP */}
              <section className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E6E4DD] bg-gradient-to-r from-sky-50/40 via-white to-white px-4 py-3 shadow-2xs">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-9.5 shrink-0 items-center justify-center rounded-xl bg-sky-100/80 text-sky-700 ring-1 ring-sky-200/70">
                      <Droplets size={18} />
                    </span>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Today&apos;s Jar Flow
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold text-[#20223A] tabular-nums">
                        {formatNumber(todayJarStats.delivered)} Delivered ·{" "}
                        <span className="text-emerald-700">
                          {formatNumber(todayJarStats.returned)}{" " + amritStaticT("Returned")}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/jars")}
                    className="rounded-xl bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-800 transition hover:bg-sky-600 hover:text-white"
                  >{amritStaticT("Jars")}</button>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E6E4DD] bg-gradient-to-r from-indigo-50/40 via-white to-white px-4 py-3 shadow-2xs">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-9.5 shrink-0 items-center justify-center rounded-xl bg-indigo-100/80 text-indigo-700 ring-1 ring-indigo-200/70">
                      <Truck size={18} />
                    </span>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Today&apos;s Dispatch Value
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold text-[#20223A] tabular-nums">
                        {currency(todayJarStats.value)}{" "}
                        <span className="text-xs font-semibold text-slate-500">
                          ({deliveries.length} orders)
                        </span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/deliveries")}
                    className="rounded-xl bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-800 transition hover:bg-indigo-600 hover:text-white"
                  >{amritStaticT("Log")}</button>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E6E4DD] bg-gradient-to-r from-emerald-50/40 via-white to-white px-4 py-3 shadow-2xs">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-9.5 shrink-0 items-center justify-center rounded-xl bg-emerald-100/80 text-emerald-700 ring-1 ring-emerald-200/70">
                      <Users size={18} />
                    </span>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Active Customer Base
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold text-[#20223A] tabular-nums">
                        {formatNumber(activeCustomersCount)}{" "}
                        <span className="text-xs font-semibold text-slate-500">{amritStaticT("of") + " "}{formatNumber(totalCustomersCount)} total
                        </span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/customers")}
                    className="rounded-xl bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-600 hover:text-white"
                  >{amritStaticT("Directory")}</button>
                </div>
              </section>

              {/* 3. MAIN 2-COLUMN WORKSPACE */}
              <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_360px]">
                <div className="min-w-0 space-y-5">
                  {/* REDESIGNED TODAY'S DELIVERY REGISTER */}
                  <div className="overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_26px_rgba(32,34,58,0.04)]">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] bg-gradient-to-r from-[#FAF9F5] via-white to-sky-50/30 px-4 py-3.5 sm:px-5">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-sky-200/70">
                          <Truck size={16} />
                        </span>
                        <div>
                          <h2 className="text-[14px] font-extrabold tracking-tight text-[#20223A] sm:text-[15px]">{amritStaticT("Today's delivery register")}</h2>
                          <p className="text-[10px] text-slate-500 sm:text-[11px]">
                            Latest delivery records · {formatDate(summary?.today)}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => navigate("/deliveries")}
                        className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-3 py-1.5 text-[11px] font-bold text-sky-800 transition-all hover:bg-sky-600 hover:text-white"
                      >
                        <span>View all</span>
                        <ArrowRight size={12} />
                      </button>
                    </div>

                    <div className="p-4 sm:p-5">
                      <DataTable
                        loading={loading}
                        rows={deliveries}
                        emptyMessage="No deliveries recorded today."
                        columns={[
                          {
                            key: "customerName",
                            label: "Customer",
                            render: (row) => (
                              <span className="font-bold text-[#20223A]">{row.customerName}</span>
                            ),
                          },
                          {
                            key: "quantity",
                            label: "Quantity",
                            align: "right",
                            render: (row) => (
                              <span className="inline-flex rounded-lg bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-800 tabular-nums">
                                {formatNumber(row.quantity)}{" " + amritStaticT("jars")}</span>
                            ),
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
                            render: (row) => (
                              <span className="font-extrabold text-[#20223A] tabular-nums">
                                {currency(row.amount)}
                              </span>
                            ),
                          },
                        ]}
                      />
                    </div>
                  </div>

                  {/* REDESIGNED CUSTOMER DUES & RECOVERY HEALTH (NORMAL DUE AMOUNT) */}
                  {(() => {
                    const totalDue = Math.max(0, Number(summary?.outstandingBalance) || 0);
                    const totalCollected = Math.max(0, Number(totalPaymentsAmount) || 0);
                    const recoveryRate = safePercent(
                      totalCollected,
                      Math.max(totalCollected + totalDue, 1)
                    );

                    return (
                      <div className="overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_26px_rgba(32,34,58,0.04)]">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] bg-gradient-to-r from-[#FAF9F5] via-white to-amber-50/40 px-4 py-3.5 sm:px-5">
                          <div className="flex items-center gap-2.5">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200/70">
                              <BookOpen size={16} />
                            </span>
                            <div>
                              <h2 className="text-[14px] font-extrabold tracking-tight text-[#20223A] sm:text-[15px]">{amritStaticT("Customer Dues & Recovery Health")}</h2>
                              <p className="text-[10px] text-slate-500 sm:text-[11px]">
                                Overall customer balance due across ledger accounts
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => navigate("/ledger")}
                            className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-900 transition-all hover:bg-amber-600 hover:text-white"
                          >
                            <span>Open ledger</span>
                            <ArrowRight size={13} />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center">
                          {/* Primary Normal Customer Due Card */}
                          <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/70 via-[#FAF9F5] to-white p-4 sm:p-5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-amber-800">
                                <span className="size-2 animate-pulse rounded-full bg-amber-500" />
                                Total Customer Due
                              </span>
                              <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700 ring-1 ring-emerald-200/80 tabular-nums">
                                {Math.round(recoveryRate)}% Recovered
                              </span>
                            </div>

                            <p className="mt-2 text-[28px] font-black leading-none tracking-tight text-[#20223A] tabular-nums lg:text-[32px]">
                              {currency(totalDue)}
                            </p>
                            <p className="mt-1.5 text-[11px] font-medium text-slate-500">
                              Net pending dues across{" "}
                              <strong className="font-bold text-[#20223A]">
                                {formatNumber(activeCustomersCount)}
                              </strong>{" "}
                              active customers
                            </p>

                            <div className="mt-4">
                              <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold text-slate-600">
                                <span className="text-emerald-700">
                                  Collected: {currency(totalCollected)}
                                </span>
                                <span className="text-amber-800">{amritStaticT("Due:") + " "}{currency(totalDue)}
                                </span>
                              </div>
                              <div className="h-2.5 overflow-hidden rounded-full bg-amber-100/80 p-0.5">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-700 ease-out"
                                  style={{ width: `${recoveryRate}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          {/* Right 2 Actionable Recovery Cards */}
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                            <button
                              type="button"
                              onClick={() => navigate("/payments")}
                              className="group flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50/75 via-emerald-50/30 to-white p-3.5 text-left transition-all hover:border-emerald-300 hover:shadow-xs"
                            >
                              <div className="flex items-center gap-3">
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                                  <HandCoins size={18} />
                                </span>
                                <div>
                                  <p className="text-[11px] font-bold text-emerald-800">
                                    Today&apos;s Collection
                                  </p>
                                  <p className="mt-0.5 text-lg font-extrabold text-[#20223A] tabular-nums">
                                    {currency(summary?.todayCollection)}
                                  </p>
                                </div>
                              </div>
                              <ArrowRight
                                size={15}
                                className="text-emerald-700 transition-transform group-hover:translate-x-0.5"
                              />
                            </button>

                            <button
                              type="button"
                              onClick={() => navigate("/whatsapp")}
                              className="group flex items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/75 via-indigo-50/30 to-white p-3.5 text-left transition-all hover:border-indigo-300 hover:shadow-xs"
                            >
                              <div className="flex items-center gap-3">
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                                  <MessageCircle size={18} />
                                </span>
                                <div>
                                  <p className="text-[11px] font-bold text-indigo-800">
                                    Send Due Reminders
                                  </p>
                                  <p className="mt-0.5 text-xs font-semibold text-slate-600">
                                    Notify customers on WhatsApp
                                  </p>
                                </div>
                              </div>
                              <ArrowRight
                                size={15}
                                className="text-indigo-700 transition-transform group-hover:translate-x-0.5"
                              />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* REDESIGNED RECENT PAYMENT ACTIVITY */}
                  <div className="overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_26px_rgba(32,34,58,0.04)]">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] bg-gradient-to-r from-[#FAF9F5] via-white to-emerald-50/30 px-4 py-3.5 sm:px-5">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
                          <HandCoins size={16} />
                        </span>
                        <div>
                          <h2 className="text-[14px] font-extrabold tracking-tight text-[#20223A] sm:text-[15px]">{amritStaticT("Recent payment activity")}</h2>
                          <p className="text-[10px] text-slate-500 sm:text-[11px]">
                            Today&apos;s latest customer collections
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => navigate("/payments")}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-800 transition-all hover:bg-emerald-600 hover:text-white"
                      >
                        <span>View all</span>
                        <ArrowRight size={12} />
                      </button>
                    </div>

                    <div className="p-4 sm:p-5">
                      {payments.length ? (
                        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                          {payments.map((row) => (
                            <div
                              key={row.id}
                              className="flex items-center justify-between gap-3 rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-3 transition-all hover:border-emerald-200 hover:bg-white"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
                                  <ArrowDownLeft size={17} />
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-extrabold text-[#20223A]">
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
                          title={amritStaticT("No payments today")}
                          description={amritStaticT("New customer collections will appear here.")}
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* REDESIGNED STICKY RIGHT SIDEBAR */}
                <aside className="min-w-0 space-y-4 xl:sticky xl:top-6 xl:self-start">
                  <section className="overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_26px_rgba(32,34,58,0.04)]">
                    <div className="flex items-center justify-between border-b border-[#F1EFEA] bg-gradient-to-r from-[#FAF9F5] via-white to-indigo-50/30 px-4 py-3">
                      <div>
                        <h3 className="text-[13px] font-extrabold tracking-tight text-[#20223A]">{amritStaticT("Quick actions")}</h3>
                        <p className="text-[10px] text-slate-500">One-click daily entries</p>
                      </div>
                      <span className="flex size-7.5 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
                        <Plus size={14} />
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 p-3.5">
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
                              {t(item.label)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <div className="overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_26px_rgba(32,34,58,0.04)]">
                    <div className="flex items-center justify-between border-b border-[#F1EFEA] bg-gradient-to-r from-[#FAF9F5] via-white to-violet-50/30 px-4 py-3">
                      <div>
                        <h3 className="text-[13px] font-extrabold tracking-tight text-[#20223A]">{amritStaticT("Today's agenda")}</h3>
                        <p className="text-[10px] text-slate-500">
                          {events.length} events scheduled
                        </p>
                      </div>
                      <span className="flex size-8 items-center justify-center rounded-xl bg-violet-50 text-violet-700 ring-1 ring-violet-100">
                        <CalendarDays size={15} />
                      </span>
                    </div>

                    <div className="p-3.5">
                      {events.length ? (
                        <div className="space-y-2">
                          {events.map((event) => (
                            <div
                              key={event.id}
                              className="rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3"
                            >
                              <p className="text-xs font-extrabold text-[#20223A]">{event.title}</p>
                              {(event.startTime || event.endTime) && (
                                <p className="mt-1 flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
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
                          title={amritStaticT("Nothing scheduled today")}
                          description={amritStaticT("Events you schedule will appear here.")}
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
                    </div>
                  </div>
                </aside>
              </section>

              {/* 4. REDESIGNED BOTTOM 3 OPERATIONAL CARDS */}
              <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <div className="overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_26px_rgba(32,34,58,0.04)]">
                  <div className="flex items-center justify-between border-b border-[#F1EFEA] bg-gradient-to-r from-[#FAF9F5] via-white to-amber-50/30 px-4 py-3">
                    <div>
                      <h3 className="text-[13px] font-extrabold text-[#20223A]">{amritStaticT("Delivery shifts")}</h3>
                      <p className="text-[10px] text-slate-500">Morning &amp; evening routes</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate("/routes")}
                      className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-800 transition hover:bg-indigo-600 hover:text-white"
                    >
                      <span>{amritStaticT("Routes")}</span>
                      <ArrowRight size={11} />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 p-4">
                    <div className="rounded-2xl border border-amber-200/70 bg-gradient-to-br from-amber-50/80 to-white p-3">
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-800">
                        <Sun size={13} />{" " + amritStaticT("Morning")}</span>
                      <p className="mt-1.5 text-sm font-extrabold text-[#20223A]">Primary Route</p>
                      <p className="mt-0.5 text-[10px] text-slate-500">Daily water supply</p>
                    </div>
                    <div className="rounded-2xl border border-indigo-200/70 bg-gradient-to-br from-indigo-50/80 to-white p-3">
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-indigo-800">
                        <Moon size={13} />{" " + amritStaticT("Evening")}</span>
                      <p className="mt-1.5 text-sm font-extrabold text-[#20223A]">Evening Route</p>
                      <p className="mt-0.5 text-[10px] text-slate-500">Secondary supply</p>
                    </div>
                  </div>
                </div>

                <div className="overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_26px_rgba(32,34,58,0.04)]">
                  <div className="flex items-center justify-between border-b border-[#F1EFEA] bg-gradient-to-r from-[#FAF9F5] via-white to-indigo-50/30 px-4 py-3">
                    <div>
                      <h3 className="text-[13px] font-extrabold text-[#20223A]">{amritStaticT("Inventory watch")}</h3>
                      <p className="text-[10px] text-slate-500">Active product pricing</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate("/products")}
                      className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-800 transition hover:bg-indigo-600 hover:text-white"
                    >
                      <span>{amritStaticT("Manage")}</span>
                      <ArrowRight size={11} />
                    </button>
                  </div>
                  <div className="p-4">
                    {products.length > 0 ? (
                      <div className="space-y-2">
                        {products.slice(0, 3).map((prod) => (
                          <div
                            key={prod.id}
                            className="flex items-center justify-between rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] px-3 py-2 text-xs"
                          >
                            <span className="truncate font-bold text-[#20223A]">{prod.name}</span>
                            <span className="shrink-0 font-extrabold text-indigo-700 tabular-nums">
                              {currency(prod.salePrice)}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <InfoPlaceholder
                        icon={<Package size={22} />}
                        title={amritStaticT("No products configured")}
                        description={amritStaticT("Add your water jars and dispensers in Products.")}
                      />
                    )}
                  </div>
                </div>

                <div className="overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_26px_rgba(32,34,58,0.04)]">
                  <div className="flex items-center justify-between border-b border-[#F1EFEA] bg-gradient-to-r from-[#FAF9F5] via-white to-emerald-50/30 px-4 py-3">
                    <div>
                      <h3 className="text-[13px] font-extrabold text-[#20223A]">{amritStaticT("Communication & alerts")}</h3>
                      <p className="text-[10px] text-slate-500">Reminders &amp; analytics</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate("/whatsapp")}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-800 transition hover:bg-emerald-600 hover:text-white"
                    >
                      <span>{amritStaticT("WhatsApp")}</span>
                      <ArrowRight size={11} />
                    </button>
                  </div>
                  <div className="space-y-2 p-4">
                    <button
                      type="button"
                      onClick={() => navigate("/monthly-card")}
                      className="flex w-full items-center justify-between rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] px-3 py-2.5 text-left text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-white"
                    >
                      <span className="flex items-center gap-2">
                        <FileSpreadsheet size={15} className="text-indigo-600" />
                        <span>Monthly Customer Cards</span>
                      </span>
                      <ArrowRight size={13} className="text-slate-400" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate("/reports")}
                      className="flex w-full items-center justify-between rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] px-3 py-2.5 text-left text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-white"
                    >
                      <span className="flex items-center gap-2">
                        <BarChart3 size={15} className="text-violet-600" />
                        <span>Business Analytics &amp; Reports</span>
                      </span>
                      <ArrowRight size={13} className="text-slate-400" />
                    </button>
                  </div>
                </div>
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
          const isPositiveCashflow = netCollection >= 0;

          return (
            <div className="space-y-4 sm:space-y-5 lg:space-y-6">
              {/* LIGHT FINANCE HEADER + COMPACT BENTO METRICS */}
              <section className="overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.05)] sm:rounded-[28px]">
                {/* Clean Light Header with Popup Quick Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1EFEA] bg-gradient-to-r from-[#FAF9F5] via-white to-indigo-50/30 px-4 py-3.5 sm:px-6 sm:py-4">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100 sm:size-11">
                      <ChartNoAxesCombined size={19} />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-[14px] font-extrabold tracking-tight text-[#20223A] sm:text-[17px]">{amritStaticT("Financial overview")}</h2>
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-indigo-700 ring-1 ring-indigo-100">{amritStaticT("Live")}</span>
                      </div>
                      <p className="mt-0.5 text-[10.5px] text-slate-500 sm:text-xs">
                        Cashflow, collections, expenses &amp; recovery health
                      </p>
                    </div>
                  </div>

                  {/* Right Pills & Popup Trigger Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/80 px-3 py-1.5 text-[10.5px] font-bold text-emerald-900 tabular-nums sm:text-[11px]">
                      <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                      Today: {currency(todayCollected)}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setQuickCreate({
                          label: "Record payment",
                          path: "/payments",
                          description:
                            "Open the customer payment form to record a new collection.",
                          icon: HandCoins,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-600 hover:text-white active:scale-95"
                    >
                      <Plus size={13} />{" " + amritStaticT("Payment")}</button>

                    <button
                      type="button"
                      onClick={() =>
                        setQuickCreate({
                          label: "Add expense",
                          path: "/expenses",
                          description:
                            "Open the expense form to log a new operational spend.",
                          icon: Receipt,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-xl bg-[#4F46E5] px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs transition hover:bg-[#4338CA] active:scale-95"
                    >
                      <Plus size={13} />{" " + amritStaticT("Expense")}</button>
                  </div>
                </div>

                {/* Slim Horizontal Ribbon Metrics Grid */}
                <div className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-2 lg:grid-cols-12">
                  {/* Slim Dark Net Collection Pill */}
                  <button
                    type="button"
                    onClick={() => navigate("/payments")}
                    className="group relative flex items-center justify-between gap-3 overflow-hidden rounded-xl border border-[#2C3054] bg-gradient-to-r from-[#20223A] via-[#272A49] to-[#17192C] px-3.5 py-2.5 text-left text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99] sm:col-span-2 lg:col-span-4"
                  >
                    <div className="pointer-events-none absolute -right-6 -top-8 size-24 rounded-full bg-indigo-500/25 blur-xl" />

                    <div className="relative flex min-w-0 items-center gap-2.5">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-indigo-200 ring-1 ring-white/15">
                        <Wallet size={16} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                            Net collection
                          </span>
                          <span
                            className={`rounded-full px-1.5 py-0.2 text-[8px] font-extrabold uppercase ${isPositiveCashflow
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-rose-500/20 text-rose-300"
                              }`}
                          >
                            {isPositiveCashflow ? "Surplus" : "Deficit"}
                          </span>
                        </div>
                        <strong className="mt-0.5 block truncate text-[17px] font-extrabold leading-tight text-white tabular-nums">
                          {currency(netCollection)}
                        </strong>
                      </div>
                    </div>

                    {/* Right Side Mini Efficiency Meter */}
                    <div className="relative w-20 shrink-0 text-right">
                      <span className="text-[9.5px] font-bold text-emerald-300 tabular-nums">
                        {collectionRate}% rec.
                      </span>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-emerald-400 transition-all duration-700"
                          style={{ width: `${collectionRate}%` }}
                        />
                      </div>
                    </div>
                  </button>

                  {/* 4 Slim Horizontal Metric Strips */}
                  <div className="grid grid-cols-2 gap-2 sm:col-span-2 sm:grid-cols-4 lg:col-span-8">
                    {[
                      {
                        label: "Earning",
                        value: financeTotals.earning,
                        icon: <TrendingUp size={15} />,
                        route: "/deliveries",
                        stripStyle:
                          "border-sky-200/80 bg-gradient-to-r from-sky-50/80 to-white hover:border-sky-300",
                        iconTone: "bg-sky-100 text-sky-700",
                      },
                      {
                        label: "Expense",
                        value: financeTotals.expense,
                        icon: <TrendingDown size={15} />,
                        route: "/expenses",
                        stripStyle:
                          "border-rose-200/80 bg-gradient-to-r from-rose-50/80 to-white hover:border-rose-300",
                        iconTone: "bg-rose-100 text-rose-700",
                      },
                      {
                        label: "Payment",
                        value: financeTotals.payment,
                        icon: <HandCoins size={15} />,
                        route: "/payments",
                        stripStyle:
                          "border-emerald-200/80 bg-gradient-to-r from-emerald-50/80 to-white hover:border-emerald-300",
                        iconTone: "bg-emerald-100 text-emerald-700",
                      },
                      {
                        label: "Outstanding",
                        value: Number(summary?.outstandingBalance) || 0,
                        icon: <CreditCard size={15} />,
                        route: "/ledger",
                        stripStyle:
                          "border-amber-200/80 bg-gradient-to-r from-amber-50/80 to-white hover:border-amber-300",
                        iconTone: "bg-amber-100 text-amber-700",
                      },
                    ].map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => navigate(item.route)}
                        className={`group flex min-w-0 items-center gap-2.5 rounded-xl border px-3 py-2 text-left shadow-2xs transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] ${item.stripStyle}`}
                      >
                        <span
                          className={`flex size-8 shrink-0 items-center justify-center rounded-lg transition-transform group-hover:scale-105 ${item.iconTone}`}
                        >
                          {item.icon}
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="block truncate text-[10px] font-bold text-slate-500">
                            {t(item.label)}
                          </span>
                          <strong className="block truncate text-[14px] font-extrabold leading-tight text-[#20223A] tabular-nums sm:text-[15px]">
                            {currency(item.value)}
                          </strong>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

              </section>

              {/* ANALYTICS ROW: EXPENSES & TOP SELLING PRODUCTS */}
              <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {/* Expenses by Category Card */}
                <div className="min-w-0 overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_26px_rgba(32,34,58,0.04)]">
                  <div className="flex items-center justify-between gap-2 border-b border-[#F1EFEA] bg-gradient-to-r from-rose-50/50 via-white to-white px-4 py-3.5 sm:px-5">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700 ring-1 ring-rose-200/70">
                        <Receipt size={16} />
                      </span>
                      <div>
                        <h3 className="text-[14px] font-extrabold tracking-tight text-[#20223A] sm:text-[15px]">{amritStaticT("Expenses by Category")}</h3>
                        <p className="text-[10px] text-slate-500 sm:text-[11px]">
                          Operational spend breakdown
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate("/expenses")}
                      className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-800 transition-all hover:bg-rose-600 hover:text-white"
                    >
                      <span>View all</span>
                      <ArrowRight size={12} />
                    </button>
                  </div>

                  <div className="p-4 sm:p-5">
                    <ExpenseCategoryList categories={summary?.expensesByCategory || []} />
                  </div>
                </div>

                {/* Top Selling Products Card */}
                <div className="min-w-0 overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_26px_rgba(32,34,58,0.04)]">
                  <div className="flex items-center justify-between gap-2 border-b border-[#F1EFEA] bg-gradient-to-r from-indigo-50/50 via-white to-white px-4 py-3.5 sm:px-5">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/70">
                        <Package size={16} />
                      </span>
                      <div>
                        <h3 className="text-[14px] font-extrabold tracking-tight text-[#20223A] sm:text-[15px]">{amritStaticT("Top Selling Products")}</h3>
                        <p className="text-[10px] text-slate-500 sm:text-[11px]">
                          Ranked by net delivered revenue
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate("/products")}
                      className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1.5 text-[11px] font-bold text-indigo-800 transition-all hover:bg-indigo-600 hover:text-white"
                    >
                      <span>Catalog</span>
                      <ArrowRight size={12} />
                    </button>
                  </div>

                  <div className="p-4 sm:p-5">
                    {summary?.topSellingProducts?.length ? (
                      <div className="space-y-3">
                        {summary.topSellingProducts.map((product, index) => {
                          const sharePercent = Math.max(
                            8,
                            Math.round(
                              (Number(product.netSales || 0) / topProductMaxSales) * 100
                            )
                          );
                          const rankStyle =
                            index === 0
                              ? "bg-gradient-to-br from-amber-100 to-amber-200/70 text-amber-950 ring-1 ring-amber-300/80"
                              : index === 1
                                ? "bg-gradient-to-br from-indigo-100 to-indigo-200/70 text-indigo-950 ring-1 ring-indigo-300/80"
                                : index === 2
                                  ? "bg-gradient-to-br from-orange-100 to-amber-100 text-orange-950 ring-1 ring-orange-200"
                                  : "bg-[#F4F3EE] text-slate-600 ring-1 ring-slate-200/70";

                          return (
                            <div
                              key={product.productId}
                              className="rounded-2xl border border-[#ECEAE2] bg-gradient-to-r from-[#FAF9F5] to-white p-3.5 transition-all hover:border-indigo-200"
                            >
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-3">
                                  <span
                                    className={`flex size-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold shadow-2xs ${rankStyle}`}
                                  >
                                    #{index + 1}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="truncate text-[13px] font-extrabold text-[#20223A]">
                                      {product.productName}
                                    </p>
                                    <p className="mt-0.5 text-[10.5px] text-slate-500">{amritStaticT("Delivered:")}{" "}
                                      <span className="font-bold text-slate-700">
                                        {formatNumber(product.netQuantity)} {product.unit}
                                      </span>
                                    </p>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <p className="shrink-0 text-[13.5px] font-extrabold text-[#20223A] tabular-nums">
                                    {currency(product.netSales)}
                                  </p>
                                  <span className="text-[9.5px] font-bold text-indigo-600 tabular-nums">
                                    {sharePercent}% share
                                  </span>
                                </div>
                              </div>
                              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/70 p-0.5">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#20223A] via-[#3B4284] to-[#4F46E5] transition-all duration-500"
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
                        title={amritStaticT("No product sales data")}
                        description={amritStaticT("Product-wise sales will appear after delivery items are recorded.")}
                      />
                    )}
                  </div>
                </div>
              </section>

              {/* TODAY'S PAYMENT HISTORY */}
              <div className="min-w-0 overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_26px_rgba(32,34,58,0.04)]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] bg-gradient-to-r from-emerald-50/50 via-white to-white px-4 py-3.5 sm:px-5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
                      <HandCoins size={16} />
                    </span>
                    <div>
                      <h3 className="text-[14px] font-extrabold tracking-tight text-[#20223A] sm:text-[15px]">{amritStaticT("Today's Payment History")}</h3>
                      <p className="text-[10px] text-slate-500 sm:text-[11px]">
                        Latest customer collections · {payments.length}{" " + amritStaticT("entries")}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate("/payments")}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-800 transition-all hover:bg-emerald-600 hover:text-white"
                  >
                    <span>All payments</span>
                    <ArrowRight size={12} />
                  </button>
                </div>

                <div className="p-4 sm:p-5">
                  <DataTable
                    loading={loading}
                    rows={payments}
                    emptyMessage="No payments recorded today."
                    columns={[
                      {
                        key: "customerName",
                        label: "Customer Name",
                        render: (row) => (
                          <span className="font-bold text-[#20223A]">{row.customerName}</span>
                        ),
                      },
                      { key: "date", label: "Payment Date", render: (row) => formatDate(row.date) },
                      {
                        key: "method",
                        label: "Payment Method",
                        render: (row) => (
                          <span className="inline-flex rounded-lg bg-[#FAF9F5] px-2 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200/80">
                            {row.method || "Cash"}
                          </span>
                        ),
                      },
                      {
                        key: "amount",
                        label: "Amount",
                        align: "right",
                        render: (row) => (
                          <span className="font-extrabold text-emerald-700 tabular-nums">
                            +{currency(row.amount)}
                          </span>
                        ),
                      },
                    ]}
                  />
                </div>
              </div>
            </div>
          );
        })()}










        {/* MY BUSINESS TAB (REDESIGNED + 2 NEW SECTIONS) */}

        {activeTab === "account" && (
          <div className="space-y-4 sm:space-y-5 lg:space-y-6">
            {/* 1. COMPACT HORIZONTAL KPI RIBBON */}
            <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
              {[
                {
                  label: "Payment today",
                  value: currency(summary?.todayCollection),
                  icon: <HandCoins size={16} />,
                  route: "/payments",
                  strip: "border-emerald-200/80 bg-gradient-to-r from-emerald-50/75 to-white hover:border-emerald-300",
                  iconTone: "bg-emerald-100 text-emerald-700",
                },
                {
                  label: "Security deposit",
                  value: currency(securityDepositTotal),
                  icon: <ShieldCheck size={16} />,
                  route: "/customers",
                  strip: "border-indigo-200/80 bg-gradient-to-r from-indigo-50/75 to-white hover:border-indigo-300",
                  iconTone: "bg-indigo-100 text-indigo-700",
                },
                {
                  label: "Expenses today",
                  value: currency(summary?.todayExpenses),
                  icon: <Receipt size={16} />,
                  route: "/expenses",
                  strip: "border-rose-200/80 bg-gradient-to-r from-rose-50/75 to-white hover:border-rose-300",
                  iconTone: "bg-rose-100 text-rose-700",
                },
                {
                  label: "Total customers",
                  value: formatNumber(summary?.totalCustomers),
                  icon: <Users size={16} />,
                  route: "/customers",
                  strip: "border-violet-200/80 bg-gradient-to-r from-violet-50/75 to-white hover:border-violet-300",
                  iconTone: "bg-violet-100 text-violet-700",
                },
              ].map((kpi) => (
                <button
                  key={kpi.label}
                  type="button"
                  onClick={() => navigate(kpi.route)}
                  className={`group flex min-w-0 items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left shadow-2xs transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] sm:px-3.5 sm:py-3 ${kpi.strip}`}
                >
                  <span
                    className={`flex size-8.5 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${kpi.iconTone}`}
                  >
                    {kpi.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-[10px] font-bold text-slate-500">
                      {t(kpi.label)}
                    </span>
                    <strong className="mt-0.5 block truncate text-[14px] font-extrabold leading-tight text-[#20223A] tabular-nums sm:text-[16px]">
                      {kpi.value}
                    </strong>
                  </div>
                </button>
              ))}
            </section>

            {/* 2. PLAN USAGE + WALLET + BUSINESS ACTIVITY */}
            <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12">
              <section className="overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_26px_rgba(32,34,58,0.04)] lg:col-span-7">
                <div className="flex items-center justify-between gap-2 border-b border-[#F1EFEA] bg-gradient-to-r from-[#FAF9F5] via-white to-indigo-50/30 px-4 py-3 sm:px-5">
                  <div>
                    <h3 className="text-[14px] font-extrabold tracking-tight text-[#20223A] sm:text-[15px]">{amritStaticT("Plan & account usage")}</h3>
                    <p className="text-[10px] text-slate-500 sm:text-[11px]">
                      Subscription capacity &amp; wallet overview
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/subscription")}
                    className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50 px-3 py-1 text-[10px] font-extrabold text-indigo-800 transition hover:bg-indigo-600 hover:text-white"
                  >
                    <span className="size-1.5 rounded-full bg-indigo-600" />
                    {activePlanName}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5">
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
                    className="group flex w-full flex-col justify-between rounded-2xl border border-indigo-200/70 bg-gradient-to-br from-[#EEF0FF] via-[#F5F6FF] to-white p-3.5 text-left shadow-2xs transition-all hover:border-indigo-300 active:scale-[0.98]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-700 ring-1 ring-indigo-100 transition group-hover:scale-105">
                        <Wallet size={18} />
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-indigo-800 ring-1 ring-indigo-100">{amritStaticT("History") + " "}<ArrowRight size={11} />
                      </span>
                    </div>

                    <div className="mt-3">
                      <span className="block text-[9.5px] font-bold uppercase tracking-wider text-indigo-700/80">
                        Wallet balance
                      </span>
                      <strong className="mt-0.5 block truncate text-[18px] font-extrabold tracking-tight text-[#20223A] tabular-nums sm:text-[20px]">
                        {summary?.walletBalance == null
                          ? "Not linked"
                          : currency(summary.walletBalance)}
                      </strong>
                    </div>
                  </button>
                </div>
              </section>

              <section className="flex flex-col justify-between overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_26px_rgba(32,34,58,0.04)] lg:col-span-5">
                <div className="flex items-center justify-between border-b border-[#F1EFEA] bg-gradient-to-r from-[#FAF9F5] via-white to-violet-50/30 px-4 py-3 sm:px-5">
                  <div>
                    <h3 className="text-[14px] font-extrabold tracking-tight text-[#20223A] sm:text-[15px]">{amritStaticT("Business activity")}</h3>
                    <p className="text-[10px] text-slate-500 sm:text-[11px]">
                      Live events &amp; customer status
                    </p>
                  </div>
                  <span className="flex size-8.5 items-center justify-center rounded-xl bg-violet-50 text-violet-700 ring-1 ring-violet-100">
                    <CalendarDays size={16} />
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-2.5 text-center">
                      <span className="block text-[9.5px] font-bold text-slate-500">
                        Today events
                      </span>
                      <strong className="mt-1 block text-[18px] font-extrabold text-[#20223A] tabular-nums">
                        {events.length}
                      </strong>
                    </div>
                    <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/40 p-2.5 text-center">
                      <span className="block text-[9.5px] font-bold text-emerald-700">{amritStaticT("Active")}</span>
                      <strong className="mt-1 block text-[18px] font-extrabold text-emerald-800 tabular-nums">
                        {formatNumber(activeCustomersCount)}
                      </strong>
                    </div>
                    <div className="rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-2.5 text-center">
                      <span className="block text-[9.5px] font-bold text-slate-500">{amritStaticT("Archived")}</span>
                      <strong className="mt-1 block text-[18px] font-extrabold text-slate-700 tabular-nums">
                        {formatNumber(archivedCustomersCount)}
                      </strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate("/events")}
                    className="mt-3.5 flex w-full items-center justify-between rounded-xl border border-violet-200/70 bg-violet-50/60 px-3.5 py-2 text-[11px] font-bold text-violet-900 transition-all hover:bg-violet-600 hover:text-white"
                  >
                    <span>Manage event bookings</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </section>
            </div>

            {/* 3. COMPLETELY REDESIGNED FINANCE SNAPSHOT (SPLIT EXECUTIVE LEDGER UI) */}
            <section className="overflow-hidden rounded-[26px] border border-[#E6E4DD] bg-white shadow-[0_10px_30px_rgba(32,34,58,0.05)]">
              {/* Top Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] bg-[#FAF9F5] px-4 py-3.5 sm:px-6">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9.5 shrink-0 items-center justify-center rounded-xl bg-[#20223A] text-white shadow-2xs">
                    <ChartNoAxesCombined size={17} />
                  </span>
                  <div>
                    <h3 className="text-[14px] font-extrabold tracking-tight text-[#20223A] sm:text-[16px]">{amritStaticT("Finance Snapshot")}</h3>
                    <p className="text-[10px] text-slate-500 sm:text-[11px]">
                      Real-time cashflow, billing recovery &amp; expense pulse
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => navigate("/ledger")}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-[10.5px] font-bold text-[#20223A] shadow-2xs transition hover:border-indigo-300 hover:text-indigo-700"
                  >
                    <BookOpen size={12} />{" " + amritStaticT("Full Ledger")}</button>
                </div>
              </div>

              <div className="space-y-4 p-4 sm:p-5 lg:p-6">
                {/* ROW 1: SPLIT P&L COMPARISON + COLLECTIONS SPOTLIGHT */}
                <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
                  {/* Left 7 Cols: Profit & Loss Visual Split */}
                  {(() => {
                    const netProfit = filteredProfitEarning - filteredProfitExpense;
                    const isSurplus = netProfit >= 0;
                    const maxVal = Math.max(filteredProfitEarning, filteredProfitExpense, 1);
                    const earnPct = Math.round((filteredProfitEarning / maxVal) * 100);
                    const expPct = Math.round((filteredProfitExpense / maxVal) * 100);

                    return (
                      <div className="flex flex-col justify-between rounded-2xl border border-[#ECEAE2] bg-gradient-to-br from-[#FAF9F5] via-white to-indigo-50/25 p-4 lg:col-span-7">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[12px] font-extrabold uppercase tracking-wider text-slate-500">
                              Net P&amp;L
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[9.5px] font-extrabold uppercase ${isSurplus
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-rose-100 text-rose-800"
                                }`}
                            >
                              {isSurplus ? "Net Surplus" : "Net Deficit"}
                            </span>
                          </div>

                          <MobileFilterSelect
                            label="Profit and loss date range"
                            value={profitDateFilter}
                            onChange={setProfitDateFilter}
                            options={DATE_FILTER_OPTIONS}
                          />
                        </div>

                        <div className="mt-2.5 flex items-baseline justify-between gap-2">
                          <strong
                            className={`text-[24px] font-black tracking-tight tabular-nums sm:text-[28px] ${isSurplus ? "text-[#20223A]" : "text-rose-700"
                              }`}
                          >
                            {currency(netProfit)}
                          </strong>
                          <span className="text-[10.5px] font-semibold text-slate-400">
                            Earning − Expense
                          </span>
                        </div>

                        {/* Horizontal Visual Comparison Bars */}
                        <div className="mt-3.5 space-y-2 border-t border-slate-100 pt-3">
                          <div>
                            <div className="mb-1 flex items-center justify-between text-[11px]">
                              <span className="flex items-center gap-1.5 font-bold text-emerald-800">
                                <TrendingUp size={13} /> Earning
                              </span>
                              <span className="font-extrabold text-emerald-950 tabular-nums">
                                {currency(filteredProfitEarning)}
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-emerald-100/70">
                              <div
                                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                                style={{ width: `${earnPct}%` }}
                              />
                            </div>
                          </div>

                          <div>
                            <div className="mb-1 flex items-center justify-between text-[11px]">
                              <span className="flex items-center gap-1.5 font-bold text-rose-800">
                                <TrendingDown size={13} />{" " + amritStaticT("Expense")}</span>
                              <span className="font-extrabold text-rose-950 tabular-nums">
                                {currency(filteredProfitExpense)}
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-rose-100/70">
                              <div
                                className="h-full rounded-full bg-rose-500 transition-all duration-500"
                                style={{ width: `${expPct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Right 5 Cols: Payments Received Dark Spotlight Card */}
                  <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#20223A] via-[#282C4D] to-[#17192E] p-4 text-white shadow-md lg:col-span-5">
                    <div className="pointer-events-none absolute -right-8 -top-10 size-36 rounded-full bg-emerald-400/20 blur-2xl" />

                    <div className="relative">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                          <HandCoins size={13} /> Collections
                        </span>

                        <label className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2 py-1 text-[10px] font-semibold text-white">
                          <select
                            value={paymentDateFilter}
                            onChange={(e) => setPaymentDateFilter(e.target.value)}
                            aria-label={amritStaticT("Payment date range")}
                            className="cursor-pointer bg-transparent text-white outline-none [&>option]:text-[#20223A]"
                          >
                            {DATE_FILTER_OPTIONS.map(([val, lbl]) => (
                              <option key={val} value={val}>
                                {lbl}
                              </option>
                            ))}
                          </select>
                          <ChevronDown size={11} className="text-slate-300" />
                        </label>
                      </div>

                      <strong className="mt-3 block text-[24px] font-black tracking-tight text-white tabular-nums sm:text-[28px]">
                        {currency(filteredPaymentTotal)}
                      </strong>
                      <p className="mt-0.5 text-[11px] text-slate-300">
                        All-time received:{" "}
                        <span className="font-bold text-emerald-300">
                          {currency(totalPaymentsAmount)}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate("/payments")}
                      className="relative mt-4 flex w-full items-center justify-between rounded-xl bg-white/10 px-3.5 py-2 text-[11px] font-bold text-white ring-1 ring-white/15 transition hover:bg-emerald-500 hover:text-white"
                    >
                      <span>Open payment register</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>

                {/* ROW 2: INVOICES RECOVERY BAR + EXPENSE PULSE */}
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
                  {/* Left 7 Cols: Invoices & Billing Recovery */}
                  {(() => {
                    const billed = filteredInvoiceTotal || invoiceSummary.totalAmount || 0;
                    const paidAmt = filteredInvoicePaid || invoiceSummary.totalPaid || 0;
                    const dueAmt =
                      filteredInvoiceOutstanding || summary?.outstandingBalance || 0;
                    const paidRatio = safePercent(paidAmt, Math.max(billed, paidAmt + dueAmt, 1));

                    return (
                      <div className="flex flex-col justify-between rounded-2xl border border-[#ECEAE2] bg-white p-4 shadow-2xs md:col-span-7">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="flex size-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                                <FileText size={14} />
                              </span>
                              <span className="text-[13px] font-extrabold text-[#20223A]">
                                Billing &amp; Invoice Recovery
                              </span>
                            </div>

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

                          {/* Segmented Progress Bar */}
                          <div className="mt-3">
                            <div className="mb-1 flex items-center justify-between text-[10.5px] font-bold">
                              <span className="text-emerald-700">
                                Paid: {currency(paidAmt)} ({Math.round(paidRatio)}%)
                              </span>
                              <span className="text-rose-700">{amritStaticT("Due:") + " "}{currency(dueAmt)}
                              </span>
                            </div>
                            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-rose-100">
                              <div
                                className="h-full bg-emerald-500 transition-all duration-500"
                                style={{ width: `${paidRatio}%` }}
                              />
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF9F5] px-3 py-2 text-[11px]">
                            <span className="text-slate-600">
                              Total Bills:{" "}
                              <strong className="font-extrabold text-[#20223A]">
                                {formatNumber(
                                  filteredInvoices.length || invoiceSummary.totalInvoices
                                )}
                              </strong>
                            </span>
                            <span className="text-slate-600">
                              Billed Value:{" "}
                              <strong className="font-extrabold text-[#20223A] tabular-nums">
                                {currency(billed)}
                              </strong>
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => navigate("/invoices")}
                          className="mt-3 flex w-full items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] font-bold text-indigo-700 hover:text-indigo-950"
                        >
                          <span>Manage all invoices</span>
                          <ArrowRight size={13} />
                        </button>
                      </div>
                    );
                  })()}

                  {/* Right 5 Cols: Operational Expenses Pulse */}
                  <div className="flex flex-col justify-between rounded-2xl border border-rose-200/70 bg-gradient-to-br from-rose-50/60 via-white to-white p-4 md:col-span-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex size-7 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
                            <Receipt size={14} />
                          </span>
                          <span className="text-[13px] font-extrabold text-[#20223A]">{amritStaticT("Expenses")}</span>
                        </div>

                        <MobileFilterSelect
                          label="Expense date range"
                          value={expenseDateFilter}
                          onChange={setExpenseDateFilter}
                          options={DATE_FILTER_OPTIONS}
                        />
                      </div>

                      <div className="mt-3.5 flex items-center justify-between gap-3">
                        <div>
                          <strong className="block text-[22px] font-black tracking-tight text-rose-950 tabular-nums">
                            {currency(filteredExpenseTotal)}
                          </strong>
                          <p className="mt-0.5 text-[10.5px] font-medium text-slate-500">
                            All-time spend:{" "}
                            <span className="font-bold text-slate-700">
                              {currency(totalExpensesAmount)}
                            </span>
                          </p>
                        </div>

                        <RecordStatBadge
                          value={filteredExpenseCount}
                          label="Entries"
                          tone="emerald"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate("/expenses")}
                      className="mt-3 flex w-full items-center justify-between border-t border-rose-100 pt-2.5 text-[11px] font-bold text-rose-800 hover:text-rose-950"
                    >
                      <span>View expense breakdown</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              </div>
            </section>


            {/* 4. REDESIGNED DELIVERIES & INVENTORY */}
            <section className="overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_26px_rgba(32,34,58,0.04)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] bg-gradient-to-r from-[#FAF9F5] via-white to-sky-50/30 px-4 py-3.5 sm:px-6">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9.5 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-sky-100">
                    <Package size={17} />
                  </span>
                  <div>
                    <h3 className="text-[14px] font-extrabold tracking-tight text-[#20223A] sm:text-[16px]">{amritStaticT("Delivery & inventory")}</h3>
                    <p className="text-[10px] text-slate-500 sm:text-[11px]">
                      Operational summary &amp; product catalog
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 sm:p-5 lg:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-3.5 sm:p-4">
                  <div className="flex items-center gap-3">
                    <RecordStatBadge value={filteredDeliveryCount} label="Orders" tone="indigo" />
                    <div>
                      <p className="text-xs font-extrabold text-[#20223A]">Product deliveries</p>
                      <p className="mt-0.5 text-[11px] font-bold text-emerald-700">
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
              </div>
            </section>

            {/* 5. EXTRA SECTION 1: CUSTOMER ENGAGEMENT & AUTOMATION HUB */}
            <section className="overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_26px_rgba(32,34,58,0.04)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] bg-gradient-to-r from-[#FAF9F5] via-white to-emerald-50/40 px-4 py-3.5 sm:px-6">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9.5 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
                    <MessageCircle size={17} />
                  </span>
                  <div>
                    <h3 className="text-[14px] font-extrabold tracking-tight text-[#20223A] sm:text-[16px]">{amritStaticT("Customer Engagement & Alerts")}</h3>
                    <p className="text-[10px] text-slate-500 sm:text-[11px]">
                      Automated payment reminders, monthly cards &amp; broadcasts
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
                {[
                  {
                    title: "WhatsApp Center",
                    desc: "Send bills & reminders",
                    path: "/whatsapp",
                    icon: <MessageCircle size={18} />,
                    badge: "Instant",
                    tone: "from-emerald-50/80 to-white border-emerald-200/70",
                    iconBg: "bg-emerald-100 text-emerald-700",
                  },
                  {
                    title: "SMS Center",
                    desc: "Bulk SMS alerts",
                    path: "/sms",
                    icon: <MessageSquare size={18} />,
                    badge: "Alerts",
                    tone: "from-sky-50/80 to-white border-sky-200/70",
                    iconBg: "bg-sky-100 text-sky-700",
                  },
                  {
                    title: "Monthly Card",
                    desc: "Printable jar sheet",
                    path: "/monthly-card",
                    icon: <FileSpreadsheet size={18} />,
                    badge: "PDF",
                    tone: "from-indigo-50/80 to-white border-indigo-200/70",
                    iconBg: "bg-indigo-100 text-indigo-700",
                  },
                  {
                    title: "Announcements",
                    desc: "Holiday & offer banners",
                    path: "/announcements",
                    icon: <Megaphone size={18} />,
                    badge: "Notice",
                    tone: "from-amber-50/80 to-white border-amber-200/70",
                    iconBg: "bg-amber-100 text-amber-700",
                  },
                ].map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => navigate(item.path)}
                    className={`group flex flex-col justify-between rounded-2xl border bg-gradient-to-br ${item.tone} p-3.5 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.98]`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`flex size-9 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${item.iconBg}`}
                      >
                        {item.icon}
                      </span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-slate-600 ring-1 ring-slate-200/80">
                        {item.badge}
                      </span>
                    </div>

                    <div className="mt-3 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-extrabold text-[#20223A]">
                          {t(item.title)}
                        </p>
                        <p className="mt-0.5 truncate text-[10.5px] text-slate-500">
                          {item.desc}
                        </p>
                      </div>
                      <ArrowRight
                        size={14}
                        className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#20223A]"
                      />
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* 6. EXTRA SECTION 2: OPERATIONS, ROUTES & LEDGER TOOLS */}
            <section className="overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_26px_rgba(32,34,58,0.04)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] bg-gradient-to-r from-[#FAF9F5] via-white to-indigo-50/40 px-4 py-3.5 sm:px-6">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9.5 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
                    <Route size={17} />
                  </span>
                  <div>
                    <h3 className="text-[14px] font-extrabold tracking-tight text-[#20223A] sm:text-[16px]">{amritStaticT("Operations, Routes & Ledger")}</h3>
                    <p className="text-[10px] text-slate-500 sm:text-[11px]">
                      Route planning, jar circulation &amp; customer account books
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 p-4 sm:gap-3.5 sm:p-5 lg:grid-cols-4">
                {[
                  {
                    title: "Delivery Routes",
                    desc: "Area & shift mapping",
                    path: "/routes",
                    icon: <Route size={17} />,
                  },
                  {
                    title: "Jar Management",
                    desc: "Returnable jar ledger",
                    path: "/jars",
                    icon: <Boxes size={17} />,
                  },
                  {
                    title: "Customer Ledger",
                    desc: "Passbook & statements",
                    path: "/ledger",
                    icon: <BookOpen size={17} />,
                  },
                  {
                    title: "Analytics Reports",
                    desc: "Monthly & bulk reports",
                    path: "/reports",
                    icon: <BarChart3 size={17} />,
                  },
                ].map((tool) => (
                  <button
                    key={tool.title}
                    type="button"
                    onClick={() => navigate(tool.path)}
                    className="group flex items-center justify-between gap-2.5 rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-3 text-left transition-all hover:border-indigo-300 hover:bg-white active:scale-[0.98] sm:p-3.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-700 ring-1 ring-indigo-100 transition group-hover:bg-indigo-600 group-hover:text-white">
                        {tool.icon}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-extrabold text-[#20223A] sm:text-[13px]">
                          {amritStaticT(tool.title)}
                        </p>
                        <p className="mt-0.5 truncate text-[10px] text-slate-500">
                          {tool.desc}
                        </p>
                      </div>
                    </div>
                    <ArrowRight
                      size={13}
                      className="hidden shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600 sm:block"
                    />
                  </button>
                ))}
              </div>
            </section>

            {/* 7. ACCOUNT MANAGEMENT */}
            <section className="overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_26px_rgba(32,34,58,0.04)]">
              <div className="flex items-center justify-between border-b border-[#F1EFEA] bg-gradient-to-r from-[#FAF9F5] via-white to-slate-50 px-4 py-3.5 sm:px-6">
                <div>
                  <h3 className="text-[14px] font-extrabold tracking-tight text-[#20223A] sm:text-[16px]">{amritStaticT("Account Management")}</h3>
                  <p className="text-[10px] text-slate-500 sm:text-[11px]">
                    Core workspace directories, staff &amp; business preferences
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 p-4 sm:gap-3.5 sm:p-5 lg:grid-cols-4">
                {[
                  { title: "Customers", desc: "Profiles & accounts", path: "/customers", icon: <Users size={18} /> },
                  { title: "Products", desc: "Pricing & details", path: "/products", icon: <Package size={18} /> },
                  { title: "Employees", desc: "Staff & payouts", path: "/employees", icon: <UserRoundCog size={18} /> },
                  { title: "Settings", desc: "Business preferences", path: "/settings", icon: <Settings size={18} /> },
                ].map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => navigate(item.path)}
                    className="group flex flex-col justify-between gap-2 rounded-2xl border border-[#E6E4DD] bg-[#FAF9F5] p-3.5 text-left transition-all hover:border-indigo-300 hover:bg-white active:scale-[0.98] sm:flex-row sm:items-center sm:p-4"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#4F46E5] ring-1 ring-indigo-100 transition group-hover:bg-[#4F46E5] group-hover:text-white sm:size-10">
                        {item.icon}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[12px] font-extrabold text-[#20223A] sm:text-[13px]">
                          {t(item.title)}
                        </span>
                        <span className="mt-0.5 block truncate text-[10px] text-slate-500">
                          {item.desc}
                        </span>
                      </span>
                    </span>
                    <ArrowRight size={14} className="hidden shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600 sm:block" />
                  </button>
                ))}
              </div>
            </section>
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
                    aria-label={amritStaticT("Close announcement details")}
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
                    {t("Close")}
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
                    {t("All announcements")} <ArrowRight size={13} />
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
                      {t("Quick create")}
                    </p>
                    <h2
                      id="quick-create-title"
                      className="mt-0.5 truncate text-base font-bold text-[#20223A]"
                    >
                      {t(quickCreate.label)}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickCreate(null)}
                  aria-label={amritStaticT("Close create dialog")}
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
                  {t("Cancel")}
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
                  {t("Continue")} <ArrowRight size={14} />
                </button>
              </div>
            </section>
          </div>
        )}

                {/* PREMIUM DESKTOP FLOATING DOCK (AUTO-CENTERS ON SIDEBAR SQUEEZE) */}
        <div
          aria-label={amritStaticT("Workspace sections")}
          className={`pointer-events-none fixed bottom-2.5 left-0 right-0 z-30 hidden justify-center px-4 transition-[left] duration-200 ease-in-out md:flex ${
            sidebarCollapsed ? "lg:left-[76px]" : "lg:left-[264px]"
          }`}
        >
          <div className="pointer-events-auto relative inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#17192C]/95 p-1.5 shadow-[0_18px_40px_-8px_rgba(15,18,36,0.48),0_0_0_1px_rgba(255,255,255,0.06)_inset] backdrop-blur-xl">
            {/* Subtle top glass highlight */}
            <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-indigo-300/40 to-transparent" />

            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`group relative inline-flex min-h-9 shrink-0 items-center justify-center gap-2 rounded-full px-4 py-1.5 text-xs font-extrabold tracking-wide transition-all duration-200 ${
                    isActive
                      ? "bg-gradient-to-r from-[#4F46E5] to-[#6366F1] text-white shadow-[0_6px_18px_rgba(79,70,229,0.5)] ring-1 ring-white/20"
                      : "text-slate-300 hover:bg-white/[0.08] hover:text-white"
                  }`}
                >
                  <span
                    className={`transition-transform duration-200 ${
                      isActive ? "scale-105 text-white" : "text-slate-400 group-hover:text-indigo-300"
                    }`}
                  >
                    {tab.icon}
                  </span>
                  <span>{t(tab.label)}</span>
                  {isActive && (
                    <span className="size-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_#6ee7b7]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>


        {/* FOOTER */}
        <footer className="hidden pb-3 pt-1 text-center text-xs text-slate-400 md:block">
          {businessName} · Business Management Dashboard
        </footer>

        {/* COMPACT DARK FLOATING MOBILE BOTTOM BAR */}
        <nav
          aria-label={amritStaticT("Dashboard navigation")}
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
                  className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-[11px] font-bold transition-all duration-200 active:scale-95 ${isActive
                    ? "bg-[#4F46E5] text-white shadow-[0_6px_16px_rgba(79,70,229,0.45)]"
                    : "text-slate-300/80 hover:bg-white/5 hover:text-white"
                    }`}
                >
                  <Icon
                    size={16}
                    className={`transition-transform duration-200 ${isActive ? "scale-110" : ""}`}
                  />
                  <span>{t(item.label)}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </main>
  );
}
