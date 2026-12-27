import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Crown,
  Users,
  CalendarDays,
  Clock,
  ArrowUpRight,
  Receipt,
  Sparkles,
  ShieldCheck,
  RefreshCw,
  Layers,
  AlertCircle,
} from "lucide-react";

import { getMySubscription } from "../services/subscriptionService";
import { dateText, useAsync } from "./subscriptionUi";

function getDaysRemaining(endDate) {
  if (!endDate) return null;
  const end = new Date(endDate);
  if (Number.isNaN(end.getTime())) return null;

  const diffMs = end.getTime() - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

function getStatusBadge(status) {
  const normalized = String(status || "active").toLowerCase();

  if (normalized === "active" || normalized === "trialing") {
    return {
      label: normalized === "trialing" ? "Trial Active" : "Active Plan",
      classes: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
      dot: "bg-emerald-400",
    };
  }

  if (normalized === "expired" || normalized === "cancelled") {
    return {
      label: normalized === "expired" ? "Expired" : "Cancelled",
      classes: "bg-rose-500/15 text-rose-300 border-rose-400/30",
      dot: "bg-rose-400",
    };
  }

  return {
    label: status || "Pending",
    classes: "bg-amber-500/15 text-amber-300 border-amber-400/30",
    dot: "bg-amber-400",
  };
}

export default function MySubscriptionPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { data: subscription, loading, error } = useAsync(getMySubscription, []);

  const plan = subscription?.subscription_plans;

  const limit =
    subscription?.custom_customer_limit ?? plan?.max_customers ?? null;

  const used = Number(subscription?.active_customer_count || 0);

  const percent = limit
    ? Math.min(100, Math.round((used / Number(limit)) * 100))
    : 0;

  const validUntil =
    subscription?.ends_at || subscription?.access_expires_at || null;

  const daysLeft = useMemo(() => getDaysRemaining(validUntil), [validUntil]);

  const statusMeta = getStatusBadge(subscription?.status);

  const capacityBarColor =
    percent >= 90
      ? "bg-rose-500"
      : percent >= 75
      ? "bg-amber-500"
      : "bg-indigo-600";

  return (
    <main className="min-h-screen bg-[#faf8f5] text-slate-900">
      <div className="mx-auto w-full max-w-4xl space-y-3.5 px-3 pb-16 pt-3.5 sm:space-y-4 sm:px-6 sm:pt-5">
        {/* Compact Page Header */}
        <header className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Crown size={18} />
            </span>

            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">{amritStaticT("My Subscription")}</h1>
              <p className="text-[11px] text-slate-500">
                Active membership pass, customer quota, and renewal dates
              </p>
            </div>
          </div>

          <Link
            to="/subscriptions"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-indigo-600 shadow-2xs transition hover:bg-indigo-50/50"
          >
            <Layers size={14} />
            <span>Compare Plans</span>
          </Link>
        </header>

        {/* Loading State */}
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white py-14 text-center shadow-2xs">
            <RefreshCw size={20} className="animate-spin text-indigo-600" />
            <p className="text-xs font-semibold text-slate-600">{amritStaticT("Loading current subscription...")}</p>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-xs font-medium text-rose-800"
          >
            <AlertCircle size={16} className="shrink-0 text-rose-600" />
            <p>{error}</p>
          </div>
        ) : !subscription ? (
          /* Empty / No Active Subscription Card */
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-2xs sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Crown size={22} />
            </div>

            <h2 className="mt-3 text-base font-bold text-slate-900 sm:text-lg">{amritStaticT("No active subscription found")}</h2>

            <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
              Choose a plan to unlock customer management, automated billing,
              and monthly business reports.
            </p>

            <Link
              to="/subscriptions"
              className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700"
            >
              <span>Explore Plans</span>
              <ArrowUpRight size={15} />
            </Link>
          </section>
        ) : (
          <>
            {/* 1. Dark Slate (#161822) Hero Membership Pass Card */}
            <section className="relative overflow-hidden rounded-2xl bg-[#161822] p-4 text-white shadow-sm sm:p-6">
              <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-indigo-500/15 blur-2xl" />

              <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                      <Sparkles size={11} />{amritStaticT("Current Plan")}</span>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${statusMeta.classes}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`}
                      />
                      {statusMeta.label}
                    </span>
                  </div>

                  <h2 className="mt-2.5 truncate text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                    {plan?.name || "Business Plan"}
                  </h2>

                  <p className="mt-0.5 text-xs capitalize text-slate-400">
                    {subscription.billing_cycle || "Standard"} billing cycle
                  </p>
                </div>

                {/* Right Days Remaining Pill */}
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 sm:block sm:text-right">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Validity Left
                  </p>
                  <p className="mt-0.5 text-lg font-extrabold tabular-nums text-amber-400 sm:text-2xl">
                    {daysLeft === null
                      ? "Lifetime"
                      : daysLeft > 0
                      ? `${daysLeft} Days`
                      : amritStaticT("Expired")}
                  </p>
                </div>
              </div>
            </section>

            {/* 2. Compact Bento Grid: Customer Quota + Billing Timeline */}
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:gap-3.5">
              {/* Customer Capacity Gauge (7 cols) */}
              <article className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:col-span-7">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                        <Users size={16} />
                      </span>
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Customer Capacity")}</h3>
                        <p className="text-[11px] text-slate-400">
                          Active customers vs plan quota
                        </p>
                      </div>
                    </div>

                    {limit && (
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-indigo-600">
                        {percent}% Used
                      </span>
                    )}
                  </div>

                  <div className="mt-3.5 flex items-baseline justify-between gap-2">
                    <p className="text-xl font-extrabold tabular-nums text-slate-900 sm:text-2xl">
                      {used.toLocaleString("en-IN")}
                      <span className="ml-1.5 text-xs font-semibold text-slate-400">
                        / {limit ? Number(limit).toLocaleString("en-IN") : amritStaticT("Unlimited")}
                      </span>
                    </p>

                    {limit && (
                      <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                        {Math.max(0, Number(limit) - used).toLocaleString("en-IN")}{" "}
                        slots left
                      </span>
                    )}
                  </div>
                </div>

                {limit ? (
                  <div className="mt-3">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#faf8f5] ring-1 ring-inset ring-slate-200/70">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${capacityBarColor}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-[11px] font-medium text-emerald-600">
                    Custom unlimited customer capacity enabled
                  </p>
                )}
              </article>

              {/* Billing Dates Timeline (5 cols) */}
              <article className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:col-span-5">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <CalendarDays size={16} />
                  </span>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Billing Period")}</h3>
                    <p className="text-[11px] text-slate-400">
                      Activation & expiry schedule
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 space-y-2 rounded-xl border border-slate-100 bg-[#faf8f5]/80 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Started On</span>
                    <span className="font-bold text-slate-800">
                      {dateText(subscription.starts_at)}
                    </span>
                  </div>

                  <div className="h-px bg-slate-200/70" />

                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Clock size={12} className="text-indigo-600" />
                      Valid Until
                    </span>
                    <span className="font-bold text-indigo-700">
                      {dateText(validUntil)}
                    </span>
                  </div>
                </div>
              </article>
            </section>

            {/* 3. Special Access Notices */}
            {(subscription.full_access_override ||
              subscription.is_complimentary) && (
              <section className="space-y-2">
                {subscription.full_access_override && (
                  <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
                    <ShieldCheck
                      size={15}
                      className="shrink-0 text-emerald-600"
                    />
                    <p>Full access override is enabled for this business.</p>
                  </div>
                )}

                {subscription.is_complimentary && (
                  <div className="flex items-center gap-2.5 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3.5 py-2.5 text-xs font-medium text-indigo-900">
                    <Sparkles size={15} className="shrink-0 text-indigo-600" />
                    <p>
                      This subscription has been granted as a complimentary
                      plan.
                    </p>
                  </div>
                )}
              </section>
            )}

            {/* 4. Compact Action Footer Card */}
            <section className="flex flex-col items-stretch justify-between gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:flex-row sm:items-center sm:p-4">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800">
                  Manage Subscription
                </p>
                <p className="text-[11px] text-slate-500">
                  Extend validity, increase customer quota, or view invoices
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  to="/subscription/history"
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:flex-initial"
                >
                  <Receipt size={14} />
                  <span>{amritStaticT("History")}</span>
                </Link>

                <Link
                  to="/subscription/upgrade"
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 sm:flex-initial"
                >
                  <span>Upgrade / Renew</span>
                  <ArrowUpRight size={14} />
                </Link>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
