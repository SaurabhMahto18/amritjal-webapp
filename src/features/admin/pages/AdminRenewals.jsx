import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { adminRenewalService } from "../services/adminRenewalService";

const FILTERS = ["all", "pending", "active", "cancelled"];
const EXPIRY_WINDOWS = [
  { id: "30", label: "All ≤ 30d", maxDays: 30 },
  { id: "7", label: "Critical ≤ 7d", maxDays: 7 },
  { id: "15", label: "8–15 Days", minDays: 8, maxDays: 15 },
  { id: "30_late", label: "16–30 Days", minDays: 16, maxDays: 30 },
];

// =====================================================
// LOCAL SVG ICONS (Zero external package dependency)
// =====================================================

function Icon({ name, className = "h-4 w-4" }) {
  const paths = {
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 11h18" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="10" cy="7" r="4" />
        <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    alert: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v4M12 16h.01" />
      </>
    ),
    x: <path d="m18 6-12 12M6 6l12 12" />,
    shield: (
      <>
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" />
      </>
    ),
    whatsapp: (
      <>
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
      </>
    ),
    download: (
      <>
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
      </>
    ),
    arrowRight: (
      <>
        <path d="M5 12h14M13 6l6 6-6 6" />
      </>
    ),
  };

  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.calendar}
    </svg>
  );
}

// Smooth count-up hook for KPI numbers
function useAnimatedNumber(target, duration = 450) {
  const [display, setDisplay] = useState(0);
  const prevRef = useRef(0);

  useEffect(() => {
    const end = Number(target) || 0;
    const start = prevRef.current;
    if (start === end) {
      setDisplay(end);
      return;
    }

    let frameId;
    const startTime = performance.now();

    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        prevRef.current = end;
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target, duration]);

  return display;
}

