import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  CheckCircle2,
  Gem,
  Clock,
  Package,
  RefreshCw,
  IndianRupee,
  TrendingUp,
  AlertTriangle,
  ArrowUpRight,
  SlidersHorizontal,
  CreditCard,
  ShieldAlert,
  Activity,
  Calendar,
  Search,
  BellRing,
  ClipboardCheck,
  History,
  Sparkles,
  X,
} from "lucide-react";
import { getAdminDashboardStats } from "../services/adminService";

/* ------------------------------
   Helpers
-------------------------------- */

function formatNumber(value) {
  return new Intl.NumberFormat("en-IN").format(Number(value) || 0);
}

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

function formatCurrency(value, currency = "INR") {
  const amount = Number(value) || 0;

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency || "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${formatNumber(amount)}`;
  }
}

function getCurrencyEntries(data) {
  if (!data || typeof data !== "object") return [];

  return Object.entries(data)
    .filter(([, value]) => Number.isFinite(Number(value)))
    .sort((a, b) => Number(b[1]) - Number(a[1]));
}

/* ------------------------------
   Smooth Count-Up Hook
-------------------------------- */

function useAnimatedNumber(target, loading, duration = 650) {
  const isNumeric = typeof target === "number" && !Number.isNaN(target);
  const [current, setCurrent] = useState(isNumeric ? 0 : target);

  useEffect(() => {
    if (loading || !isNumeric) {
      setCurrent(target);
      return undefined;
    }

    let frameId;
    const startTime = performance.now();

    const tick = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCurrent(Math.round(target * eased));

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target, loading, isNumeric, duration]);

  return current;
}

/* ------------------------------
   UI Primitives
-------------------------------- */

function KpiCard({
  title,
  value,
  subtext,
  icon: Icon,
  accent = "emerald",
  loading = false,
  to,
}) {
  const animated = useAnimatedNumber(value, loading);

  const iconThemes = {
    emerald: "bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/25",
    teal: "bg-teal-500/10 text-teal-600 ring-1 ring-teal-500/25",
    violet: "bg-violet-500/10 text-violet-600 ring-1 ring-violet-500/25",
    amber: "bg-amber-500/10 text-amber-600 ring-1 ring-amber-500/25",
    rose: "bg-rose-500/10 text-rose-600 ring-1 ring-rose-500/25",
  };

  const content = (
    <div className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400/70 hover:shadow-md sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold text-slate-500 sm:text-xs">
            {title}
          </p>

          {loading ? (
            <div className="mt-2 h-6 w-16 animate-pulse rounded-md bg-slate-100 sm:h-7" />
          ) : (
            <p className="mt-1.5 font-mono text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {formatNumber(animated)}
            </p>
          )}
        </div>

        <div
          className={`flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 sm:h-9.5 sm:w-9.5 ${
            iconThemes[accent] || iconThemes.emerald
          }`}
        >
          <Icon size={16} strokeWidth={2.2} />
        </div>
      </div>

      {subtext && (
        <div className="mt-2.5 flex items-center justify-between gap-1 border-t border-slate-100 pt-2">
          <p className="truncate text-[11px] text-slate-400">{subtext}</p>
          {to && (
            <ArrowUpRight
              size={13}
              className="shrink-0 text-slate-300 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-emerald-600"
            />
          )}
        </div>
      )}
    </div>
  );

  return to ? (
    <Link to={to} className="block focus:outline-none">
      {content}
    </Link>
  ) : (
    content
  );
}

