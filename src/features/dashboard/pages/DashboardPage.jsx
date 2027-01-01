import { useFeatureAccess } from "../../subscription/services/FeatureAccessBoundary";
import { warmDashboardQuickAction } from "../components/dashboardQuickActionLoaders.js";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useLanguage } from "../../../i18n/LanguageProvider";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  AlertCircle,
  LockKeyhole,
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

import LoadingState from "../../../components/common/LoadingState";
import BusinessTrendChart from "../components/BusinessTrendChart";
import dashboardService from "../services/dashboardService";
import "./dashboard-desktop.css";
import "./dashboard-mobile-native.css";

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
    ["Security Deposits", "/security-deposits", ShieldCheck, "bg-teal-50 text-teal-700 ring-teal-100"],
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

function MobileOverview({ summary, navigate, onQuickCreate, money, number, featureAccess }) {
  const { t } = useLanguage();
  // Same tile order as the native owner dashboard, retaining the web-only bulk report and settings routes.
  const featureOrder = ["/deliveries","/deliveries/bulk","/jars","/routes","/events","/products","/customers","/groups","/employees","/employee-payments","/payments","/ledger","/invoices","/expenses","/security-deposits","/wallet-transactions","/monthly-card","/reports","/reports/bulk","/subscription","/whatsapp","/sms","/support","/announcements","/settings"];
  const links = new Map(MOBILE_FEATURE_GROUPS.flatMap(group => group.items).map(item => [item[1],item]));
  const subscription = summary?.subscription;
  const customerCount = summary?.activeCustomers;
  const limit = subscription?.customerLimit ?? subscription?.limit;
  const finiteLimit = subscription?.exists && !subscription?.unlimited && limit != null && Number.isFinite(Number(limit)) && Number(limit)>0;
  const countKnown = customerCount != null && Number.isFinite(Number(customerCount)) && Number(customerCount)>=0;
  const usage = finiteLimit && countKnown ? safePercent(customerCount,limit) : 0;
  const plan = subscription?.planName || subscription?.plan?.name || t("Checking plan.");
  return <div className="jv-native-overview" data-mobile-overview>
    <section className="jv-native-summary-grid" aria-label={t("Business overview")}>
      <button type="button" onClick={() => navigate("/payments")} className="jv-native-summary-card jv-native-received">
        <span className="jv-native-summary-label"><HandCoins size={16}/><span>{t("Today's payment received")}</span><ArrowRight size={13}/></span>
        <strong className="jv-native-amount">{money(summary?.todayCollection)}</strong>
        <span className="jv-native-summary-caption"><HandCoins size={12}/>{summary?number(summary.todayPaymentCount)+" "+t("transactions"):t("Loading...")}</span>
      </button>
      <button type="button" onClick={() => navigate("/subscription")} className="jv-native-summary-card jv-native-capacity" aria-label={t("Customers")+": "+number(customerCount)+(finiteLimit?" / "+number(limit):"")}>
        <span className="jv-native-summary-label"><Users size={16}/><span>{t("Customers")}</span><ArrowRight size={13}/></span>
        <span className="jv-native-usage">
          <span className="jv-native-ring"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" className="jv-native-ring-track"/>{usage>0&&<circle cx="32" cy="32" r="27" pathLength="100" strokeDasharray={usage+" "+(100-usage)} transform="rotate(-90 32 32)" className="jv-native-ring-fill"/>}</svg><strong>{countKnown?number(customerCount):"-"}</strong></span>
          <span className="jv-native-plan"><span>{finiteLimit?t("of")+" "+number(limit):subscription?.unlimited?t("Unlimited"):t("Active customers")}</span><b>{plan}</b></span>
        </span>
      </button>
      <button type="button" onClick={() => navigate("/reports")} className="jv-native-reports-link"><BarChart3 size={19}/><span>{t("View business reports")}</span><ArrowRight size={15}/></button>
    </section>
    <section className="jv-native-feature-directory"><h2>{t("All features")}</h2><div className="jv-native-features-grid" aria-label={t("Business features")}>
      {featureOrder.map(path => links.get(path)).filter(Boolean).map(([label,path,Icon],index) => <button key={path} type="button" data-mobile-feature={path} data-feature-locked={!featureAccess.canAccess(path)} data-native-accent={index%6} onClick={() => navigate(path)}>
        <span className="jv-native-feature-icon"><Icon size={23} strokeWidth={1.9}/></span><span className="jv-native-feature-label">{t(label)}</span>{!featureAccess.canAccess(path)&&<LockKeyhole className="jv-feature-lock" size={12} aria-label={t("Premium plan required")}/>}
      </button>)}
    </div></section>
  </div>;
}
function DashboardActivityDetails({ mobile, open, onOpenChange, children }) {
  const { t } = useLanguage();
  if (!mobile) return <>{children}</>;
  return <details open={open} onToggle={event=>{if(event.currentTarget.open!==open)onOpenChange(event.currentTarget.open);}} className="rounded-[24px] border border-[#E6E4DD] bg-white p-3.5">
    <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 text-sm font-extrabold text-[#20223A]">
      {t("Activity details")} <ChevronDown size={17} aria-hidden="true"/>
    </summary>
    {open&&<div className="mt-3 space-y-4">{children}</div>}
  </details>;
}



function MobileBusinessOverview({summary,navigate,money,number}) {
  const {t}=useLanguage();
  const [deliveryKind,setDeliveryKind]=useState("all"),[deliveryDate,setDeliveryDate]=useState("today"),[invoiceKind,setInvoiceKind]=useState("all"),[invoiceDate,setInvoiceDate]=useState("allTime"),[profitDate,setProfitDate]=useState("today"),[expenseDate,setExpenseDate]=useState("today"),[paymentDate,setPaymentDate]=useState("today"),[threshold,setThreshold]=useState("10"),[group,setGroup]=useState("all");
  const [inventory,setInventory]=useState(null),[groups,setGroups]=useState(null),[stockFailed,setStockFailed]=useState(false),[groupsFailed,setGroupsFailed]=useState(false);
  useEffect(()=>{let alive=true;if(!summary?.business?.id)return;setStockFailed(false);setGroupsFailed(false);setInventory(null);setGroups(null);import("../../jars/services/jarService").then(({jarService})=>jarService.getInventorySummary({includeNames:false})).then(v=>{if(alive)setInventory(v.products||[]);},()=>{if(alive)setStockFailed(true);});dashboardService.getMobileGroups().then(v=>{if(alive)setGroups(v);},()=>{if(alive)setGroupsFailed(true);});return()=>{alive=false;};},[summary]);
  if(!summary)return <p role="status" className="jv-business-card">{t("Loading...")}</p>;
  const sum=(rows,key)=>rows.reduce((n,r)=>n+(Number(r[key])||0),0);
  const matches=(rows,key,date)=>rows.filter(r=>isWithinDateFilter(r[key]||r.date,date,summary.today));
  const kinds=[["all","All"],["regular","Regular"],["event","Event"]];
  const filters=(label,date,setDate)=> <MobileFilterSelect label={t(label)} value={date} onChange={setDate} options={DATE_FILTER_OPTIONS}/>;
  const kindFilter=(label,kind,setKind)=><MobileFilterSelect label={t(label)} value={kind} onChange={setKind} options={kinds}/>;
  const card=(title,action,body)=><section className="jv-business-card"><header><h2>{t(title)}</h2>{action}</header>{body}</section>;
  const link=(path)=><button className="jv-business-link" onClick={()=>navigate(path)}>{t("View more")} <ArrowRight size={14}/></button>;
  const empty=(label="No records available")=><p className="jv-business-empty">{t(label)}</p>;
  const table=(head,rows)=><div className="jv-business-table"><table><thead><tr>{head.map(h=><th key={h}>{t(h)}</th>)}</tr></thead><tbody>{rows.map((row,i)=><tr key={i}>{row.map((value,j)=><td key={j}>{value}</td>)}</tr>)}</tbody></table>{!rows.length&&empty()}</div>;
  const donut=(parts,center)=>{const colors=["#6366f1","#0d9488","#0ea5e9","#d97706","#db2777","#8b5cf6"];const total=parts.reduce((n,v)=>n+Math.max(0,v),0);let progress=0;const slices=parts.map((v,i)=>{const start=progress;progress+=total?Math.max(0,v)/total*100:0;return colors[i%colors.length]+" "+start+"% "+progress+"%";});return <div className="jv-business-donut" style={{background:total?"conic-gradient("+slices.join(",")+")":"#a1a1aa55"}}><div>{center}</div></div>;};
  const deliveries=matches(summary.allDeliveries||[],"delivery_date",deliveryDate).filter(r=>deliveryKind==="all"||getRecordKind(r)===deliveryKind);
  const ids=new Set(deliveries.map(r=>r.id));const byProduct=new Map();
  const productNames=new Map((summary.products||[]).map(r=>[r.id,r.name]));
  const deliveryItems=(summary.allDeliveryItems||[]).filter(r=>ids.has(r.delivery_id));const withItems=new Set(deliveryItems.map(r=>r.delivery_id));
  for(const row of deliveryItems){const key=row.product_id;const p=byProduct.get(key)||{name:productNames.get(key)||t("Unknown product"),delivered:0,received:0,amount:0};p.delivered+=Number(row.quantity_delivered)||0;p.received+=Number(row.quantity_returned)||0;p.amount+=Number(row.line_total)||0;byProduct.set(key,p);}
  const productRows=[...byProduct.values()];
  const todayDeliveries=matches(summary.allDeliveries||[],"delivery_date","today"),todayPayments=matches(summary.allPayments||[],"payment_date","today");
  const customerGroup=new Map((summary.customerGroups||[]).map(r=>[r.id,r.group_id]));const groupNames=new Map((groups||[]).map(r=>[r.id,r.name]));
  const groupRows=new Map();
  const addGroup=(row,isPayment)=>{const id=customerGroup.get(row.customer_id)||"unassigned";const g=groupRows.get(id)||{id,name:groupNames.get(id)||(id==="unassigned"?t("Unassigned"):t("Unknown group")),delivered:0,received:0,paid:0};if(isPayment)g.paid+=Number(row.amount)||0;else{g.delivered+=Number(row.jar_quantity)||0;g.received+=Number(row.jars_received)||0;}groupRows.set(id,g);};
  todayDeliveries.forEach(r=>addGroup(r,false));todayPayments.forEach(r=>addGroup(r,true));
  const validInvoices=matches(summary.allInvoices||[],"invoice_date",invoiceDate).filter(r=>!["draft","void","cancelled","canceled"].includes(String(r.status).toLowerCase())&&(invoiceKind==="all"||getRecordKind(r)===invoiceKind));
  let overdue=0,notDue=0,noDueDate=0;
  for(const row of validInvoices){const due=Math.max(0,(Number(row.total_amount??row.totalAmount)||0)-(Number(row.amount_paid??row.paidAmount)||0));if(!row.due_date)noDueDate+=due;else if(String(row.due_date).slice(0,10)<summary.today)overdue+=due;else notDue+=due;}
  const invoiceDue=overdue+notDue+noDueDate;
  const profitIncome=sum(matches(summary.allDeliveries||[],"delivery_date",profitDate),"amount"),profitExpense=sum(matches(summary.allExpenses||[],"expense_date",profitDate),"amount");
  const expenses=matches(summary.allExpenses||[],"expense_date",expenseDate),expenseTotal=sum(expenses,"amount");const expenseGroups=new Map();for(const e of expenses){const key=e.category||t("Uncategorized");expenseGroups.set(key,(expenseGroups.get(key)||0)+(Number(e.amount)||0));}
  const next=new Date(summary.today+"T12:00:00");next.setDate(next.getDate()+7);const end=getLocalDateKey(next);
  const upcoming=summary.allEvents?.filter(e=>e.date&&String(e.date).slice(0,10)>summary.today&&String(e.date).slice(0,10)<=end&&!["cancelled","canceled","void"].includes(String(e.status).toLowerCase())).length;
  const active=summary.activeCustomers,limit=summary.subscription?.limit??summary.subscription?.customerLimit,ratio=Number(limit)>0?Math.min(100,Math.max(0,Number(active||0)/Number(limit)*100)):0;
  const stockNote=stockFailed?empty("Inventory could not be loaded"):empty("Loading inventory...");
  return <div className="jv-business-mobile">
    <div className="jv-business-pair">
      {card("Customers",null,<button className="jv-business-capacity" onClick={()=>navigate("/subscription")}>{donut([ratio,100-ratio],<><b>{number(active)}{Number(limit)>0?"/"+number(limit):""}</b><small>{summary.subscription?.planName||t("Current plan")}</small></>)}<small>{summary.subscription?.unlimited?t("Unlimited customers"):t("Active customers")}</small></button>)}
      {card("Security deposit",null,<button className="jv-business-deposit" onClick={()=>navigate("/security-deposits")}><ShieldCheck size={25}/><strong>{money(summary.securityDepositTotal)}</strong><small>{number(summary.securityDepositCount)} {t("Customers")}</small></button>)}
    </div>
    <section className="jv-business-highlight"><header><h2>{t("Wallet balance")}</h2>{link("/wallet-transactions")}</header><strong>{summary.walletLinked===false?t("Not linked"):money(summary.walletBalance)}</strong></section>
    <section className="jv-business-highlight"><header><h2>{t("Events")}</h2>{link("/events")}</header><div className="jv-business-line"><span>{t("Today events")}</span><b>{number(summary.todayEventCount)}</b></div><div className="jv-business-line"><span>{t("Next 7 days")}</span><b>{number(upcoming)}</b></div></section>
    <section className="jv-business-highlight"><header><h2>{t("Payments received")}</h2>{link("/payments")}</header>{filters("Payment date range",paymentDate,setPaymentDate)}<strong>{money(sum(matches(summary.allPayments||[],"payment_date",paymentDate),"amount"))}</strong><small>{number(matches(summary.allPayments||[],"payment_date",paymentDate).length)} {t("transactions")}</small></section>
    {card("Jars with customers",link("/jars"),inventory?table(["Product","Unbalanced jars"],inventory.map(r=>[r.productName,number(r.totalWithCustomers)])):stockNote)}
    {card("Product deliveries",kindFilter("Delivery type",deliveryKind,setDeliveryKind),<><div className="jv-business-filter">{filters("Delivery date",deliveryDate,setDeliveryDate)}</div>{donut(productRows.map(r=>r.delivered),<><b>{number(sum(productRows,"delivered"))}</b><small>{t("Delivered")}</small></>)}{table(["Product","Delivered","Received","Income"],productRows.map(r=>[r.name,number(r.delivered),number(r.received),money(r.amount)]))}{deliveries.some(r=>!withItems.has(r.id))&&<small>{t("Some delivery records have no linked product details.")}</small>}</>)}
    {card("Low stock products",<MobileFilterSelect label={t("Available stock threshold")} value={threshold} onChange={setThreshold} options={[["5","5"],["10","10"],["20","20"],["50","50"]]}/>,<><small>{t("Available jars at or below selected threshold")}</small>{inventory?table(["Product","Alert qty","Delivered","Available"],inventory.filter(r=>r.available<=Number(threshold)).map(r=>[r.productName,threshold,number(r.totalDelivered),number(r.available)])):stockNote}</>)}
    {card("Today's deliveries and payment collection",groups? <label className="jv-business-group-select"><select aria-label={t("Customer group")} value={group} onChange={e=>setGroup(e.target.value)}><option value="all">{t("All groups")}</option>{[...groupRows.values()].map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>:null,groups? <>{table(["Group","DLVD","RCVD","Amount"],[...groupRows.values()].filter(r=>group==="all"||r.id===group).map(r=>[r.name,number(r.delivered),number(r.received),money(r.paid)]))}<small>{t("Grouped by primary customer group")}</small></>:empty(groupsFailed?"Groups could not be loaded":"Loading groups..."))}
    {card("Invoices",<>{kindFilter("Invoice type",invoiceKind,setInvoiceKind)}{link("/invoices")}</>,<><div className="jv-business-filter">{filters("Invoice date",invoiceDate,setInvoiceDate)}</div><strong className="jv-business-value">{money(invoiceDue)} <small>{t("Unpaid")}</small></strong><div className="jv-business-line"><span>{t("Overdue")}</span><b>{money(overdue)}</b></div><div className="jv-business-line"><span>{t("Not due yet")}</span><b>{money(notDue)}</b></div>{noDueDate>0&&<div className="jv-business-line"><span>{t("No due date")}</span><b>{money(noDueDate)}</b></div>}<div className="jv-business-due"><i style={{width:safePercent(overdue,invoiceDue)+"%"}}/><i style={{width:safePercent(notDue,invoiceDue)+"%"}}/><i style={{width:safePercent(noDueDate,invoiceDue)+"%"}}/></div></>)}
    {card("Profit & loss",filters("Profit and loss date range",profitDate,setProfitDate),<><strong className="jv-business-value">{money(profitIncome-profitExpense)}</strong><small>{t("Recorded delivery value minus recorded expenses")}</small><div className="jv-business-line"><span>{t("Delivery value")}</span><b>{money(profitIncome)}</b></div><div className="jv-business-line"><span>{t("Expenses")}</span><b>{money(profitExpense)}</b></div></>)}
    {card("Expenses",<>{filters("Expense date range",expenseDate,setExpenseDate)}{link("/expenses")}</>,<>{donut([...expenseGroups.values()],<><b>{money(expenseTotal)}</b><small>{t("Total expense")}</small></>)}{table(["Category","Amount"],[...expenseGroups].map(([name,value])=>[name,money(value)]))}<div className="jv-business-line"><span>{t("Total expense")}</span><b>{money(expenseTotal)}</b></div></>)}
    {card("Products",link("/products"),table(["Product","Rate"],(summary.products||[]).map(r=>[r.name,money(r.salePrice)])))}
    {card("Customer ledger",link("/ledger"),<strong className="jv-business-value">{money(summary.outstandingBalance)}</strong>)}
    {card("Business reports",link("/reports"),<small>{t("View business reports")}</small>)}
    {BUSINESS_TOOLS.map(g=>({...g,links:g.links.filter(([,path])=>!["/events","/jars","/payments","/invoices","/expenses","/ledger","/reports"].includes(path))})).filter(g=>g.links.length).map(g=><section key={g.title} className="jv-business-card"><header><h2>{t(g.title)}</h2></header><div className="grid grid-cols-2 gap-2">{g.links.map(([label,path,Icon])=><button type="button" className="jv-business-link text-left" key={path} onClick={()=>navigate(path)}><Icon size={16}/>{t(label)}</button>)}</div></section>)}
  </div>;
}

export default function DashboardPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { t } = useLanguage();
  const rawNavigate = useNavigate();
  const location = useLocation();
  const featureAccess = useFeatureAccess();
  const navigate = path => featureAccess.canAccess(path) ? rawNavigate(path) : rawNavigate("/subscription",{state:{lockedFeature:path}});
  const [activeTab, setActiveTab] = useState("today");
  const [activityOpen,setActivityOpen]=useState(false);
  const isMobileOverview = useSyncExternalStore(subscribeMobileOverview, getMobileOverview, () => false);
  const needsFull=!isMobileOverview||activeTab!=="today"||activityOpen;
  const loadedMode=useRef(null),pendingMode=useRef(null),requestSequence=useRef(0);
  const [quickCreate, setQuickCreate] = useState(null);
  const openQuickCreate = item => featureAccess.canAccess(item.path) ? setQuickCreate(item) : navigate(item.path);
  useEffect(()=>{const path=location.state?.mobileQuickAction; if(!path||featureAccess.loading)return; const item=QUICK_ACTIONS.find(action=>action.path===path); if(item&&featureAccess.canAccess(path)){setQuickCreate(item);rawNavigate(location.pathname,{replace:true,state:null});}else if(item){rawNavigate("/subscription",{replace:true,state:{lockedFeature:path}});}else{rawNavigate(location.pathname,{replace:true,state:null});}},[location.key,featureAccess.tier,featureAccess.loading]);
  const switchTab = tab => featureAccess.canTab(tab) ? setActiveTab(tab) : rawNavigate("/subscription",{state:{lockedFeature:"dashboard-"+tab}});
  useEffect(()=>{if(!featureAccess.canTab(activeTab))setActiveTab("today");if(quickCreate&&!featureAccess.canAccess(quickCreate.path))setQuickCreate(null);},[featureAccess.tier,activeTab,quickCreate]);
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
    if (!summary || summary.scope==="home" || activeTab==="today" || (activeTab==="account"&&isMobileOverview)) return null;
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
  },[summary,activeTab,isMobileOverview,deliveryKindFilter,deliveryDateFilter,profitDateFilter,paymentDateFilter,expenseDateFilter]);


  useEffect(() => {
    if (!selectedAnnouncement) return undefined;
    const handleEscape = event => { if (event.key === "Escape") setSelectedAnnouncement(null); };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [selectedAnnouncement]);

  const loadDashboard=useCallback(async (requested)=>{const mode=requested==="home"?"home":"full";const seq=++requestSequence.current;pendingMode.current=mode;setLoading(true);setError("");try{const data=await dashboardService.getDashboardSummary({mode});if(seq!==requestSequence.current)return;loadedMode.current=mode;setSummary(data);}catch{if(seq===requestSequence.current)setError("Dashboard could not be loaded");}finally{if(seq===requestSequence.current){pendingMode.current=null;setLoading(false);}}},[]);
  useEffect(()=>()=>{requestSequence.current++;pendingMode.current=null;loadedMode.current=null;},[]);
  useEffect(()=>{const mode=needsFull?"full":"home";if(loadedMode.current==="full"||loadedMode.current===mode||pendingMode.current==="full"||pendingMode.current===mode)return;loadDashboard(mode);},[needsFull,loadDashboard]);
  const refreshDashboard=useCallback(()=>loadDashboard(needsFull||loadedMode.current==="full"?"full":"home"),[needsFull,loadDashboard]);
  const saveQuickAction=useCallback(()=>{setQuickCreate(null);refreshDashboard();},[refreshDashboard]);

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
    if (!summary || summary.scope==="home" || activeTab==="today" || (activeTab==="account"&&isMobileOverview)) return null;
    const rows = (summary.allInvoices || []).filter(row => {
      const status = String(row.status || "").toLowerCase();
      return status !== "draft" && status !== "void" && (invoiceKindFilter === "all" || getRecordKind(row) === invoiceKindFilter) && isWithinDateFilter(row.invoice_date || row.created_at || row.date, invoiceDateFilter, summary.today);
    });
    return rows.reduce((acc, row) => {
      const amount = Number(row.total_amount ?? row.totalAmount ?? 0);
      const paid = Number(row.amount_paid ?? row.paidAmount ?? 0);
      return { count: acc.count + 1, billed: acc.billed + amount, paid: acc.paid + paid, due: acc.due + Math.max(0, amount - paid) };
    }, { count: 0, billed: 0, paid: 0, due: 0 });
  }, [summary, activeTab, isMobileOverview, invoiceKindFilter, invoiceDateFilter]);

  return (
    <main data-dashboard-tab={activeTab} className="amrit-dashboard-page jv-dashboard-desktop min-h-screen w-full overflow-x-clip bg-[#F4F5F8] px-3 pb-24 pt-2 font-sans text-[#20223A] antialiased sm:px-5 sm:py-6 lg:px-8 xl:px-10">
      <div className="jv-dashboard-canvas relative mx-auto w-full max-w-[1720px] space-y-4 pb-16 sm:space-y-5">
        <header className="jv-dashboard-hero relative overflow-hidden rounded-[22px] border border-[#E6E4DD] bg-gradient-to-r from-[#20223A] via-[#272A49] to-[#1B1D33] p-4 text-white sm:px-6 sm:py-5">
          <div className="pointer-events-none absolute -right-12 -top-14 size-48 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="relative flex items-center justify-between gap-3">
            <div className="min-w-0">

              <h1 className="mt-1 text-xl font-extrabold tracking-tight text-white sm:text-2xl">{activeTab === "today" ? t(getTimeGreeting()) + ", " + t("Welcome back") : t(tabLabel)}</h1>

            </div>
          </div>
          {isMobileOverview&&<nav className="jv-native-top-tabs" aria-label={t("Dashboard navigation")}>
            {tabs.map(tab=><button key={tab.id} type="button" aria-current={activeTab===tab.id?"page":undefined} data-feature-locked={!featureAccess.canTab(tab.id)} onClick={()=>switchTab(tab.id)}>{!featureAccess.canTab(tab.id)&&<LockKeyhole size={12}/>}<span>{t(tab.label)}</span></button>)}
          </nav>}
        </header>
        {error && <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"><span className="flex items-center gap-2"><AlertCircle size={18}/>{t(error)}</span><button type="button" onClick={refreshDashboard} className="font-bold underline">{t("Try again")}</button></div>}

        {activeTab === "today" && <>
          <AnnouncementBanner announcement={activeAnnouncement} onOpen={() => setSelectedAnnouncement(activeAnnouncement)} />
          {isMobileOverview ? <MobileOverview summary={summary} navigate={navigate} onQuickCreate={openQuickCreate} money={money} number={number} featureAccess={featureAccess} /> : <>
          <div className="jv-dashboard-metrics grid grid-cols-2 gap-3 lg:grid-cols-4">
            <DashboardMetric label="Collected today" value={money(summary?.todayCollection)} icon={HandCoins} tone="bg-emerald-100 text-emerald-700" caption={summary ? number(summary.todayPaymentCount) + " " + t("transactions") : null} className="bg-gradient-to-r from-emerald-50/80 to-white"/>
            <DashboardMetric label="Expenses today" value={featureAccess.canAccess("/expenses")?money(summary?.todayExpenses):t("Locked")} icon={Receipt} tone="bg-rose-100 text-rose-700" caption={featureAccess.canAccess("/expenses")&&summary ? number(summary.todayExpenseCount) + " " + t("transactions") : t("Premium plan required")}/>
            <DashboardMetric label="Today's dispatch value" value={money(summary?.todayDeliveryValue)} icon={Truck} tone="bg-sky-50 text-sky-700" caption={summary ? number(summary.todayDeliveryCount) + " " + t("orders") : null}/>
            <DashboardMetric label="Delivered units" value={number(summary?.todayJarCount)} icon={Package} tone="bg-violet-50 text-violet-700" caption={summary?.todayReturnedJarCount != null ? number(summary.todayReturnedJarCount) + " " + t("Returned") : null}/>
          </div>
          <Section desktopPanel="quick" title={t("Quick actions")} subtitle={t("One-click daily entries")}>
            <div className="grid grid-cols-4 gap-1.5 md:grid-cols-4 xl:grid-cols-8">
              {QUICK_ACTIONS.map(item => <button key={item.path} type="button" data-dashboard-action={item.path} data-feature-locked={!featureAccess.canAccess(item.path)} aria-label={t(item.label)+(featureAccess.canAccess(item.path)?"":" · "+t("Premium plan required"))} onPointerEnter={() => {if(featureAccess.canAccess(item.path))warmDashboardQuickAction(item.path)}} onFocus={() => {if(featureAccess.canAccess(item.path))warmDashboardQuickAction(item.path)}} onPointerDown={() => {if(featureAccess.canAccess(item.path))warmDashboardQuickAction(item.path)}} onClick={() => openQuickCreate(item)} className="group flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] p-2 text-center transition hover:border-indigo-300 focus-visible:ring-2 focus-visible:ring-indigo-400 active:scale-[0.98] 2xl:flex-row 2xl:text-left">
                <span className={"flex size-7 shrink-0 items-center justify-center rounded-lg " + item.tone}>{featureAccess.canAccess(item.path)?<item.icon size={16}/>:<LockKeyhole size={16}/>}</span><span className="text-[10px] font-bold text-[#20223A] leading-tight">{t(item.shortLabel)}</span>
              </button>)}
            </div>
          </Section>
          </>}
          <DashboardActivityDetails mobile={isMobileOverview} open={activityOpen} onOpenChange={setActivityOpen}>
          {isMobileOverview && activityOpen && (summary?.scope==="home"||!summary) ? (error ? null : <LoadingState message="Loading activity..." compact/>) : (!isMobileOverview||activityOpen) && <>
          {isMobileOverview && <div className="grid grid-cols-2 gap-3">
            <DashboardMetric label="Expenses today" value={featureAccess.canAccess("/expenses")?money(summary?.todayExpenses):t("Locked")} icon={Receipt} tone="bg-rose-100 text-rose-700" caption={featureAccess.canAccess("/expenses")&&summary ? number(summary.todayExpenseCount) + " " + t("transactions") : t("Premium plan required")}/>
            <DashboardMetric label="Today's dispatch value" value={money(summary?.todayDeliveryValue)} icon={Truck} tone="bg-sky-50 text-sky-700" caption={summary ? number(summary.todayDeliveryCount) + " " + t("orders") : null}/>
          </div>}
          <div className="jv-dashboard-activity-grid grid min-w-0 gap-4 xl:grid-cols-2">
            <Section desktopPanel="delivery-register" title={t("Today's delivery register")} subtitle={t("Latest delivery records")} action={<DashboardLink onClick={() => navigate("/deliveries")}/>}><DashboardRows type="delivery" rows={summary?.recentDeliveries || []} loading={loading && !summary} empty="No deliveries recorded today."/></Section>
            <Section desktopPanel="payments" title={t("Recent payments")} subtitle={t("Today")} action={<DashboardLink onClick={() => navigate("/payments")}/>}><DashboardRows type="payment" rows={summary?.recentPayments || []} loading={loading && !summary} empty="No payments recorded today."/></Section>
          </div>
          {featureAccess.canAccess("/events")&&<Section desktopPanel="agenda" title={t("Today's agenda")} action={<DashboardLink onClick={() => navigate("/events")}/>}>
            {!summary && loading ? <p role="status" className="text-sm text-slate-500">{t("Loading...")}</p> : summary?.todayEvents?.length ? <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{summary.todayEvents.map(event => <li key={event.id} className="flex gap-3 rounded-xl border border-slate-200 bg-[#FAF9F5] p-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-pink-50 text-pink-700"><CalendarDays size={19}/></span><div className="min-w-0"><p className="font-bold text-sm text-[#20223A]">{event.title}</p><p className="text-xs text-slate-500">{[formatTime(event.startTime), formatTime(event.endTime)].filter(Boolean).join(" – ")}{event.location ? " · " + event.location : ""}</p></div></li>)}</ul> : <p className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-sm text-slate-500">{t("No events scheduled today.")}</p>}
          </Section>}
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

          </>}
          </DashboardActivityDetails>
        </>}

        {activeTab!=="today" && (!summary||summary.scope==="home") && !error && <LoadingState message="Loading business data..." />}
        {activeTab === "finance" && featureAccess.canTab("finance") && summary && summary.scope!=="home" && <>
          <div className="jv-dashboard-metrics grid grid-cols-2 gap-3 lg:grid-cols-4">
            <DashboardMetric label="Recorded delivery value" value={money(summary?.totalDeliveryValue)} icon={TrendingUp} tone="bg-indigo-50 text-indigo-700" caption={t("All time")}/>
            <DashboardMetric label="Payments received" value={money(summary?.totalPaymentsReceived)} icon={HandCoins} tone="bg-emerald-50 text-emerald-700" caption={t("All time")}/>
            <DashboardMetric label="Total expenses" value={money(summary?.totalExpenses)} icon={TrendingDown} tone="bg-rose-50 text-rose-700" caption={t("All time")}/>
            <DashboardMetric label="Customer due" value={money(summary?.outstandingBalance)} icon={BookOpen} tone="bg-amber-50 text-amber-700" caption={t("Customer ledger balance")}/>
          </div>
          <Section desktopPanel="net" title={t("Net collection")} subtitle={t("Payments received minus recorded expenses")} action={<div className="flex flex-wrap gap-2">{QUICK_ACTIONS.filter(a => ["/payments","/expenses"].includes(a.path)).map(item => <button type="button" key={item.path} data-dashboard-action={item.path} data-feature-locked={!featureAccess.canAccess(item.path)} aria-label={t(item.label)+(featureAccess.canAccess(item.path)?"":" · "+t("Premium plan required"))} onPointerEnter={() => {if(featureAccess.canAccess(item.path))warmDashboardQuickAction(item.path)}} onFocus={() => {if(featureAccess.canAccess(item.path))warmDashboardQuickAction(item.path)}} onPointerDown={() => {if(featureAccess.canAccess(item.path))warmDashboardQuickAction(item.path)}} onClick={() => openQuickCreate(item)} className={"flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold "+item.tone}><item.icon size={16}/>{t(item.label)}</button>)}</div>}>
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

        {activeTab === "account" && featureAccess.canTab("account") && summary && summary.scope!=="home" && (isMobileOverview ? <MobileBusinessOverview summary={summary} navigate={navigate} money={money} number={number}/> : <>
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
            <Section desktopPanel="security" title={t("Security deposit")} action={<DashboardLink label="View all" onClick={() => navigate("/security-deposits")}/>}>
              <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><ShieldCheck size={20}/></span><p className="mt-3 text-2xl font-extrabold text-[#20223A]">{money(summary?.securityDepositTotal)}</p>
              <p className="mt-2 text-xs text-slate-500">{number(summary?.securityDepositCount)} {t("Customers with deposits")}</p>
            </Section>
          </div>
          <div data-metrics="account" className="jv-dashboard-metrics grid gap-3 grid-cols-2 lg:grid-cols-3">
            <DashboardMetric label="Payment today" value={money(summary?.todayCollection)} icon={HandCoins} tone="bg-emerald-50 text-emerald-700"/>
            <DashboardMetric label="Expenses today" value={featureAccess.canAccess("/expenses")?money(summary?.todayExpenses):t("Locked")} icon={Receipt} tone="bg-rose-50 text-rose-700"/>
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
        </>)}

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

        {quickCreate && featureAccess.canAccess(quickCreate.path) && (
          <Suspense fallback={<div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/45 p-4"><section role="dialog" aria-modal="true" className="rounded-2xl border border-slate-200 bg-white p-6 text-[#20223A]"><LoadingState compact message="Loading form..."/><button type="button" onClick={() => setQuickCreate(null)} className="mt-4 text-sm font-bold text-indigo-600">{t("Cancel")}</button></section></div>}>
            <QuickActionDialog action={quickCreate} onClose={() => setQuickCreate(null)} onSaved={saveQuickAction} />
          </Suspense>
        )}

        {/* One responsive dock; the workspace owns its animated desktop offset. */}
        {!isMobileOverview && <nav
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
                  onClick={() => switchTab(tab.id)}
                  data-feature-locked={!featureAccess.canTab(tab.id)}
                  aria-current={isActive ? "page" : undefined}
                  className="amrit-dashboard-dock-item"
                >
                  <span className="amrit-dashboard-dock-icon" aria-hidden="true">
                    {featureAccess.canTab(tab.id)?tab.icon:<LockKeyhole size={19}/>}
                  </span>
                  <span className="amrit-dashboard-dock-label">{t(tab.label)}</span>
                </button>
              );
            })}
          </div>
        </nav>}

      </div>
    </main>
  );
}