// =====================================================
// HELPERS & FORMATTING
// =====================================================

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatMoney(amount, currency = "INR") {
  if (amount === null || amount === undefined || amount === "") {
    return "—";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency || "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

function getInitials(name = "") {
  return (
    String(name)
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "HQ"
  );
}

function getPaymentAmount(payment) {
  if (!payment) return null;
  return payment.amount ?? payment.total_amount ?? payment.paid_amount ?? null;
}

function getPaymentMethod(payment) {
  if (!payment) return "—";
  return payment.payment_method || payment.method || payment.payment_mode || "—";
}

function getDaysRemaining(dateValue) {
  if (!dateValue) return null;
  const now = new Date();
  const end = new Date(dateValue);
  if (Number.isNaN(end.getTime())) return null;

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.ceil((target - today) / (1000 * 60 * 60 * 24));
}

// Build pre-filled WhatsApp renewal reminder URL
function buildWhatsAppReminderUrl(subscription) {
  const businessName = subscription.business?.name || "Partner";
  const planName = subscription.plan?.name || "Subscription";
  const expiryText = formatDate(subscription.ends_at);
  const daysText =
    subscription.daysRemaining === 0
      ? "today"
      : `in ${subscription.daysRemaining} day${
          subscription.daysRemaining === 1 ? "" : "s"
        }`;

  const message = `Namaste ${businessName},\n\nThis is a friendly reminder from *Amrit Jal HQ*. Your *${planName}* (${
    subscription.billing_cycle || "standard"
  }) subscription is due for renewal *${daysText}* on *${expiryText}*.\n\nPlease renew on time to ensure uninterrupted service for your customers. Thank you!`;

  const rawPhone = String(subscription.business?.phone || "").replace(/\D/g, "");
  const formattedPhone =
    rawPhone.length === 10
      ? `91${rawPhone}`
      : rawPhone.length >= 11
      ? rawPhone
      : "";

  const encodedText = encodeURIComponent(message);
  return formattedPhone
    ? `https://wa.me{formattedPhone}?text=${encodedText}`
    : `https://wa.me{encodedText}`;
}

function exportRenewalsCSV(activeTab, rows) {
  if (!rows?.length) return;

  const escapeCSV = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

  let headers;
  let csvRows;

  if (activeTab === "history") {
    headers = [
      "Business",
      "Business ID",
      "Plan",
      "Billing Cycle",
      "Amount",
      "Payment Method",
      "Start Date",
      "End Date",
      "Status",
    ];
    csvRows = rows.map((r) => [
      r.business?.name || "",
      r.business_id || "",
      r.plan?.name || "",
      r.billing_cycle || "",
      getPaymentAmount(r.payment) ?? "",
      getPaymentMethod(r.payment),
      formatDate(r.scheduled_start_at),
      formatDate(r.scheduled_end_at),
      r.status || "",
    ]);
  } else {
    headers = [
      "Business",
      "Phone",
      "Plan",
      "Billing Cycle",
      "Expiry Date",
      "Days Remaining",
      "Status",
    ];
    csvRows = rows.map((s) => [
      s.business?.name || "",
      s.business?.phone || "",
      s.plan?.name || "",
      s.billing_cycle || "",
      formatDate(s.ends_at),
      s.daysRemaining,
      s.status || "",
    ]);
  }

  const csv = [headers, ...csvRows]
    .map((line) => line.map(escapeCSV).join(","))
    .join("\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `amrit-jal-${
    activeTab === "history" ? "renewals" : "expirations"
  }-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// =====================================================
// UI COMPONENTS (Screenshot Hybrid Contrast Theme)
// =====================================================

function StatCard({
  label,
  value,
  detail,
  icon,
  tone = "emerald",
  heroDark = false,
  active = false,
  onClick,
  delay = 0,
}) {
  const animatedVal = useAnimatedNumber(value);

  const tones = {
    emerald: "bg-emerald-50 text-emerald-600 ring-emerald-200/80",
    amber: "bg-amber-50 text-amber-600 ring-amber-200/80",
    indigo: "bg-indigo-50 text-indigo-600 ring-indigo-200/80",
    rose: "bg-rose-50 text-rose-600 ring-rose-200/80",
  };

  if (heroDark) {
    return (
      <button
        type="button"
        onClick={onClick}
        style={{ animationDelay: `${delay}ms` }}
        aria-pressed={active}
        className={`hq-fade-up group relative overflow-hidden rounded-2xl border bg-[#090D16] p-4 text-left text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 sm:p-5 ${
          active
            ? "border-emerald-400 ring-2 ring-emerald-500/35"
            : "border-slate-800 hover:border-slate-700"
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-emerald-500/25 blur-2xl"
        />

        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-slate-300">
              {label}
            </p>
            <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-white sm:text-3xl">
              {animatedVal.toLocaleString("en-IN")}
            </p>
            <p className="mt-2 truncate text-[11px] text-emerald-400/90">
              {detail}
            </p>
          </div>

          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/35 transition-transform group-hover:scale-105">
            <Icon name={icon} className="h-4 w-4" />
          </span>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      style={{ animationDelay: `${delay}ms` }}
      aria-pressed={active}
      className={`hq-fade-up group relative overflow-hidden rounded-2xl border bg-white p-4 text-left transition-all duration-200 hover:-translate-y-0.5 sm:p-5 ${
        active
          ? "border-emerald-500 ring-2 ring-emerald-500/25 shadow-sm"
          : "border-slate-200/90 hover:border-slate-300 hover:shadow-sm"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-slate-500">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-slate-900 sm:text-3xl">
            {animatedVal.toLocaleString("en-IN")}
          </p>
          <p className="mt-2 truncate text-[11px] text-slate-400">{detail}</p>
        </div>

        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform group-hover:scale-105 ${
            tones[tone] || tones.emerald
          }`}
        >
          <Icon name={icon} className="h-4 w-4" />
        </span>
      </div>
    </button>
  );
}

function StatusBadge({ status }) {
  const styles = {
    pending: "bg-amber-50 text-amber-700 ring-amber-200/80",
    active: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    cancelled: "bg-rose-50 text-rose-700 ring-rose-200/80",
    expired: "bg-rose-50 text-rose-700 ring-rose-200/80",
    trialing: "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
  };

  const normalized = String(status || "unknown").toLowerCase();

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ${
        styles[normalized] || "bg-slate-100 text-slate-600 ring-slate-200"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {normalized.replaceAll("_", " ")}
    </span>
  );
}

// =====================================================
// MAIN PAGE (PART 2 OF 2 - PASTE DIRECTLY BELOW PART 1)
// =====================================================

export default function AdminRenewals() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [renewals, setRenewals] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expiryWindow, setExpiryWindow] = useState("30");
  const [activeTab, setActiveTab] = useState("history");
  const [notice, setNotice] = useState(null);
  const [remindedIds, setRemindedIds] = useState({});

  // SEO Protection: Prevent search engine indexing of internal admin routes
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Renewals & Expirations | Amrit Jal HQ";

    let metaRobots = document.querySelector('meta[name="robots"]');
    const createdMeta = !metaRobots;
    const prevContent = metaRobots?.getAttribute("content") || "";

    if (!metaRobots) {
      metaRobots = document.createElement("meta");
      metaRobots.setAttribute("name", "robots");
      document.head.appendChild(metaRobots);
    }
    metaRobots.setAttribute("content", "noindex, nofollow, noarchive");

    return () => {
      document.title = prevTitle;
      if (createdMeta && metaRobots) {
        metaRobots.remove();
      } else if (metaRobots) {
        metaRobots.setAttribute("content", prevContent);
      }
    };
  }, []);

  // Load renewals & active subscriptions (supports silent background sync)
  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setSyncing(true);
    } else {
      setLoading(true);
      setNotice(null);
    }

    try {
      const [renewalRows, subscriptionRows] = await Promise.all([
        adminRenewalService.getRenewals(),
        adminRenewalService.getCurrentSubscriptions(),
      ]);

      setRenewals(renewalRows || []);
      setSubscriptions(subscriptionRows || []);
    } catch (error) {
      if (!silent) {
        setNotice({
          type: "error",
          text: error.message || "Unable to load renewal information.",
        });
      }
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, []);

  // Initial load + 60s silent background auto-sync (replaces top refresh button)
  useEffect(() => {
    loadData();
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        loadData({ silent: true });
      }
    }, 60000);

    return () => clearInterval(interval);
  }, [loadData]);

  const metrics = useMemo(() => {
    let pending = 0;
    let active = 0;
    let cancelled = 0;

    for (const item of renewals) {
      if (item.status === "pending") pending++;
      else if (item.status === "active") active++;
      else if (item.status === "cancelled") cancelled++;
    }

    return {
      total: renewals.length,
      pending,
      active,
      cancelled,
    };
  }, [renewals]);

  // All active subscriptions expiring in the next 30 days
  const allExpiring30d = useMemo(() => {
    return subscriptions
      .map((subscription) => ({
        ...subscription,
        daysRemaining: getDaysRemaining(subscription.ends_at),
      }))
      .filter(
        (subscription) =>
          subscription.status === "active" &&
          subscription.daysRemaining !== null &&
          subscription.daysRemaining >= 0 &&
          subscription.daysRemaining <= 30
      )
      .sort((a, b) => a.daysRemaining - b.daysRemaining);
  }, [subscriptions]);

  // Filtered upcoming expirations (by search + urgency window pill)
  const upcomingRenewals = useMemo(() => {
    const query = search.trim().toLowerCase();
    const selectedWin =
      EXPIRY_WINDOWS.find((w) => w.id === expiryWindow) || EXPIRY_WINDOWS[0];

    return allExpiring30d.filter((subscription) => {
      const minOk =
        selectedWin.minDays === undefined ||
        subscription.daysRemaining >= selectedWin.minDays;
      const maxOk = subscription.daysRemaining <= selectedWin.maxDays;
      if (!minOk || !maxOk) return false;

      if (!query) return true;
      const haystack = [
        subscription.business?.name,
        subscription.business?.phone,
        subscription.business_id,
        subscription.plan?.name,
        subscription.billing_cycle,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [allExpiring30d, search, expiryWindow]);

  const filteredRenewals = useMemo(() => {
    const query = search.trim().toLowerCase();

    return renewals.filter((renewal) => {
      const statusMatches =
        statusFilter === "all" || renewal.status === statusFilter;

      const searchableText = [
        renewal.business?.name,
        renewal.plan?.name,
        renewal.plan?.code,
        renewal.payment_id,
        renewal.billing_cycle,
        renewal.id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const searchMatches = !query || searchableText.includes(query);
      return statusMatches && searchMatches;
    });
  }, [renewals, search, statusFilter]);

  const hasActiveFilter =
    search.trim() !== "" ||
    (activeTab === "history" && statusFilter !== "all") ||
    (activeTab === "upcoming" && expiryWindow !== "30");

  const activeRows =
    activeTab === "history" ? filteredRenewals : upcomingRenewals;

  return (
    <section
      aria-label={amritStaticT("Renewal management")}
      className="w-full min-w-0 space-y-4 sm:space-y-5"
    >
      {/* Keyframe animations */}
      <style>{`
        @keyframes hqFadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .hq-fade-up {
          animation: hqFadeUp 0.32s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>

      {/* ERROR NOTICE */}
      {notice && (
        <div
          role="alert"
          className="hq-fade-up flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 sm:text-sm"
        >
          <Icon name="alert" className="h-4 w-4 shrink-0 text-rose-600" />
          <span className="flex-1">{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="rounded-lg p-1 text-rose-700/70 transition hover:bg-rose-100"
            aria-label={amritStaticT("Dismiss error")}
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* TOP 4 KPI ROW (1st Card Obsidian Hero + 3 Crisp White Cards) */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label={amritStaticT("Total Renewals")}
          value={metrics.total}
          detail="All recorded entries"
          icon="calendar"
          heroDark
          active={activeTab === "history" && statusFilter === "all"}
          onClick={() => {
            setActiveTab("history");
            setStatusFilter("all");
          }}
          delay={0}
        />

        <StatCard
          label={amritStaticT("Pending Activation")}
          value={metrics.pending}
          detail="Queued for start date"
          icon="clock"
          tone="amber"
          active={activeTab === "history" && statusFilter === "pending"}
          onClick={() => {
            setActiveTab("history");
            setStatusFilter((prev) =>
              activeTab === "history" && prev === "pending" ? "all" : "pending"
            );
          }}
          delay={45}
        />

        <StatCard
          label={amritStaticT("Activated")}
          value={metrics.active}
          detail="Live & applied plans"
          icon="check"
          tone="emerald"
          active={activeTab === "history" && statusFilter === "active"}
          onClick={() => {
            setActiveTab("history");
            setStatusFilter((prev) =>
              activeTab === "history" && prev === "active" ? "all" : "active"
            );
          }}
          delay={90}
        />

        <StatCard
          label={amritStaticT("Expiring (30d)")}
          value={allExpiring30d.length}
          detail="Active plans due soon"
          icon="users"
          tone="indigo"
          active={activeTab === "upcoming"}
          onClick={() => setActiveTab("upcoming")}
          delay={135}
        />
      </div>

      {/* FILTER & VIEW SWITCHER BAR */}
      <div
        style={{ animationDelay: "160ms" }}
        className="hq-fade-up space-y-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs sm:p-4"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Segmented Switcher */}
          <div
            role="tablist"
            aria-label={amritStaticT("Renewal views")}
            className="grid grid-cols-2 gap-1.5 sm:flex"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "history"}
              onClick={() => setActiveTab("history")}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
                activeTab === "history"
                  ? "bg-[#090D16] text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
              }`}
            >
              <Icon name="calendar" className="h-4 w-4" />
              <span>Renewal History</span>
              <span
                className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                  activeTab === "history"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-white text-slate-600"
                }`}
              >
                {renewals.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "upcoming"}
              onClick={() => setActiveTab("upcoming")}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
                activeTab === "upcoming"
                  ? "bg-[#090D16] text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
              }`}
            >
              <Icon name="clock" className="h-4 w-4" />
              <span>Upcoming Expirations</span>
              {allExpiring30d.length > 0 && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                    activeTab === "upcoming"
                      ? "bg-amber-500/20 text-amber-300"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {allExpiring30d.length}
                </span>
              )}
            </button>
          </div>

          {/* Search & Status Select */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:w-64">
              <Icon
                name="search"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={amritStaticT("Search business, plan, payment…")}
                aria-label={amritStaticT("Search renewals")}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
              />
            </div>

            {activeTab === "history" && (
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label={amritStaticT("Filter renewal status")}
                className="h-10 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white sm:text-sm"
              >
                {FILTERS.map((filter) => (
                  <option key={filter} value={filter}>
                    {filter === "all"
                      ? "All Renewal Statuses"
                      : filter.charAt(0).toUpperCase() + filter.slice(1)}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Urgency Window Filter Pills */}
        {activeTab === "upcoming" && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
            <span className="mr-1 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Window:
            </span>
            {EXPIRY_WINDOWS.map((win) => {
              const selected = expiryWindow === win.id;
              return (
                <button
                  key={win.id}
                  type="button"
                  onClick={() => setExpiryWindow(win.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    selected
                      ? "bg-[#090D16] text-emerald-400 shadow-2xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
                  }`}
                >
                  {win.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-slate-500">
          <p>{amritStaticT("Showing")}{" "}
            <strong className="font-bold text-slate-900">
              {activeRows.length}
            </strong>{" "}
            matching record(s)
          </p>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setExpiryWindow("30");
              }}
              className="font-bold text-emerald-700 transition hover:text-emerald-800"
            >{amritStaticT("Reset filters")}</button>
          )}
        </div>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: CHRONOLOGICAL RENEWAL AUDIT LEDGER                         */}
      {/* ================================================================= */}
      {activeTab === "history" && (
        <div
          style={{ animationDelay: "200ms" }}
          className="hq-fade-up overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Renewal Audit Ledger")}</h2>
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/70">
                {filteredRenewals.length}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-1.5 text-[11px] font-medium text-slate-400 sm:inline-flex">
                <Icon
                  name="refresh"
                  className={`h-3.5 w-3.5 ${
                    syncing ? "animate-spin text-emerald-600" : ""
                  }`}
                />
                <span>{syncing ? "Syncing…" : "Auto-sync"}</span>
              </div>

              <button
                type="button"
                onClick={() => exportRenewalsCSV("history", filteredRenewals)}
                disabled={!filteredRenewals.length}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50/50 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon name="download" className="h-3.5 w-3.5 text-emerald-600" />
                <span>{amritStaticT("Export CSV")}</span>
              </button>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 p-4">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-16 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : filteredRenewals.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#090D16] text-emerald-400">
                <Icon name="calendar" className="h-5 w-5" />
              </div>
              <h3 className="mt-3.5 text-sm font-bold text-slate-900">{amritStaticT("No renewal records found")}</h3>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Renewal records appear automatically when subscription payments
                are processed.
              </p>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("all");
                  }}
                  className="mt-3.5 rounded-xl bg-[#090D16] px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
                >{amritStaticT("Reset filters")}</button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredRenewals.map((renewal) => {
                const paymentAmount = getPaymentAmount(renewal.payment);
                const currency = renewal.payment?.currency || "INR";

                return (
                  <article
                    key={renewal.id}
                    className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-slate-50/80 lg:flex-row lg:items-center lg:px-5"
                  >
                    {/* Business & Plan Identity */}
                    <div className="flex min-w-0 items-center gap-3 lg:w-[34%]">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#090D16] font-mono text-xs font-extrabold text-emerald-400">
                        {getInitials(renewal.business?.name)}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-sm font-bold text-slate-900">
                            {renewal.business?.name || "Unknown business"}
                          </h3>
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                            {renewal.plan?.name || "Plan"}
                          </span>
                        </div>

                        <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                          {renewal.billing_cycle || "monthly"} ·{" "}
                          {getPaymentMethod(renewal.payment)}
                        </p>
                      </div>
                    </div>

                    {/* Visual Validity Window Pill */}
                    <div className="flex items-center gap-2 rounded-xl border border-slate-200/70 bg-slate-50/80 px-3 py-2 text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">
                        {formatDate(renewal.scheduled_start_at)}
                      </span>
                      <Icon
                        name="arrowRight"
                        className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                      />
                      <span className="font-semibold text-slate-800">
                        {formatDate(renewal.scheduled_end_at)}
                      </span>
                    </div>

                    {/* Amount & Status */}
                    <div className="flex items-center justify-between gap-4 lg:justify-end">
                      <div className="text-left lg:text-right">
                        <p className="text-sm font-extrabold tabular-nums text-emerald-700">
                          {formatMoney(paymentAmount, currency)}
                        </p>
                        <p className="font-mono text-[10px] text-slate-400">
                          {renewal.payment_id
                            ? `Ref: ${String(renewal.payment_id).slice(0, 8)}…`
                            : "Manual / System"}
                        </p>
                      </div>

                      <StatusBadge status={renewal.status} />
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-400 sm:px-5">{amritStaticT("Showing")}{" "}
            <strong className="font-semibold text-slate-700">
              {filteredRenewals.length}
            </strong>{" "}{amritStaticT("of") + " "}{renewals.length} renewal entries
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: HIGH-CONTRAST EXPIRY ACTION CARDS                          */}
      {/* ================================================================= */}
      {activeTab === "upcoming" && (
        <div style={{ animationDelay: "200ms" }} className="hq-fade-up space-y-3">
          {/* Toolbar Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-2xs sm:px-5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Actionable Expiration Watchlist")}</h2>
              <span className="rounded-md bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-800 ring-1 ring-amber-200/80">
                {upcomingRenewals.length}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-1.5 text-[11px] font-medium text-slate-400 sm:inline-flex">
                <Icon
                  name="refresh"
                  className={`h-3.5 w-3.5 ${
                    syncing ? "animate-spin text-emerald-600" : ""
                  }`}
                />
                <span>{syncing ? "Syncing…" : "Auto-sync"}</span>
              </div>

              <button
                type="button"
                onClick={() => exportRenewalsCSV("upcoming", upcomingRenewals)}
                disabled={!upcomingRenewals.length}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50/50 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon name="download" className="h-3.5 w-3.5 text-emerald-600" />
                <span>{amritStaticT("Export CSV")}</span>
              </button>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-44 animate-pulse rounded-2xl border border-slate-200/80 bg-white"
                />
              ))}
            </div>
          ) : upcomingRenewals.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/90 bg-white px-5 py-12 text-center shadow-2xs">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
                <Icon name="check" className="h-5 w-5" />
              </div>
              <h3 className="mt-3.5 text-sm font-bold text-slate-900">{amritStaticT("No upcoming expirations in this window")}</h3>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                All active business subscriptions in this timeframe are in good
                standing.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {upcomingRenewals.map((subscription) => {
                const urgent = subscription.daysRemaining <= 7;
                const wasReminded = Boolean(remindedIds[subscription.id]);
                const progressPct = Math.max(
                  6,
                  Math.min(
                    100,
                    Math.round((subscription.daysRemaining / 30) * 100)
                  )
                );

                return (
                  <article
                    key={subscription.id}
                    className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md border-l-4 ${
                      urgent ? "border-l-rose-500" : "border-l-amber-500"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#090D16] font-mono text-xs font-extrabold text-emerald-400">
                            {getInitials(subscription.business?.name)}
                          </div>
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-bold text-slate-900">
                              {subscription.business?.name || "Unknown business"}
                            </h3>
                            <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                              {subscription.business?.phone ||
                                subscription.business_id}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold tabular-nums ring-1 ${
                            urgent
                              ? "bg-rose-50 text-rose-700 ring-rose-200/80"
                              : "bg-amber-50 text-amber-700 ring-amber-200/80"
                          }`}
                        >
                          {subscription.daysRemaining === 0
                            ? "Due today"
                            : `${subscription.daysRemaining}d left`}
                        </span>
                      </div>

                      {/* Plan & Expiry Metadata Strip */}
                      <div className="mt-3.5 flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/80 px-3 py-2 text-xs">
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700">
                          {subscription.plan?.name || "Plan"} ·{" "}
                          <span className="capitalize">
                            {subscription.billing_cycle || "monthly"}
                          </span>
                        </span>
                        <span className="font-semibold text-slate-700">
                          {formatDate(subscription.ends_at)}
                        </span>
                      </div>

                      {/* Countdown Progress Bar */}
                      <div className="mt-3 space-y-1">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            style={{ width: `${progressPct}%` }}
                            className={`h-full rounded-full transition-all duration-500 ${
                              urgent ? "bg-rose-500" : "bg-amber-500"
                            }`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* One-Click WhatsApp Reminder Action */}
                    <div className="mt-4 pt-1">
                      <a
                        href={buildWhatsAppReminderUrl(subscription)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setRemindedIds((prev) => ({
                            ...prev,
                            [subscription.id]: true,
                          }))
                        }
                        className={`inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                          wasReminded
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "bg-[#090D16] text-white shadow-2xs hover:bg-slate-800"
                        }`}
                      >
                        <Icon
                          name="whatsapp"
                          className={`h-3.5 w-3.5 ${
                            wasReminded ? "text-emerald-600" : "text-emerald-400"
                          }`}
                        />
                        <span>
                          {wasReminded
                            ? "Reminder Sent · Send Again"
                            : amritStaticT("Send WhatsApp Reminder")}
                        </span>
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* PASSIVE AUDIT NOTICE FOOTER */}
      <div className="hq-fade-up flex items-start gap-2.5 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 text-[11px] leading-relaxed text-slate-500 shadow-2xs">
        <Icon
          name="shield"
          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
        />
        <p>
          Renewal history is an immutable read-only audit ledger. Renewal
          activations and payment recordings execute automatically through the
          subscription payment workflow and scheduled renewal processor.
        </p>
      </div>
    </section>
  );
}