function StatusBadge({ status }) {
  const normalized = String(status || "unknown").toLowerCase();

  const styles = {
    active: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/90",
    trialing: "bg-violet-50 text-violet-700 ring-1 ring-violet-200/90",
    suspended: "bg-rose-50 text-rose-700 ring-1 ring-rose-200/90",
    expired: "bg-rose-50 text-rose-700 ring-1 ring-rose-200/90",
    cancelled: "bg-slate-100 text-slate-600 ring-1 ring-slate-200/90",
    pending: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/90",
    unknown: "bg-slate-100 text-slate-600 ring-1 ring-slate-200/90",
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize sm:text-[11px] ${
        styles[normalized] || styles.unknown
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      <span>{normalized.replaceAll("_", " ")}</span>
    </span>
  );
}

function CurrencySummaryBlock({
  title,
  subtitle,
  icon: Icon,
  data,
  loading,
  emptyMessage,
  linkTo,
  linkLabel,
  dark = false,
}) {
  const entries = getCurrencyEntries(data);

  return (
    <div
      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-4 transition-all duration-200 sm:p-5 ${
        dark
          ? "border-slate-800 bg-[#090D16] text-white shadow-md"
          : "border-slate-200/90 bg-white text-slate-900 shadow-2xs hover:border-emerald-400/60"
      }`}
    >
      {dark && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-emerald-500/15 blur-2xl transition-transform duration-500 group-hover:scale-125"
        />
      )}

      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p
              className={`font-mono text-xs font-bold uppercase tracking-wider ${
                dark ? "text-emerald-400" : "text-slate-600"
              }`}
            >
              {title}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">{subtitle}</p>
          </div>

          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              dark
                ? "bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-sm shadow-emerald-500/25"
                : "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80"
            }`}
          >
            <Icon size={17} strokeWidth={2.2} />
          </div>
        </div>

        <div className="mt-4">
          {loading ? (
            <div
              className={`h-8 w-36 animate-pulse rounded-lg ${
                dark ? "bg-white/10" : "bg-slate-100"
              }`}
            />
          ) : entries.length === 0 ? (
            <p
              className={`py-2 text-xs ${
                dark ? "text-slate-400" : "text-slate-500"
              }`}
            >
              {emptyMessage}
            </p>
          ) : (
            <div className="space-y-2">
              {entries.map(([currency, amount], idx) => (
                <div
                  key={currency}
                  className="flex items-baseline justify-between gap-3"
                >
                  <span
                    className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${
                      dark
                        ? "bg-white/10 text-emerald-300"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {currency}
                  </span>

                  <span
                    className={`font-mono font-bold tracking-tight ${
                      idx === 0
                        ? "text-2xl sm:text-3xl"
                        : "text-base sm:text-lg"
                    } ${dark ? "text-white" : "text-slate-900"}`}
                  >
                    {formatCurrency(amount, currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div
        className={`mt-4 flex items-center justify-between border-t pt-3 ${
          dark ? "border-slate-800" : "border-slate-100"
        }`}
      >
        <span className="text-[11px] text-slate-400">
          Verified collections only
        </span>

        <Link
          to={linkTo}
          className={`inline-flex items-center gap-1 text-xs font-semibold transition ${
            dark
              ? "text-emerald-400 hover:text-emerald-300"
              : "text-emerald-600 hover:text-emerald-800"
          }`}
        >
          <span>{linkLabel}</span>
          <ArrowUpRight size={13} />
        </Link>
      </div>
    </div>
  );
}

/* ------------------------------
   Main Dashboard
-------------------------------- */

export default function AdminDashboard() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [barsReady, setBarsReady] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  // Interactive Recent Businesses filter & search
  const [bizSearch, setBizSearch] = useState("");
  const [bizStatusFilter, setBizStatusFilter] = useState("all");

  const loadDashboard = useCallback(async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
      }

      setError("");
      const result = await getAdminDashboardStats();
      setStats(result);
      setLastSyncedAt(new Date());
      requestAnimationFrame(() => setBarsReady(true));
    } catch (err) {
      console.error("Dashboard loading error:", err);
      if (!silent) {
        setError(err.message || "Unable to load dashboard statistics.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load + automatic background sync every 60s (no manual refresh button needed)
  useEffect(() => {
    loadDashboard(false);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadDashboard(true);
      }
    }, 60000);

    return () => window.clearInterval(intervalId);
  }, [loadDashboard]);

  const totalBusinesses = stats?.totalBusinesses ?? 0;
  const activeBusinesses = stats?.activeBusinesses ?? 0;
  const activeSubscriptions = stats?.activeSubscriptions ?? 0;
  const trialSubscriptions = stats?.trialSubscriptions ?? 0;
  const expiringSubscriptions = stats?.expiringSubscriptions ?? 0;
  const totalPlans = stats?.totalPlans ?? 0;
  const activePlans = stats?.activePlans ?? 0;
  const pendingRenewals = stats?.pendingRenewals ?? 0;

  const recentBusinesses = Array.isArray(stats?.recentBusinesses)
    ? stats.recentBusinesses
    : [];

  const filteredRecentBusinesses = useMemo(() => {
    return recentBusinesses.filter((business) => {
      const normalizedStatus = String(business.status || "").toLowerCase();
      const matchesStatus =
        bizStatusFilter === "all" || normalizedStatus === bizStatusFilter;

      const query = bizSearch.trim().toLowerCase();
      const matchesQuery =
        !query ||
        business.name?.toLowerCase().includes(query) ||
        business.id?.toLowerCase().includes(query);

      return matchesStatus && matchesQuery;
    });
  }, [recentBusinesses, bizSearch, bizStatusFilter]);

  const businessInactive = Math.max(totalBusinesses - activeBusinesses, 0);

  const activeBizPercent =
    totalBusinesses > 0
      ? Math.min(100, Math.round((activeBusinesses / totalBusinesses) * 100))
      : 0;

  const paidSharePercent =
    activeSubscriptions + trialSubscriptions > 0
      ? Math.round(
          (activeSubscriptions / (activeSubscriptions + trialSubscriptions)) *
            100
        )
      : 0;

  // Actionable alerts derived from live metrics
  const actionAlerts = useMemo(() => {
    const items = [];
    if (pendingRenewals > 0) {
      items.push({
        id: "renewals",
        tone: "amber",
        title: `${formatNumber(pendingRenewals)} Pending Renewal${
          pendingRenewals > 1 ? "s" : ""
        }`,
        detail: "Waiting for admin verification or activation",
        to: "/admin/renewals",
        cta: "Review Queue",
      });
    }
    if (expiringSubscriptions > 0) {
      items.push({
        id: "expiring",
        tone: "rose",
        title: `${formatNumber(expiringSubscriptions)} Subscription${
          expiringSubscriptions > 1 ? "s" : ""
        } Expiring Soon`,
        detail: "Scheduled to expire within the next 7 days",
        to: "/admin/subscriptions",
        cta: "Inspect Plans",
      });
    }
    return items;
  }, [pendingRenewals, expiringSubscriptions]);

  const quickShortcuts = [
    {
      title: "Registrations",
      subtitle: "Approve new signups",
      to: "/admin/registration-requests",
      icon: ClipboardCheck,
    },
    {
      title: "Businesses",
      subtitle: "Accounts & access",
      to: "/admin/businesses",
      icon: Building2,
    },
    {
      title: "Subscriptions",
      subtitle: "Plans & overrides",
      to: "/admin/subscriptions",
      icon: Gem,
    },
    {
      title: "Record Payment",
      subtitle: "Log manual entry",
      to: "/admin/revenue/new",
      icon: CreditCard,
    },
    {
      title: "Pricing Plans",
      subtitle: "Tiers & limits",
      to: "/admin/plans",
      icon: Package,
    },
    {
      title: "Audit Logs",
      subtitle: "Admin trail",
      to: "/admin/activity-logs",
      icon: History,
    },
    {
      title: "Renewals",
      subtitle: "Pending queue",
      to: "/admin/renewals",
      icon: RefreshCw,
    },
    {
      title: "Configuration",
      subtitle: "Global settings",
      to: "/admin/configuration",
      icon: SlidersHorizontal,
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* AUTO-SYNC LIVE TELEMETRY STATUS BAR (NO REFRESH BUTTON) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-2xs sm:px-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-500/25">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <span>AUTO-SYNC LIVE</span>
          </span>

          {!loading && totalBusinesses > 0 && (
            <span className="text-xs text-slate-500">
              <strong className="font-mono text-slate-900">
                {activeBizPercent}%
              </strong>{" "}
              active businesses ·{" "}
              <strong className="font-mono text-slate-900">
                {paidSharePercent}%
              </strong>{" "}
              paid ratio
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px] text-slate-400">
          <Activity size={12} className="text-emerald-600" />
          <span>
            {lastSyncedAt
              ? `Updated ${lastSyncedAt.toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })} IST`
              : amritStaticT("Connecting...")}
          </span>
        </div>
      </div>

      {/* ERROR BANNER */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3"
        >
          <AlertTriangle
            size={16}
            className="mt-0.5 shrink-0 text-rose-600"
          />
          <div>
            <p className="text-xs font-bold text-rose-900 sm:text-sm">
              Dashboard data could not be loaded
            </p>
            <p className="mt-0.5 text-[11px] text-rose-700">{error}</p>
          </div>
        </div>
      )}

      {/* ATTENTION RADAR (ONLY SHOWS WHEN RENEWALS OR EXPIRIES NEED ACTION) */}
      {!loading && actionAlerts.length > 0 && (
        <section className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
          {actionAlerts.map((alert) => (
            <Link
              key={alert.id}
              to={alert.to}
              className={`group flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${
                alert.tone === "rose"
                  ? "border-rose-200/90 bg-rose-50/80 text-rose-950"
                  : "border-amber-200/90 bg-amber-50/85 text-amber-950"
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    alert.tone === "rose"
                      ? "bg-rose-600 text-white"
                      : "bg-amber-500 text-slate-950"
                  }`}
                >
                  <BellRing size={16} />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-xs font-bold sm:text-sm">
                    {alert.title}
                  </p>
                  <p className="truncate text-[11px] opacity-80">
                    {alert.detail}
                  </p>
                </div>
              </div>

              <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white/90 px-2.5 py-1.5 text-[11px] font-bold text-slate-900 shadow-2xs transition group-hover:bg-[#090D16] group-hover:text-emerald-300">
                <span>{alert.cta}</span>
                <ArrowUpRight size={12} />
              </span>
            </Link>
          ))}
        </section>
      )}

      {/* REVENUE HERO CARDS */}
      <section className="grid grid-cols-1 gap-3 lg:grid-cols-2 sm:gap-4">
        <CurrencySummaryBlock
          dark
          title="Total Platform Collection"
          subtitle="All-time successful subscription revenue"
          icon={IndianRupee}
          data={stats?.totalCollectedByCurrency}
          loading={loading}
          emptyMessage="No successful payments recorded yet."
          linkTo="/admin/revenue"
          linkLabel="Revenue Ledger"
        />

        <CurrencySummaryBlock
          title="This Month's Collection"
          subtitle="Current calendar month · IST"
          icon={TrendingUp}
          data={stats?.monthlyCollectedByCurrency}
          loading={loading}
          emptyMessage="No successful payments this month."
          linkTo="/admin/revenue"
          linkLabel="Payment Records"
        />
      </section>

      {/* CORE KPI GRID */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-600">{amritStaticT("Platform Metrics")}</h2>
          <span className="text-[11px] text-slate-400">Tap card to inspect</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6 sm:gap-3">
          <KpiCard
            title="Total Businesses"
            value={totalBusinesses}
            subtext="All registered"
            icon={Building2}
            accent="teal"
            loading={loading}
            to="/admin/businesses"
          />

          <KpiCard
            title="Active Businesses"
            value={activeBusinesses}
            subtext={`${activeBizPercent}% active`}
            icon={CheckCircle2}
            accent="emerald"
            loading={loading}
            to="/admin/businesses"
          />

          <KpiCard
            title="Active Subs"
            value={activeSubscriptions}
            subtext="Paid & active"
            icon={Gem}
            accent="emerald"
            loading={loading}
            to="/admin/subscriptions"
          />

          <KpiCard
            title="In Trial"
            value={trialSubscriptions}
            subtext="Trial window"
            icon={Clock}
            accent="violet"
            loading={loading}
            to="/admin/subscriptions"
          />

          <KpiCard
            title="Active Plans"
            value={activePlans}
            subtext={`of ${formatNumber(totalPlans)} plans`}
            icon={Package}
            accent="amber"
            loading={loading}
            to="/admin/plans"
          />

          <KpiCard
            title="Pending Renewals"
            value={pendingRenewals}
            subtext="Awaiting action"
            icon={RefreshCw}
            accent="rose"
            loading={loading}
            to="/admin/renewals"
          />
        </div>
      </section>

      {/* SUBSCRIPTION & ACCOUNT HEALTH */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 sm:text-sm">{amritStaticT("Subscription & Account Health")}</h2>
            <p className="text-[11px] text-slate-400">
              Live status distribution across businesses & plans
            </p>
          </div>

          <Link
            to="/admin/subscriptions"
            className="inline-flex items-center gap-1 rounded-xl bg-[#090D16] px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500 hover:text-slate-950"
          >
            <span>{amritStaticT("Manage")}</span>
            <ArrowUpRight size={13} />
          </Link>
        </div>

        {/* DUAL-SEGMENT HEALTH BAR */}
        {!loading && totalBusinesses > 0 && (
          <div className="mt-3.5 space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[10px] font-semibold text-slate-500">
              <span>ACTIVE RATIO: {activeBizPercent}%</span>
              <span>
                {formatNumber(activeBusinesses)} / {formatNumber(totalBusinesses)}{" "}
                ACTIVE
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                style={{ width: barsReady ? `${activeBizPercent}%` : "0%" }}
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-700 ease-out"
              />
            </div>
          </div>
        )}

        <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3">
            <p className="text-[11px] font-semibold text-emerald-700">{amritStaticT("Active Subs")}</p>
            <p className="mt-1 font-mono text-lg font-bold text-emerald-950 sm:text-xl">
              {loading ? "—" : formatNumber(activeSubscriptions)}
            </p>
          </div>

          <div className="rounded-xl border border-violet-200/80 bg-violet-50/70 p-3">
            <p className="text-[11px] font-semibold text-violet-700">
              Trial Subs
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-violet-950 sm:text-xl">
              {loading ? "—" : formatNumber(trialSubscriptions)}
            </p>
          </div>

          <div className="rounded-xl border border-amber-200/80 bg-amber-50/80 p-3">
            <div className="flex items-center justify-between gap-1">
              <p className="text-[11px] font-semibold text-amber-800">
                Expiring (7d)
              </p>
              {expiringSubscriptions > 0 && (
                <AlertTriangle size={12} className="text-amber-600" />
              )}
            </div>
            <p className="mt-1 font-mono text-lg font-bold text-amber-950 sm:text-xl">
              {loading ? "—" : formatNumber(expiringSubscriptions)}
            </p>
          </div>

          <div className="rounded-xl border border-rose-200/80 bg-rose-50/70 p-3">
            <div className="flex items-center justify-between gap-1">
              <p className="text-[11px] font-semibold text-rose-700">
                Inactive Biz
              </p>
              {businessInactive > 0 && (
                <ShieldAlert size={12} className="text-rose-500" />
              )}
            </div>
            <p className="mt-1 font-mono text-lg font-bold text-rose-950 sm:text-xl">
              {loading ? "—" : formatNumber(businessInactive)}
            </p>
          </div>
        </div>
      </section>

      {/* BOTTOM SPLIT: FILTERABLE RECENT BUSINESSES + 8 COMMAND SHORTCUTS */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs xl:col-span-7">
          <div className="space-y-2.5 border-b border-slate-100 px-4 py-3 sm:px-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 sm:text-sm">{amritStaticT("Recent Businesses")}</h2>
                <p className="text-[11px] text-slate-400">
                  Latest onboarded accounts
                </p>
              </div>

              <Link
                to="/admin/businesses"
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 transition hover:text-emerald-800"
              >
                <span>View All</span>
                <ArrowUpRight size={13} />
              </Link>
            </div>

            {/* QUICK SEARCH & STATUS FILTER PILLS */}
            {!loading && recentBusinesses.length > 0 && (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search
                    size={13}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={bizSearch}
                    onChange={(e) => setBizSearch(e.target.value)}
                    placeholder={amritStaticT("Filter recent businesses...")}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-7 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white"
                  />
                  {bizSearch && (
                    <button
                      type="button"
                      onClick={() => setBizSearch("")}
                      aria-label={amritStaticT("Clear filter")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  {["all", "active", "pending"].map((statusKey) => (
                    <button
                      key={statusKey}
                      type="button"
                      onClick={() => setBizStatusFilter(statusKey)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize transition ${
                        bizStatusFilter === statusKey
                          ? "bg-[#090D16] text-emerald-300"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                      }`}
                    >
                      {statusKey}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {loading ? (
            <div className="divide-y divide-slate-100 p-4">
              {[1, 2, 3, 4].map((row) => (
                <div
                  key={row}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 animate-pulse rounded-xl bg-slate-100" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-32 animate-pulse rounded bg-slate-100" />
                      <div className="h-3 w-20 animate-pulse rounded bg-slate-100" />
                    </div>
                  </div>
                  <div className="h-5 w-16 animate-pulse rounded-full bg-slate-100" />
                </div>
              ))}
            </div>
          ) : filteredRecentBusinesses.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Building2 size={20} />
              </div>
              <p className="mt-3 text-sm font-bold text-slate-800">
                {recentBusinesses.length === 0
                  ? "No registered businesses yet"
                  : "No matching businesses"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {recentBusinesses.length === 0
                  ? "Newly created businesses will appear here automatically."
                  : "Try clearing the search or status filter."}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredRecentBusinesses.map((business) => {
                const initial =
                  business.name?.trim()?.charAt(0)?.toUpperCase() || "B";

                return (
                  <Link
                    key={business.id}
                    to={`/admin/businesses/${business.id}`}
                    className="group flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-slate-50 active:bg-emerald-50/40 sm:px-5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#090D16] font-mono text-xs font-bold text-emerald-400 transition-colors group-hover:bg-emerald-500 group-hover:text-slate-950">
                        {initial}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900 group-hover:text-emerald-700 sm:text-sm">
                          {business.name || "Unnamed business"}
                        </p>

                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                          <span className="font-mono">
                            #{business.id?.slice(0, 8) || "—"}
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar size={10} />
                            {formatDate(business.created_at)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <StatusBadge status={business.status} />
                      <ArrowUpRight
                        size={14}
                        className="hidden text-slate-300 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-emerald-600 sm:block"
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* COMMAND SHORTCUTS */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs sm:p-5 xl:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 sm:text-sm">{amritStaticT("Command Shortcuts")}</h2>
              <p className="text-[11px] text-slate-400">
                Direct access to HQ modules
              </p>
            </div>
            <Sparkles size={15} className="text-emerald-600" />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
            {quickShortcuts.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-400/70 hover:bg-white hover:shadow-xs active:scale-[0.98]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#090D16] text-emerald-400 transition-colors group-hover:bg-emerald-500 group-hover:text-slate-950">
                      <Icon size={15} strokeWidth={2.2} />
                    </div>

                    <ArrowUpRight
                      size={13}
                      className="text-slate-300 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-emerald-600"
                    />
                  </div>

                  <div className="mt-2.5">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {amritStaticT(item.title)}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] text-slate-500">
                      {item.subtitle}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
