import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  AlertTriangle,
  Copy,
  Check,
  Sparkles,
  BarChart3,
  CreditCard,
  LayoutGrid,
  ShieldAlert,
  Calendar,
} from "lucide-react";

import { getBusinessOverview } from "../services/businessService";

import BusinessOverview from "../components/BusinessOverview";
import BusinessStatistics from "../components/BusinessStatistics";
import BusinessSubscriptionHistory from "../components/BusinessSubscriptionHistory";

function StatusPill({ status }) {
  const normalized = String(status || "unknown").toLowerCase();

  const styles = {
    active: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/35",
    trialing: "bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/35",
    suspended: "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/35",
    expired: "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/35",
    pending: "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/35",
    unknown: "bg-white/10 text-slate-300 ring-1 ring-white/15",
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
        styles[normalized] || styles.unknown
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      <span>{normalized.replaceAll("_", " ")}</span>
    </span>
  );
}

export default function AdminBusinessDetails() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { businessId } = useParams();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState(false);
  const [mobileTab, setMobileTab] = useState("all");

  // SEO & Private Admin Indexing Guard
  useEffect(() => {
    const prevTitle = document.title;
    const bizName = data?.business?.name;
    document.title = bizName
      ? `${bizName} · Business Inspector | JalVyapar HQ`
      : "Business Inspector | JalVyapar HQ";

    let robotsMeta = document.querySelector('meta[name="robots"]');
    const existed = Boolean(robotsMeta);
    if (!robotsMeta) {
      robotsMeta = document.createElement("meta");
      robotsMeta.setAttribute("name", "robots");
      document.head.appendChild(robotsMeta);
    }
    const prevContent = robotsMeta.getAttribute("content");
    robotsMeta.setAttribute(
      "content",
      "noindex, nofollow, noarchive, nosnippet"
    );

    return () => {
      document.title = prevTitle;
      if (existed) {
        if (prevContent !== null) robotsMeta.setAttribute("content", prevContent);
        else robotsMeta.removeAttribute("content");
      } else {
        robotsMeta.remove();
      }
    };
  }, [data?.business?.name]);

  const loadBusiness = useCallback(
    async (silent = false) => {
      if (!businessId) {
        setError("Business ID is missing.");
        setLoading(false);
        return;
      }

      if (!silent) {
        setLoading(true);
      }
      setError("");

      try {
        const result = await getBusinessOverview(businessId);

        if (!result.business) {
          throw new Error(
            result.errors?.join(", ") || "Business not found."
          );
        }

        setData(result);

        if (result.errors?.length > 0) {
          setError(result.errors.join(" | "));
        }
      } catch (err) {
        if (!silent) {
          setError(err.message || "Unable to load business details.");
        }
      } finally {
        setLoading(false);
      }
    },
    [businessId]
  );

  // Initial load + automatic 60s silent background sync (no refresh button)
  useEffect(() => {
    loadBusiness(false);

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadBusiness(true);
      }
    }, 60000);

    return () => window.clearInterval(timer);
  }, [loadBusiness]);

  const handleCopyId = async () => {
    if (!businessId) return;
    try {
      await navigator.clipboard.writeText(businessId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  // ======================================
  // COMPACT SKELETON LOADING STATE
  // ======================================
  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-2xl bg-[#090D16]/90" />
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="h-24 animate-pulse rounded-2xl bg-white" />
          <div className="h-24 animate-pulse rounded-2xl bg-white" />
          <div className="h-24 animate-pulse rounded-2xl bg-white" />
        </div>
        <div className="h-64 animate-pulse rounded-2xl bg-white" />
      </div>
    );
  }

  // ======================================
  // NOT FOUND STATE
  // ======================================
  if (!data?.business) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-200">
          <ShieldAlert size={22} />
        </div>

        <h2 className="mt-3 text-base font-bold text-slate-900 sm:text-lg">{amritStaticT("Business Not Found")}</h2>

        <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
          {error || "Unable to locate this business record in the database."}
        </p>

        <Link
          to="/admin/businesses"
          className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#090D16] px-4 py-2.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500 hover:text-slate-950"
        >
          <ArrowLeft size={14} />
          <span>Back to Businesses</span>
        </Link>
      </div>
    );
  }

  const business = data.business;
  const initial = business.name?.trim()?.charAt(0)?.toUpperCase() || "B";

  const createdLabel = business.created_at
    ? new Date(business.created_at).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : null;

  const mobileTabs = [
    { id: "all", label: "All", icon: LayoutGrid },
    { id: "overview", label: "Overview", icon: Building2 },
    { id: "stats", label: "Stats", icon: BarChart3 },
    { id: "billing", label: "Plan", icon: CreditCard },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* OBSIDIAN (#090D16) BUSINESS DOSSIER BANNER */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#090D16] p-4 text-white shadow-md sm:p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-emerald-500/15 blur-2xl"
        />

        <div className="relative flex flex-col justify-between gap-3.5 sm:flex-row sm:items-center">
          {/* LEFT: BACK + AVATAR + BUSINESS IDENTITY */}
          <div className="flex min-w-0 items-start gap-3 sm:items-center">
            <Link
              to="/admin/businesses"
              aria-label="Back to businesses"
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:border-emerald-500/40 hover:bg-emerald-500/15 hover:text-emerald-300 active:scale-95 sm:mt-0"
            >
              <ArrowLeft size={16} />
            </Link>

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 font-mono text-lg font-black text-slate-950 shadow-md shadow-emerald-500/25">
              {initial}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-base font-extrabold tracking-tight text-white sm:text-lg">
                  {business.name || "Unnamed Business"}
                </h1>
                <StatusPill status={business.status} />
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                <button
                  type="button"
                  onClick={handleCopyId}
                  className="inline-flex items-center gap-1 rounded-md bg-white/5 px-2 py-0.5 font-mono text-[10px] text-slate-300 transition hover:bg-white/10 hover:text-emerald-300 active:scale-95"
                >
                  <span>{amritStaticT("ID:") + " "}{business.id?.slice(0, 12)}…</span>
                  {copiedId ? (
                    <Check size={11} className="text-emerald-400" />
                  ) : (
                    <Copy size={11} />
                  )}
                </button>

                {createdLabel && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={11} className="text-emerald-400" />
                    <span>{amritStaticT("Joined") + " "}{createdLabel}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: AUTO-SYNC LIVE BADGE */}
          <div className="flex items-center self-start sm:self-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              <Sparkles size={11} />
              <span>Live Profile</span>
            </span>
          </div>
        </div>
      </section>

      {/* PARTIAL LOAD WARNING */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900"
        >
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" />
          <span>Some details could not be loaded: {error}</span>
        </div>
      )}

      {/* MOBILE COMPACT SECTION SWITCHER (< md) */}
      <div
        role="tablist"
        aria-label={amritStaticT("Business detail sections")}
        className="grid grid-cols-4 gap-1 rounded-2xl border border-slate-200/90 bg-white p-1 shadow-2xs md:hidden"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const active = mobileTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMobileTab(tab.id)}
              className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition active:scale-95 ${
                active
                  ? "bg-[#090D16] text-emerald-300 shadow-2xs"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon size={13} />
              <span>{amritStaticT(tab.label)}</span>
            </button>
          );
        })}
      </div>

      {/* SECTION 1: BUSINESS OVERVIEW */}
      {(mobileTab === "all" || mobileTab === "overview") && (
        <div className="animate-[fadeIn_220ms_ease-out]">
          <BusinessOverview business={business} />
        </div>
      )}

      {/* SECTION 2: BUSINESS STATISTICS */}
      {(mobileTab === "all" || mobileTab === "stats") && (
        <div className="animate-[fadeIn_260ms_ease-out]">
          <BusinessStatistics
            customers={data.customers}
            activity={data.activity}
            loading={loading}
          />
        </div>
      )}

      {/* SECTION 3: SUBSCRIPTION HISTORY */}
      {(mobileTab === "all" || mobileTab === "billing") && (
        <div className="animate-[fadeIn_300ms_ease-out]">
          <BusinessSubscriptionHistory subscription={data.subscription} />
        </div>
      )}
    </div>
  );
}
