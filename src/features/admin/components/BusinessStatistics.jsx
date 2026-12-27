import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useState } from "react";
import {
  Users,
  UserCheck,
  Archive,
  Truck,
  FileText,
  CreditCard,
  AlertTriangle,
} from "lucide-react";

// ======================================
// SMOOTH COUNT-UP HOOK
// ======================================

function useAnimatedCount(target, loading, duration = 650) {
  const isNumeric = typeof target === "number" && !Number.isNaN(target);
  const [display, setDisplay] = useState(isNumeric ? 0 : target);

  useEffect(() => {
    if (loading || !isNumeric) {
      setDisplay(target);
      return undefined;
    }

    let frameId;
    const startTime = performance.now();

    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      // Ease-out cubic curve
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target, loading, isNumeric, duration]);

  return display;
}

// ======================================
// STAT CARD COMPONENT
// ======================================

function StatCard({
  icon: Icon,
  label,
  value,
  subtext,
  accent = "default",
  featured = false,
  loading = false,
  delayMs = 0,
}) {
  const animatedValue = useAnimatedCount(value, loading);
  const isNumber = typeof value === "number" && !Number.isNaN(value);

  const formattedValue = loading
    ? null
    : isNumber
      ? animatedValue.toLocaleString("en-IN")
      : value ?? "Unavailable";

  const iconThemes = {
    featured: "bg-indigo-600 text-white shadow-sm shadow-indigo-600/30",
    emerald: "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80",
    indigo: "bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/80",
    slate: "bg-slate-100 text-slate-600 ring-1 ring-slate-200/80",
    default: "bg-white text-indigo-600 ring-1 ring-slate-200/80",
  };

  return (
    <div
      style={{ animationDelay: `${delayMs}ms` }}
      className={`group relative overflow-hidden rounded-2xl border p-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md sm:p-4 ${
        featured
          ? "col-span-2 border-slate-800 bg-[#161822] text-white shadow-sm sm:col-span-1"
          : "border-slate-200/80 bg-[#faf8f5] text-slate-900 hover:border-indigo-200 hover:bg-white"
      }`}
    >
      {/* SUBTLE TOP GLOW ON FEATURED CARD */}
      {featured && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-indigo-500/20 blur-xl transition-transform duration-500 group-hover:scale-125"
        />
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p
            className={`truncate text-[11px] font-semibold sm:text-xs ${
              featured ? "text-slate-400" : "text-slate-500"
            }`}
          >
            {label}
          </p>

          {loading ? (
            <div
              className={`mt-2 h-6 w-16 animate-pulse rounded-md sm:h-7 ${
                featured ? "bg-white/10" : "bg-slate-200/80"
              }`}
            />
          ) : (
            <p
              className={`mt-1.5 font-mono text-xl font-bold tracking-tight sm:text-2xl ${
                featured
                  ? "text-white"
                  : accent === "emerald"
                    ? "text-emerald-700"
                    : accent === "slate"
                      ? "text-slate-600"
                      : "text-slate-900"
              } ${!isNumber ? "font-sans text-sm font-medium text-slate-400" : ""}`}
            >
              {formattedValue}
            </p>
          )}
        </div>

        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105 sm:h-9 sm:w-9 ${
            featured ? iconThemes.featured : iconThemes[accent] || iconThemes.default
          }`}
        >
          <Icon size={16} strokeWidth={2.1} />
        </div>
      </div>

      {subtext && (
        <p
          className={`mt-2 truncate text-[10px] font-medium sm:text-[11px] ${
            featured ? "text-indigo-300" : "text-slate-400"
          }`}
        >
          {subtext}
        </p>
      )}
    </div>
  );
}

// ======================================
// MAIN BUSINESS STATISTICS
// ======================================

export default function BusinessStatistics({
  customers,
  activity,
  loading = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const totalCustomers = Number(customers?.total ?? 0);
  const activeCustomers = Number(customers?.active ?? 0);
  const activeRatio =
    totalCustomers > 0
      ? Math.min(100, Math.round((activeCustomers / totalCustomers) * 100))
      : 0;

  const customerCards = [
    {
      key: "total",
      label: "Total Customers",
      value: customers?.total,
      icon: Users,
      featured: true,
      subtext:
        totalCustomers > 0
          ? `${activeRatio}% currently active`
          : "All registered accounts",
    },
    {
      key: "active",
      label: "Active Customers",
      value: customers?.active,
      icon: UserCheck,
      accent: "emerald",
      subtext: "Receiving service",
    },
    {
      key: "archived",
      label: "Archived Customers",
      value: customers?.archived,
      icon: Archive,
      accent: "slate",
      subtext: "Inactive or paused",
    },
  ];

  const activityCards = [
    {
      label: "Total Deliveries",
      value: activity?.deliveries,
      icon: Truck,
      featured: true,
      subtext: "Completed & logged trips",
    },
    {
      label: "Total Invoices",
      value: activity?.invoices,
      icon: FileText,
      accent: "indigo",
      subtext: "Generated bills",
    },
    {
      label: "Payment Records",
      value: activity?.payments,
      icon: CreditCard,
      accent: "emerald",
      subtext: "Recorded collections",
    },
  ];

  const allErrors = [...(customers?.errors || []), ...(activity?.errors || [])];

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs sm:space-y-5 sm:p-5">
      {/* SECTION 1: CUSTOMER STATISTICS */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Customer Statistics")}</h2>

          {!loading && totalCustomers > 0 && (
            <div className="flex items-center gap-2">
              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100 sm:w-24">
                <div
                  style={{ width: `${activeRatio}%` }}
                  className="h-full rounded-full bg-indigo-600 transition-all duration-700 ease-out"
                />
              </div>
              <span className="text-[11px] font-semibold text-indigo-600">
                {activeRatio}% Active
              </span>
            </div>
          )}
        </div>

        {/* 2-COL COMPACT MOBILE GRID (Featured spans full width on phone, 3-col on tablet+) */}
        <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
          {customerCards.map((item, idx) => (
            <StatCard
              key={item.key}
              icon={item.icon}
              label={item.label}
              value={item.value}
              subtext={item.subtext}
              accent={item.accent}
              featured={item.featured}
              loading={loading}
              delayMs={idx * 60}
            />
          ))}
        </div>
      </div>

      {/* SECTION 2: BUSINESS ACTIVITY */}
      <div className="border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Business Activity")}</h2>
          <span className="text-[11px] font-medium text-slate-400">
            Lifetime volume
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
          {activityCards.map((item, idx) => (
            <StatCard
              key={item.label}
              icon={item.icon}
              label={item.label}
              value={item.value}
              subtext={item.subtext}
              accent={item.accent}
              featured={item.featured}
              loading={loading}
              delayMs={(idx + 3) * 60}
            />
          ))}
        </div>
      </div>

      {/* PARTIAL ERROR BANNER */}
      {allErrors.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/90 bg-amber-50/90 p-3">
          <AlertTriangle
            size={16}
            className="mt-0.5 shrink-0 text-amber-600"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-amber-900">
              Some statistics could not be loaded
            </p>
            <ul className="mt-1 list-inside list-disc space-y-0.5 text-[11px] text-amber-800">
              {allErrors.map((error, index) => (
                <li key={`${index}-${error}`} className="break-words">
                  {error}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
