import { warmDashboardQuickAction } from "../components/dashboardQuickActionLoaders.js";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useLanguage } from "../../../i18n/LanguageProvider";
import { lazy, Suspense, useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  UserRound as NavUserRound,
  ClipboardList,
  Route,
  BookOpen,
  BarChart3,
  MessageSquare,
  MessageCircle,
  Megaphone,
  ArrowRight,
  CalendarDays,
  ChartNoAxesCombined,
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
  Boxes,
  CalendarPlus,
  Home,
  Store,
  Settings,
  ChevronDown,
  RefreshCw,
  Plus, Droplets, Box, FileText, FileSpreadsheet, UserRoundCog,
} from "lucide-react";

import BusinessTrendChart from "../components/BusinessTrendChart";
import dashboardService from "../services/dashboardService";
import "./dashboard-desktop.css";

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
  const { t } = useLanguage();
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
            {t(optionLabel)}
          </option>
        ))}
      </select>
      <ChevronDown size={12} aria-hidden="true" className="text-slate-400" />
    </label>
  );
}

function Section({ title, subtitle, action, children, className = "", desktopPanel }) {
  return (
    <section
      data-desktop-panel={desktopPanel}
      className={`jv-dashboard-section min-w-0 rounded-[22px] border border-[#E6E4DD] bg-white p-4 shadow-[0_6px_24px_rgba(32,34,58,0.04)] sm:p-5 ${className}`}
    >
      <div className="jv-dashboard-section-heading mb-3.5 flex flex-wrap items-start justify-between gap-2 sm:mb-4 sm:gap-3">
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

const QuickActionDialog = lazy(() => import("../components/DashboardQuickActionDialog"));

const QUICK_ACTIONS = [
  { label: "New delivery", shortLabel: "Delivery", path: "/deliveries", icon: Truck, tone: "bg-sky-50 text-sky-700" },
  { label: "Record payment", shortLabel: "Payment", path: "/payments", icon: HandCoins, tone: "bg-emerald-50 text-emerald-700" },
  { label: "Add customer", shortLabel: "Customer", path: "/customers", icon: UserPlus, tone: "bg-indigo-50 text-indigo-700" },
  { label: "Add expense", shortLabel: "Expense", path: "/expenses", icon: Receipt, tone: "bg-rose-50 text-rose-700" },
  { label: "Add group", shortLabel: "Group", path: "/groups", icon: Users, tone: "bg-violet-50 text-violet-700" },
  { label: "Create event", shortLabel: "Event", path: "/events", icon: CalendarPlus, tone: "bg-pink-50 text-pink-700" },
  { label: "Manage jars", shortLabel: "Inventory", path: "/jars", icon: Boxes, tone: "bg-amber-50 text-amber-700" },
  { label: "Add product", shortLabel: "Product", path: "/products", icon: Package, tone: "bg-cyan-50 text-cyan-700" },
];

function DashboardMetric({ label, value, icon: Icon, tone, caption, className = "" }) {
  const { t } = useLanguage();
  return (
    <article className={"jv-dashboard-metric min-w-0 rounded-2xl border border-[#E6E4DD] bg-white p-3.5 sm:p-4 " + className}>
      <div className="flex items-center gap-2.5">
        <span className={"flex size-9 shrink-0 items-center justify-center rounded-xl " + tone}><Icon size={19} /></span>
        <p className="text-xs font-semibold text-slate-600">{t(label)}</p>
      </div>
      <p className="mt-3 break-words text-xl font-extrabold tracking-tight text-[#20223A] tabular-nums sm:text-2xl">{value}</p>
      {caption && <p className="mt-1 text-[11px] font-medium text-slate-500">{caption}</p>}
    </article>
  );
}

function DashboardLink({ onClick, label = "View all" }) {
  const { t } = useLanguage();
  return <button type="button" onClick={onClick} className="jv-dashboard-link inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 transition-colors hover:bg-indigo-100 focus-visible:ring-2 focus-visible:ring-indigo-400">{t(label)}<ArrowRight size={14} /></button>;
}

function DashboardRows({ rows, loading, empty, type }) {
  const { t } = useLanguage();
  if (loading) return <div role="status" className="flex min-h-28 items-center justify-center gap-2 text-sm text-slate-500"><RefreshCw size={17} className="motion-safe:animate-spin" />{t("Loading...")}</div>;
  if (!rows.length) return <div className="jv-dashboard-empty flex min-h-28 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-[#FAF9F5] p-4 text-center text-sm text-slate-500">{t(empty)}</div>;
  return (
    <ul className="jv-dashboard-rows divide-y divide-slate-200" aria-label={t(type === "delivery" ? "Deliveries" : "Payments")}>
      {rows.map(row => <li key={row.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={"flex size-9 shrink-0 items-center justify-center rounded-xl " + (type === "delivery" ? "bg-sky-50 text-sky-700" : "bg-emerald-50 text-emerald-700")}>{type === "delivery" ? <Truck size={17} /> : <HandCoins size={17} />}</span>
          <div className="min-w-0"><p className="truncate text-sm font-bold text-[#20223A]">{row.customerName || t("Customer")}</p><p className="text-xs text-slate-500">{formatDate(row.deliveryDate || row.paymentDate || row.date)}{type === "delivery" ? " · " + formatNumber(row.quantity) + " " + t("Units") : row.method ? " · " + t(row.method) : ""}</p></div>
        </div>
        <p className="shrink-0 text-sm font-extrabold text-[#20223A] tabular-nums">{currency(row.amount)}</p>
      </li>)}
    </ul>
  );
}

const BUSINESS_TOOLS = [
  { title: "Daily operations", links: [["Deliveries", "/deliveries", Truck], ["Bulk Delivery", "/deliveries/bulk", ClipboardList], ["Events", "/events", CalendarDays], ["Routes", "/routes", Route], ["Jar Management", "/jars", Boxes], ["Monthly Card", "/monthly-card", CalendarDays]] },
  { title: "Customers & staff", links: [["Customer Groups", "/groups", Users], ["Employees", "/employees", NavUserRound], ["Employee Payments", "/employee-payments", CreditCard]] },
  { title: "Reports & communication", links: [["Reports", "/reports", BarChart3], ["Bulk Report", "/reports/bulk", ClipboardList], ["WhatsApp", "/whatsapp", MessageCircle], ["SMS", "/sms", MessageSquare], ["Announcements", "/announcements", Megaphone]] },
  { title: "Account settings", links: [["Customer Payments", "/payments", CreditCard], ["Invoices", "/invoices", Receipt], ["Expenses", "/expenses", Receipt], ["Ledger", "/ledger", BookOpen], ["Settings", "/settings", Settings], ["Support", "/support", MessageSquare]] },
];

const MOBILE_FEATURE_GROUPS = [
  { title: "Operations & Stock", items: [
    ["Deliveries", "/deliveries", Truck, "bg-sky-50 text-sky-700 ring-sky-100"],
    ["Bulk Delivery", "/deliveries/bulk", ClipboardList, "bg-sky-50 text-sky-700 ring-sky-100"],
    ["Routes", "/routes", Route, "bg-sky-50 text-sky-700 ring-sky-100"],
    ["Jar Management", "/jars", Package, "bg-amber-50 text-amber-700 ring-amber-100"],
    ["Products", "/products", Box, "bg-indigo-50 text-indigo-700 ring-indigo-100"],
    ["Events", "/events", CalendarDays, "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-100"],
  ]},
  { title: "Billing, Accounts & Reports", items: [
    ["Customer Payments", "/payments", CreditCard, "bg-emerald-50 text-emerald-700 ring-emerald-100"],
    ["Invoices", "/invoices", FileText, "bg-rose-50 text-rose-700 ring-rose-100"],
    ["Ledger", "/ledger", BookOpen, "bg-indigo-50 text-indigo-700 ring-indigo-100"],
    ["Expenses", "/expenses", Receipt, "bg-rose-50 text-rose-700 ring-rose-100"],
    ["Wallet Transactions", "/wallet-transactions", Wallet, "bg-emerald-50 text-emerald-700 ring-emerald-100"],
    ["Monthly Card", "/monthly-card", FileSpreadsheet, "bg-indigo-50 text-indigo-700 ring-indigo-100"],
    ["Reports", "/reports", BarChart3, "bg-violet-50 text-violet-700 ring-violet-100"],
    ["Bulk Report", "/reports/bulk", ClipboardList, "bg-violet-50 text-violet-700 ring-violet-100"],
    ["Subscription", "/subscription", CreditCard, "bg-amber-50 text-amber-700 ring-amber-100"],
  ]},
  { title: "People & Communication", items: [
    ["Customers", "/customers", NavUserRound, "bg-violet-50 text-violet-700 ring-violet-100"],
    ["Customer Groups", "/groups", Users, "bg-violet-50 text-violet-700 ring-violet-100"],
    ["Employees", "/employees", UserRoundCog, "bg-indigo-50 text-indigo-700 ring-indigo-100"],
    ["Employee Payments", "/employee-payments", Wallet, "bg-emerald-50 text-emerald-700 ring-emerald-100"],
    ["WhatsApp Center", "/whatsapp", MessageCircle, "bg-emerald-50 text-emerald-700 ring-emerald-100"],
    ["SMS Center", "/sms", MessageSquare, "bg-sky-50 text-sky-700 ring-sky-100"],
    ["Announcement Centre", "/announcements", Megaphone, "bg-amber-50 text-amber-700 ring-amber-100"],
    ["Support", "/support", MessageSquare, "bg-indigo-50 text-indigo-700 ring-indigo-100"],
    ["Settings", "/settings", Settings, "bg-slate-100 text-slate-700 ring-slate-200"],
  ]},
];

// Render only the matching overview; no duplicate active quick actions.
const mobileOverviewQuery = "(max-width: 767px)";
const getMobileOverview = () => window.matchMedia(mobileOverviewQuery).matches;
function subscribeMobileOverview(callback) {
  const query = window.matchMedia(mobileOverviewQuery);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function MobileOverview({ summary, navigate, onQuickCreate, money, number }) {
  const { t } = useLanguage();
  const quickOrder = ["/deliveries", "/payments", "/customers", "/expenses", "/jars", "/products", "/groups", "/events"];
  return <div className="space-y-3.5" data-mobile-overview>
    <section className="rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_24px_rgba(32,34,58,0.04)]">
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={() => navigate("/payments")} className="flex min-w-0 items-center gap-2 rounded-2xl border border-emerald-200/70 bg-gradient-to-r from-emerald-50/80 to-white p-2.5 text-left active:scale-[0.98]">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700"><HandCoins size={15}/></span>
          <span className="min-w-0"><span className="block text-[10px] font-bold leading-tight text-emerald-800">{t("Collected today")}</span><strong className="block break-words text-sm font-extrabold text-[#20223A] tabular-nums">{money(summary?.todayCollection)}</strong></span>
        </button>
        <button type="button" onClick={() => navigate("/ledger")} className="flex min-w-0 items-center gap-2 rounded-2xl border border-amber-200/70 bg-gradient-to-r from-amber-50/80 to-white p-2.5 text-left active:scale-[0.98]">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700"><Wallet size={15}/></span>
          <span className="min-w-0"><span className="block text-[10px] font-bold leading-tight text-amber-800">{t("Customer due")}</span><strong className="block break-words text-sm font-extrabold text-[#20223A] tabular-nums">{money(summary?.outstandingBalance)}</strong></span>
        </button>
      </div>
      <button type="button" onClick={() => navigate("/jars")} className="mt-2.5 flex w-full flex-wrap items-center justify-between gap-1.5 rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] px-3 py-2 text-[11px] text-left">
        <span className="flex items-center gap-1.5 font-bold text-[#20223A]"><Droplets size={14} className="text-sky-600"/>{t("Today Jars:")}</span>
        <span className="font-semibold text-slate-600 tabular-nums"><strong className="font-extrabold text-sky-700">{number(summary?.todayJarCount)}</strong> {t("Delivered")} · <strong className="font-extrabold text-emerald-700">{number(summary?.todayReturnedJarCount)}</strong> {t("Returned")}</span>
      </button>
    </section>
    <section className="rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_24px_rgba(32,34,58,0.04)]">
      <div className="mb-2.5 flex items-center justify-between px-0.5">
        <h2 className="text-[13px] font-extrabold tracking-tight text-[#20223A]">{t("Quick Create")}</h2>
        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-indigo-700">{t("Tap to add")}</span>
      </div>
      <div className="-mx-1 overflow-x-auto overscroll-x-contain px-1 pb-1 [scrollbar-width:thin]" data-mobile-quick-strip>
        <div className="flex w-max gap-3">
          {quickOrder.map(path => QUICK_ACTIONS.find(item=>item.path===path)).map(item => <button key={item.path} type="button" data-dashboard-action={item.path} aria-label={t(item.label)} onPointerEnter={() => warmDashboardQuickAction(item.path)} onFocus={() => warmDashboardQuickAction(item.path)} onPointerDown={() => warmDashboardQuickAction(item.path)} onClick={() => onQuickCreate(item)} className="flex w-[58px] shrink-0 flex-col items-center gap-1.5 rounded-lg text-center transition-transform duration-150 focus-visible:ring-2 focus-visible:ring-indigo-400 active:scale-90">
            <span className="relative flex size-11 items-center justify-center rounded-2xl border border-indigo-200/60 bg-gradient-to-br from-[#EEF0FF] via-[#F5F6FF] to-white text-[#4F46E5] shadow-2xs">
              <item.icon size={19}/><span className="absolute -bottom-1 -right-1 flex size-4 items-center justify-center rounded-full bg-[#4F46E5] text-white shadow-xs ring-2 ring-white"><Plus size={10} strokeWidth={2.5}/></span>
            </span>
            <span className="break-words text-[10px] font-bold leading-3 text-[#20223A]">{t(item.shortLabel)}</span>
          </button>)}
        </div>
      </div>
    </section>
    {MOBILE_FEATURE_GROUPS.map(group => <section key={group.title} className="rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_6px_24px_rgba(32,34,58,0.04)]">
      <h2 className="mb-2.5 px-0.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">{t(group.title)}</h2>
      <div className="grid grid-cols-3 gap-2">
        {group.items.map(([label,path,Icon,tone]) => <button key={path} type="button" data-mobile-feature={path} onClick={() => navigate(path)} className="flex min-h-[70px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] px-1.5 py-2 text-center transition duration-150 active:scale-[0.97] active:bg-white focus-visible:ring-2 focus-visible:ring-indigo-400">
          <span className={"flex size-8.5 items-center justify-center rounded-xl ring-1 " + tone}><Icon size={17} strokeWidth={2}/></span>
          <span className="break-words text-[10px] font-bold leading-3 text-[#20223A]">{t(label)}</span>
        </button>)}
      </div>
    </section>)}
  </div>;
}
function DashboardActivityDetails({ mobile, children }) {
  const { t } = useLanguage();
  if (!mobile) return <>{children}</>;
  return <details className="rounded-[24px] border border-[#E6E4DD] bg-white p-3.5">
    <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 text-sm font-extrabold text-[#20223A]">
      {t("Activity details")} <ChevronDown size={17} aria-hidden="true"/>
    </summary>
    <div className="mt-3 space-y-4">{children}</div>
  </details>;
}


export default function DashboardPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("today");
  const isMobileOverview = useSyncExternalStore(subscribeMobileOverview, getMobileOverview, () => false);
  const [quickCreate, setQuickCreate] = useState(null);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [invoiceKindFilter, setInvoiceKindFilter] = useState("all");
  const [invoiceDateFilter, setInvoiceDateFilter] = useState("allTime");

  const [deliveryKindFilter, setDeliveryKindFilter] = useState("all");
  const [deliveryDateFilter, setDeliveryDateFilter] = useState("allTime");
  const [profitDateFilter, setProfitDateFilter] = useState("allTime");
  const [paymentDateFilter, setPaymentDateFilter] = useState("today");
  const [expenseDateFilter, setExpenseDateFilter] = useState("today");

  const scopedStats = useMemo(() => {
    if (!summary) return null;
    const deliveries = summary.allDeliveries || [];
    const expenses = summary.allExpenses || [];
    const payments = summary.allPayments || [];
    const dateRows = (rows, field, filter) => rows.filter(row => isWithinDateFilter(row[field] || row.date, filter, summary.today));
    const sum = (rows, value = row => row.amount) => rows.reduce((total,row) => total + (Number(value(row)) || 0), 0);
    const filteredDeliveries = dateRows(deliveries, "delivery_date", deliveryDateFilter).filter(row => deliveryKindFilter === "all" || getRecordKind(row) === deliveryKindFilter);
    const profitDeliveries = dateRows(deliveries,"delivery_date",profitDateFilter);
    const profitExpenses = dateRows(expenses,"expense_date",profitDateFilter);
    const filteredPayments = dateRows(payments,"payment_date",paymentDateFilter);
    const filteredExpenses = dateRows(expenses,"expense_date",expenseDateFilter);
    const income = sum(profitDeliveries);
    const expense = sum(profitExpenses);
    return { deliveryCount: filteredDeliveries.length, deliveryValue:sum(filteredDeliveries), deliveryQty:sum(filteredDeliveries,r=>r.jar_quantity ?? r.quantity ?? r.delivered_qty),
      income, expense, surplus: income-expense, payment:sum(filteredPayments), paymentCount:filteredPayments.length, expenses:sum(filteredExpenses), expenseCount:filteredExpenses.length };
  },[summary,deliveryKindFilter,deliveryDateFilter,profitDateFilter,paymentDateFilter,expenseDateFilter]);


  useEffect(() => {
    if (!selectedAnnouncement) return undefined;
    const handleEscape = event => { if (event.key === "Escape") setSelectedAnnouncement(null); };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [selectedAnnouncement]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try { setSummary(await dashboardService.getDashboardSummary()); }
    catch { setError("Dashboard could not be loaded"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { loadDashboard(); }, [loadDashboard]);
  const saveQuickAction = useCallback(() => { setQuickCreate(null); loadDashboard(); }, [loadDashboard]);

  const businessName = summary?.business?.name || "Amrit Jal";
  const activeAnnouncement = useMemo(() => getActiveAnnouncement(summary), [summary]);
  const tabs = [
    { id: "today", label: "Overview", icon: <Home size={19} strokeWidth={2.1} /> },
    { id: "finance", label: "Finance", icon: <ChartNoAxesCombined size={19} strokeWidth={2.1} /> },
    { id: "account", label: "My Business", icon: <Store size={19} strokeWidth={2.1} /> },
  ];
  const tabLabel = activeTab === "today" ? "Overview" : activeTab === "finance" ? "Finance" : "My Business";
  useEffect(() => { document.title = t(tabLabel) + " | " + businessName; }, [tabLabel, businessName, t]);

  const money = value => value == null ? "—" : currency(value);
  const number = value => value == null ? "—" : formatNumber(value);
  const activeCount = summary?.activeCustomers;
  const totalCount = summary?.totalCustomers;
  const capacity = summary?.subscription?.limit ?? summary?.subscription?.customerLimit;
  const planName = summary?.subscription?.planName || summary?.subscription?.plan?.name;
  const unlimited = Boolean(summary?.subscription?.unlimited);
  const invoiceStats = useMemo(() => {
    if (!summary) return null;
    const rows = (summary.allInvoices || []).filter(row => {
      const status = String(row.status || "").toLowerCase();
      return status !== "draft" && status !== "void" && (invoiceKindFilter === "all" || getRecordKind(row) === invoiceKindFilter) && isWithinDateFilter(row.invoice_date || row.created_at || row.date, invoiceDateFilter, summary.today);
    });
    return rows.reduce((acc, row) => {
      const amount = Number(row.total_amount ?? row.totalAmount ?? 0);
      const paid = Number(row.amount_paid ?? row.paidAmount ?? 0);
      return { count: acc.count + 1, billed: acc.billed + amount, paid: acc.paid + paid, due: acc.due + Math.max(0, amount - paid) };
    }, { count: 0, billed: 0, paid: 0, due: 0 });
  }, [summary, invoiceKindFilter, invoiceDateFilter]);

  return (
    <main data-dashboard-tab={activeTab} className="amrit-dashboard-page jv-dashboard-desktop min-h-screen w-full overflow-x-clip bg-[#F4F5F8] px-3 pb-24 pt-2 font-sans text-[#20223A] antialiased sm:px-5 sm:py-6 lg:px-8 xl:px-10">
      <div className="jv-dashboard-canvas relative mx-auto w-full max-w-[1720px] space-y-4 pb-16 sm:space-y-5">
        <header className="jv-dashboard-hero relative overflow-hidden rounded-[22px] border border-[#E6E4DD] bg-gradient-to-r from-[#20223A] via-[#272A49] to-[#1B1D33] p-4 text-white sm:px-6 sm:py-5">
          <div className="pointer-events-none absolute -right-12 -top-14 size-48 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="relative flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-indigo-200">{businessName} · {t(tabLabel)}</p>
              <h1 className="mt-1 text-xl font-extrabold tracking-tight text-white sm:text-2xl">{activeTab === "today" ? t(getTimeGreeting()) + ", " + t("Welcome back") : t(tabLabel)}</h1>
              <p className="mt-1 text-xs text-slate-300">{formatDate(summary?.today || new Date().toISOString())}</p>
            </div>
          </div>
        </header>
        {error && <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"><span className="flex items-center gap-2"><AlertCircle size={18}/>{t(error)}</span><button type="button" onClick={loadDashboard} className="font-bold underline">{t("Try again")}</button></div>}

        {activeTab === "today" && <>
          <AnnouncementBanner announcement={activeAnnouncement} onOpen={() => setSelectedAnnouncement(activeAnnouncement)} />
          {isMobileOverview ? <MobileOverview summary={summary} navigate={navigate} onQuickCreate={setQuickCreate} money={money} number={number} /> : <>
          <div className="jv-dashboard-metrics grid grid-cols-2 gap-3 lg:grid-cols-4">
            <DashboardMetric label="Collected today" value={money(summary?.todayCollection)} icon={HandCoins} tone="bg-emerald-100 text-emerald-700" caption={summary ? number(summary.todayPaymentCount) + " " + t("transactions") : null} className="bg-gradient-to-r from-emerald-50/80 to-white"/>
            <DashboardMetric label="Expenses today" value={money(summary?.todayExpenses)} icon={Receipt} tone="bg-rose-100 text-rose-700" caption={summary ? number(summary.todayExpenseCount) + " " + t("transactions") : null}/>
            <DashboardMetric label="Today's dispatch value" value={money(summary?.todayDeliveryValue)} icon={Truck} tone="bg-sky-50 text-sky-700" caption={summary ? number(summary.todayDeliveryCount) + " " + t("orders") : null}/>
            <DashboardMetric label="Delivered units" value={number(summary?.todayJarCount)} icon={Package} tone="bg-violet-50 text-violet-700" caption={summary?.todayReturnedJarCount != null ? number(summary.todayReturnedJarCount) + " " + t("Returned") : null}/>
          </div>
          <Section desktopPanel="quick" title={t("Quick actions")} subtitle={t("One-click daily entries")}>
            <div className="grid grid-cols-4 gap-1.5 md:grid-cols-4 xl:grid-cols-8">
              {QUICK_ACTIONS.map(item => <button key={item.path} type="button" data-dashboard-action={item.path} aria-label={t(item.label)} onPointerEnter={() => warmDashboardQuickAction(item.path)} onFocus={() => warmDashboardQuickAction(item.path)} onPointerDown={() => warmDashboardQuickAction(item.path)} onClick={() => setQuickCreate(item)} className="group flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] p-2 text-center transition hover:border-indigo-300 focus-visible:ring-2 focus-visible:ring-indigo-400 active:scale-[0.98] 2xl:flex-row 2xl:text-left">
                <span className={"flex size-7 shrink-0 items-center justify-center rounded-lg " + item.tone}><item.icon size={16}/></span><span className="text-[10px] font-bold text-[#20223A] leading-tight">{t(item.shortLabel)}</span>
              </button>)}
            </div>
          </Section>
          </>}
          <DashboardActivityDetails mobile={isMobileOverview}>
          {isMobileOverview && <div className="grid grid-cols-2 gap-3">
            <DashboardMetric label="Expenses today" value={money(summary?.todayExpenses)} icon={Receipt} tone="bg-rose-100 text-rose-700" caption={summary ? number(summary.todayExpenseCount) + " " + t("transactions") : null}/>
            <DashboardMetric label="Today's dispatch value" value={money(summary?.todayDeliveryValue)} icon={Truck} tone="bg-sky-50 text-sky-700" caption={summary ? number(summary.todayDeliveryCount) + " " + t("orders") : null}/>
          </div>}
          <div className="jv-dashboard-activity-grid grid min-w-0 gap-4 xl:grid-cols-2">
            <Section desktopPanel="delivery-register" title={t("Today's delivery register")} subtitle={t("Latest delivery records")} action={<DashboardLink onClick={() => navigate("/deliveries")}/>}><DashboardRows type="delivery" rows={summary?.recentDeliveries || []} loading={loading && !summary} empty="No deliveries recorded today."/></Section>
            <Section desktopPanel="payments" title={t("Recent payments")} subtitle={t("Today")} action={<DashboardLink onClick={() => navigate("/payments")}/>}><DashboardRows type="payment" rows={summary?.recentPayments || []} loading={loading && !summary} empty="No payments recorded today."/></Section>
          </div>
          <Section desktopPanel="agenda" title={t("Today's agenda")} action={<DashboardLink onClick={() => navigate("/events")}/>}>
            {!summary && loading ? <p role="status" className="text-sm text-slate-500">{t("Loading...")}</p> : summary?.todayEvents?.length ? <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{summary.todayEvents.map(event => <li key={event.id} className="flex gap-3 rounded-xl border border-slate-200 bg-[#FAF9F5] p-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-pink-50 text-pink-700"><CalendarDays size={19}/></span><div className="min-w-0"><p className="font-bold text-sm text-[#20223A]">{event.title}</p><p className="text-xs text-slate-500">{[formatTime(event.startTime), formatTime(event.endTime)].filter(Boolean).join(" – ")}{event.location ? " · " + event.location : ""}</p></div></li>)}</ul> : <p className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-sm text-slate-500">{t("No events scheduled today.")}</p>}
          </Section>
          <div className="jv-dashboard-health-grid grid gap-4 md:grid-cols-2">
            <Section desktopPanel="dues" title={t("Customer Dues & Recovery Health")} subtitle={t("Customer ledger balance")} action={<DashboardLink label="Open ledger" onClick={() => navigate("/ledger")}/>}>
              <div className="flex flex-wrap items-center justify-between gap-3"><strong className="text-2xl font-extrabold text-[#20223A] tabular-nums">{money(summary ? Math.max(0,summary.outstandingBalance) : null)}</strong><p className="text-xs text-slate-500">{number(activeCount)} {t("Active customers")}</p></div>
              {summary && <><div className="mt-3 flex flex-wrap justify-between gap-2 text-xs font-semibold text-slate-500"><span>{t("Collected")} {money(summary.totalPaymentsReceived)}</span><span>{Math.round(safePercent(Math.max(0,summary.totalPaymentsReceived),Math.max(0,summary.totalPaymentsReceived)+Math.max(0,summary.outstandingBalance)))}% {t("Recovered")}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-amber-100"><div className="h-full rounded-full bg-emerald-500" style={{width: safePercent(Math.max(0,summary.totalPaymentsReceived),Math.max(0,summary.totalPaymentsReceived)+Math.max(0,summary.outstandingBalance)) + "%"}}/></div></>}
              <div className="mt-3"><DashboardLink label="Send Due Reminders" onClick={() => navigate("/whatsapp")}/></div>
            </Section>
            <Section desktopPanel="inventory" title={t("Inventory watch")} subtitle={t("Active product pricing")} action={<DashboardLink label="Manage" onClick={() => navigate("/products")}/>}>
              <ul className="divide-y divide-slate-200">{summary?.products?.slice(0,3).map(product => <li key={product.id} className="flex justify-between gap-3 py-2 text-sm"><span className="truncate font-semibold">{product.name}</span><strong className="shrink-0">{money(product.salePrice)}</strong></li>)}</ul>
              {!summary?.products?.length && <p className="text-sm text-slate-500">{t("No products configured")}</p>}
            </Section>
          </div>
          <div className="jv-dashboard-operations-grid grid gap-4 md:grid-cols-2">
            <Section desktopPanel="shifts" title={t("Delivery shifts")} action={<DashboardLink label="Routes" onClick={() => navigate("/routes")}/>}>
              <div className="grid grid-cols-2 gap-2 text-sm font-semibold"><div className="rounded-xl bg-amber-50 p-3 text-amber-700">{t("Morning")}</div><div className="rounded-xl bg-indigo-50 p-3 text-indigo-700">{t("Evening")}</div></div>
              <p className="mt-2 text-xs text-slate-500">{t("View routes to manage delivery shifts.")}</p>
            </Section>
            <Section desktopPanel="communication" title={t("Communication & alerts")}>
              <div className="flex flex-wrap gap-2"><DashboardLink label="Monthly Customer Cards" onClick={() => navigate("/monthly-card")}/><DashboardLink label="Business Analytics & Reports" onClick={() => navigate("/reports")}/></div>
            </Section>
          </div>

          </DashboardActivityDetails>
        </>}

        {activeTab === "finance" && <>
          <div className="jv-dashboard-metrics grid grid-cols-2 gap-3 lg:grid-cols-4">
            <DashboardMetric label="Recorded delivery value" value={money(summary?.totalDeliveryValue)} icon={TrendingUp} tone="bg-indigo-50 text-indigo-700" caption={t("All time")}/>
            <DashboardMetric label="Payments received" value={money(summary?.totalPaymentsReceived)} icon={HandCoins} tone="bg-emerald-50 text-emerald-700" caption={t("All time")}/>
            <DashboardMetric label="Total expenses" value={money(summary?.totalExpenses)} icon={TrendingDown} tone="bg-rose-50 text-rose-700" caption={t("All time")}/>
            <DashboardMetric label="Customer due" value={money(summary?.outstandingBalance)} icon={BookOpen} tone="bg-amber-50 text-amber-700" caption={t("Customer ledger balance")}/>
          </div>
          <Section desktopPanel="net" title={t("Net collection")} subtitle={t("Payments received minus recorded expenses")} action={<div className="flex flex-wrap gap-2">{QUICK_ACTIONS.filter(a => ["/payments","/expenses"].includes(a.path)).map(item => <button type="button" key={item.path} data-dashboard-action={item.path} aria-label={t(item.label)} onPointerEnter={() => warmDashboardQuickAction(item.path)} onFocus={() => warmDashboardQuickAction(item.path)} onPointerDown={() => warmDashboardQuickAction(item.path)} onClick={() => setQuickCreate(item)} className={"flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold "+item.tone}><item.icon size={16}/>{t(item.label)}</button>)}</div>}>
            <div className="flex flex-wrap items-center justify-between gap-3"><strong className="text-2xl font-extrabold text-[#20223A] tabular-nums">{money(summary ? summary.totalPaymentsReceived - summary.totalExpenses : null)}</strong><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">{summary ? Math.round(safePercent(summary.totalPaymentsReceived,summary.totalDeliveryValue))+"% "+t("Collection rate") : "—"}</span></div>
          </Section>

          <div className="jv-dashboard-trend min-w-0"><BusinessTrendChart data={summary?.financeTrend} /></div>
          <div className="jv-dashboard-finance-detail grid gap-4 xl:grid-cols-2">
            <Section desktopPanel="expense-categories" title={t("Expenses by category")} action={<DashboardLink onClick={() => navigate("/expenses")}/>}><ExpenseCategoryList categories={summary?.expensesByCategory || []}/></Section>
            <Section desktopPanel="top-products" title={t("Top selling products")} action={<DashboardLink onClick={() => navigate("/products")}/>}><ul className="divide-y divide-slate-200">{summary?.topSellingProducts?.map((product,index) => <li key={product.productId} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-bold text-[#20223A]">{index+1}. {product.productName}</p><p className="text-xs text-slate-500">{number(product.netQuantity)} {product.unit}</p></div><strong className="shrink-0 text-sm text-[#20223A]">{money(product.netSales)}</strong></li>)}</ul>{!summary?.topSellingProducts?.length && <p className="p-4 text-center text-sm text-slate-500">{t("No product sales recorded")}</p>}</Section>
          </div>
          <Section desktopPanel="payment-history" title={t("Today's Payment History")} action={<DashboardLink onClick={() => navigate("/payments")}/>}>
            <DashboardRows type="payment" rows={summary?.recentPayments || []} loading={loading && !summary} empty="No payments recorded today."/>
          </Section>

          <div className="jv-dashboard-finance-links flex flex-wrap gap-2"><DashboardLink label="Customer Ledger" onClick={() => navigate("/ledger")}/><DashboardLink label="Payments" onClick={() => navigate("/payments")}/><DashboardLink label="Reports" onClick={() => navigate("/reports")}/></div>
        </>}

        {activeTab === "account" && <>
          <div className="jv-dashboard-capacity-grid grid gap-4 lg:grid-cols-3">
            <Section desktopPanel="capacity" title={t("Customer capacity")} action={<DashboardLink label="Customers" onClick={() => navigate("/customers")}/>}>
              <p className="text-xs font-bold text-indigo-700">{planName || t("Current plan")}</p>
              <div className="mt-3 flex items-baseline gap-2"><strong className="text-3xl font-extrabold tabular-nums text-[#20223A]">{number(activeCount)}</strong><span className="text-sm text-slate-500">{t("Active customers")}</span></div>
              {!unlimited && capacity != null && Number(capacity) > 0 && <><div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200"><div style={{width: Math.max(0,Math.min(100, Number(activeCount || 0) / Number(capacity) * 100)) + "%"}} className="h-full rounded-full bg-indigo-500"/></div><p className="mt-2 text-xs text-slate-500">{number(capacity)} {t("Customer limit")}</p></>}
              {unlimited && <p className="mt-2 text-xs text-slate-500">{t("Unlimited customers")}</p>}
              {totalCount != null && activeCount != null && <p className="mt-2 text-xs text-slate-500">{number(totalCount)} {t("Total customers")} · {number(Math.max(0,totalCount-activeCount))} {t("Other customers")}</p>}
              <div className="mt-3"><DashboardLink label="Subscription" onClick={() => navigate("/subscription")}/></div>
            </Section>
            <Section desktopPanel="wallet" title={t("Wallet")} action={<DashboardLink label="View" onClick={() => navigate("/wallet-transactions")}/>}>
              <span className="flex size-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700"><Wallet size={20}/></span><p className="mt-3 text-2xl font-extrabold text-[#20223A]">{summary?.walletLinked === false ? t("Not linked") : money(summary?.walletBalance)}</p>
              <p className="mt-2 text-xs text-slate-500">{t("Wallet balance")}</p>
            </Section>
            <Section desktopPanel="security" title={t("Security deposit")}>
              <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><ShieldCheck size={20}/></span><p className="mt-3 text-2xl font-extrabold text-[#20223A]">{money(summary?.securityDepositTotal)}</p>
              <p className="mt-2 text-xs text-slate-500">{number(summary?.securityDepositCount)} {t("Customers with deposits")}</p>
            </Section>
          </div>
          <div data-metrics="account" className="jv-dashboard-metrics grid gap-3 grid-cols-2 lg:grid-cols-3">
            <DashboardMetric label="Payment today" value={money(summary?.todayCollection)} icon={HandCoins} tone="bg-emerald-50 text-emerald-700"/>
            <DashboardMetric label="Expenses today" value={money(summary?.todayExpenses)} icon={Receipt} tone="bg-rose-50 text-rose-700"/>
            <DashboardMetric label="Today events" value={number(summary?.todayEventCount)} icon={CalendarDays} tone="bg-violet-50 text-violet-700" caption={<DashboardLink label="Manage event bookings" onClick={() => navigate("/events")}/>}/>
          </div>
          <div className="jv-dashboard-analysis-grid grid gap-4 xl:grid-cols-3">
            <Section desktopPanel="profit" title={t("Profit and loss")} action={<MobileFilterSelect label={t("Profit and loss date range")} value={profitDateFilter} onChange={setProfitDateFilter} options={DATE_FILTER_OPTIONS}/>}>
              <p className="text-2xl font-extrabold text-[#20223A]">{money(scopedStats?.surplus)}</p><p className="text-xs text-slate-500">{t("Operating surplus")}</p>
              {[["Earning",scopedStats?.income,"bg-emerald-500"],["Expense",scopedStats?.expense,"bg-rose-500"]].map(([label,value,color])=><div className="mt-3" key={label}><div className="mb-1 flex justify-between text-xs text-slate-500"><span>{t(label)}</span><strong>{money(value)}</strong></div><div className="h-2 rounded-full bg-slate-200 overflow-hidden"><div className={"h-full rounded-full "+color} style={{width:safePercent(Math.abs(value || 0),Math.max(Math.abs(scopedStats?.income || 0),Math.abs(scopedStats?.expense || 0)))+"%"}}/></div></div>)}
            </Section>
            <Section desktopPanel="payments" title={t("Payments received")} action={<MobileFilterSelect label={t("Payment date range")} value={paymentDateFilter} onChange={setPaymentDateFilter} options={DATE_FILTER_OPTIONS}/>}>
              <p className="text-2xl font-extrabold text-[#20223A]">{money(scopedStats?.payment)}</p><p className="mt-1 text-xs text-slate-500">{number(scopedStats?.paymentCount)} {t("transactions")}</p><p className="mt-3 text-xs text-slate-500">{t("All time")} · {money(summary?.totalPaymentsReceived)}</p>
            </Section>
            <Section desktopPanel="expenses" title={t("Expenses")} action={<MobileFilterSelect label={t("Expense date range")} value={expenseDateFilter} onChange={setExpenseDateFilter} options={DATE_FILTER_OPTIONS}/>}>
              <p className="text-2xl font-extrabold text-[#20223A]">{money(scopedStats?.expenses)}</p><p className="mt-1 text-xs text-slate-500">{number(scopedStats?.expenseCount)} {t("Entries")}</p><p className="mt-3 text-xs text-slate-500">{t("All time")} · {money(summary?.totalExpenses)}</p>
            </Section>
          </div>
          <Section desktopPanel="invoices" title={t("Invoices")} subtitle={t("Billing activity")} action={<DashboardLink onClick={() => navigate("/invoices")}/>}>
            <div className="mb-4 flex flex-wrap gap-2">
              <MobileFilterSelect label={t("Filter invoices date")} value={invoiceDateFilter} onChange={setInvoiceDateFilter} options={DATE_FILTER_OPTIONS}/>
              <MobileFilterSelect label={t("Filter invoices type")} value={invoiceKindFilter} onChange={setInvoiceKindFilter} options={[["all","All"],["regular","Regular"],["event","Event"]]}/>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[["Total invoices",number(invoiceStats?.count)],["Total billed",money(invoiceStats?.billed)],["Paid",money(invoiceStats?.paid)],["Outstanding",money(invoiceStats?.due)]].map(([label,value]) => <div key={label} className="rounded-xl border border-slate-200 bg-[#FAF9F5] p-3"><p className="text-xs font-semibold text-slate-500">{t(label)}</p><p className="mt-2 font-extrabold text-[#20223A] tabular-nums">{value}</p></div>)}
            </div>
          </Section>
          <Section desktopPanel="product-deliveries" title={t("Product deliveries")} subtitle={t("Delivery & inventory")} action={<div className="flex flex-wrap gap-2"><MobileFilterSelect label={t("Filter product deliveries type")} value={deliveryKindFilter} onChange={setDeliveryKindFilter} options={[["all","All"],["regular","Regular"],["event","Event"]]}/><MobileFilterSelect label={t("Filter product deliveries date")} value={deliveryDateFilter} onChange={setDeliveryDateFilter} options={DATE_FILTER_OPTIONS}/></div>}>
            <div className="grid grid-cols-3 gap-3">{[["Orders",number(scopedStats?.deliveryCount)],["Delivered units",number(scopedStats?.deliveryQty)],["Value",money(scopedStats?.deliveryValue)]].map(([label,value])=><div key={label} className="rounded-xl bg-[#FAF9F5] border border-slate-200 p-3"><p className="text-xs text-slate-500">{t(label)}</p><strong className="mt-1 block text-lg text-[#20223A]">{value}</strong></div>)}</div>
          </Section>

          <Section desktopPanel="products" title={t("Products")} subtitle={summary ? number(summary.productCount) + " " + t("Products") : undefined} action={<DashboardLink onClick={() => navigate("/products")}/>}>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{summary?.products?.map(product => <article key={product.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#FAF9F5] p-3"><div className="flex min-w-0 items-center gap-2.5"><span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700"><Package size={18}/></span><div className="min-w-0"><p className="truncate text-sm font-bold text-[#20223A]">{product.name}</p><p className="text-xs text-slate-500">{[product.sku,product.unit].filter(Boolean).join(" · ")}</p></div></div><div className="shrink-0 text-right"><p className="text-sm font-bold text-[#20223A]">{money(product.salePrice)}</p><p className="text-[10px] text-slate-500">{t("Stock")}: {product.stockQuantity == null ? t("Not tracked") : number(product.stockQuantity)}</p></div></article>)}</div>
            {!summary?.products?.length && <p className="p-4 text-center text-sm text-slate-500">{t("No products available")}</p>}
          </Section>
          <div className="jv-dashboard-tools-grid grid gap-4 md:grid-cols-2 xl:grid-cols-4">{BUSINESS_TOOLS.map(group => <Section desktopPanel="tools" key={group.title} title={t(group.title)}><div className="space-y-1">{group.links.map(([label,path,Icon]) => <button key={path} type="button" onClick={() => navigate(path)} className="flex w-full items-center gap-2 rounded-xl p-2.5 text-left text-sm font-semibold text-[#20223A] hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-indigo-400"><Icon size={17} className="shrink-0 text-indigo-500"/><span className="flex-1">{t(label)}</span><ArrowRight size={14} className="shrink-0 text-slate-400"/></button>)}</div></Section>)}</div>
        </>}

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

        {quickCreate && (
          <Suspense fallback={<div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/45 p-4"><section role="dialog" aria-modal="true" className="rounded-2xl border border-slate-200 bg-white p-6 text-[#20223A]"><p className="flex items-center gap-2"><RefreshCw size={18} className="motion-safe:animate-spin"/>{t("Loading...")}</p><button type="button" onClick={() => setQuickCreate(null)} className="mt-4 text-sm font-bold text-indigo-600">{t("Cancel")}</button></section></div>}>
            <QuickActionDialog action={quickCreate} onClose={() => setQuickCreate(null)} onSaved={saveQuickAction} />
          </Suspense>
        )}

        {/* One responsive dock; the workspace owns its animated desktop offset. */}
        <nav
          aria-label={amritStaticT("Dashboard navigation")}
          className="amrit-dashboard-dock-position"
        >
          <div className="amrit-dashboard-dock">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={isActive ? "page" : undefined}
                  className="amrit-dashboard-dock-item"
                >
                  <span className="amrit-dashboard-dock-icon" aria-hidden="true">
                    {tab.icon}
                  </span>
                  <span className="amrit-dashboard-dock-label">{t(tab.label)}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* FOOTER */}
        <footer className="hidden pb-3 pt-1 text-center text-xs text-slate-400 md:block">
          {businessName} · Business Management Dashboard
        </footer>
      </div>
    </main>
  );
}
