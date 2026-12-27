import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useState } from "react";
import {
  Gem,
  Users,
  Sparkles,
  Calendar,
  Clock,
  ShieldCheck,
  Gift,
  FileText,
  History,
  Infinity as InfinityIcon,
} from "lucide-react";

function formatDate(value) {
  if (!value) return "Not set";

  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatShortDate(value) {
  if (!value) return "Not set";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getStatusBadgeStyle(status) {
  const normalized = status?.toLowerCase();
  if (normalized === "active") {
    return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80";
  }
  if (normalized === "trial" || normalized === "trialing") {
    return "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80";
  }
  if (normalized === "expired" || normalized === "cancelled") {
    return "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80";
  }
  return "bg-slate-100 text-slate-700 ring-1 ring-slate-200/80";
}

function MetaTile({ icon: Icon, label, value, highlight = false, fullWidth = false }) {
  return (
    <div
      className={`flex items-start gap-2.5 rounded-xl border border-slate-200/75 bg-[#faf8f5] px-3 py-2.5 transition-colors hover:border-indigo-200/80 ${
        fullWidth ? "col-span-2" : ""
      }`}
    >
      {Icon && (
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-2xs ring-1 ring-slate-200/70">
          <Icon size={13} strokeWidth={2.1} />
        </div>
      )}

      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-slate-500">{label}</p>
        <p
          className={`mt-0.5 break-words text-xs font-semibold sm:text-[13px] ${
            highlight ? "text-indigo-600" : "text-slate-900"
          }`}
        >
          {value ?? "—"}
        </p>
      </div>
    </div>
  );
}

export default function BusinessSubscriptionHistory({ subscription }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [barMounted, setBarMounted] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setBarMounted(true));
    return () => cancelAnimationFrame(frame);
  }, [subscription?.id]);

  if (!subscription) {
    return (
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 text-center shadow-xs sm:p-6">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#faf8f5] text-indigo-600 ring-1 ring-slate-200/80">
          <Gem size={20} />
        </div>
        <h2 className="mt-3 text-sm font-bold text-slate-900 sm:text-base">{amritStaticT("No Subscription Found")}</h2>
        <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
          No active or historical subscription record is attached to this business yet.
        </p>
      </section>
    );
  }

  const plan = subscription.subscription_plans;
  const limit = subscription.custom_customer_limit ?? plan?.max_customers;
  const activeCount = Number(subscription.active_customer_count ?? 0);

  const overrideActive =
    subscription.full_access_override &&
    (!subscription.access_expires_at ||
      new Date(subscription.access_expires_at) > new Date());

  const hasNumericLimit = !overrideActive && typeof limit === "number" && limit > 0;
  const usagePercent = hasNumericLimit
    ? Math.min(100, Math.round((activeCount / limit) * 100))
    : 0;

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs sm:space-y-5 sm:p-5">
      {/* SECTION HEADER */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">{amritStaticT("Subscription Details")}</h2>
          <p className="text-[11px] text-slate-500 sm:text-xs">
            Current plan, capacity & access rules
          </p>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${getStatusBadgeStyle(
            subscription.status
          )}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          {subscription.status || "Unknown"}
        </span>
      </div>

      {/* HERO CARDS: DARK SLATE PLAN + WARM IVORY CAPACITY */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
        {/* DARK SLATE (#161822) CURRENT PLAN CARD */}
        <div className="group relative overflow-hidden rounded-2xl bg-[#161822] p-4 text-white shadow-sm">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-indigo-500/20 blur-xl transition-transform duration-500 group-hover:scale-125"
          />

          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-400">{amritStaticT("Current Plan")}</p>
              <p className="mt-1 truncate text-lg font-bold tracking-tight text-white sm:text-xl">
                {plan?.name || "Unknown Plan"}
              </p>
            </div>

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/30">
              <Gem size={17} />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {plan?.code && (
              <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11px] font-medium text-indigo-200">
                {plan.code}
              </span>
            )}
            {subscription.billing_cycle && (
              <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-300">
                {subscription.billing_cycle}
              </span>
            )}
            {subscription.is_complimentary && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                <Gift size={11} />{amritStaticT("Complimentary")}</span>
            )}
          </div>
        </div>

        {/* CUSTOMER CAPACITY & ANIMATED USAGE GAUGE */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-[#faf8f5] p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-500">
                Customer Limit
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                {overrideActive ? (
                  <span className="inline-flex items-center gap-1 text-lg font-bold text-indigo-600 sm:text-xl">
                    <InfinityIcon size={19} />
                    Full Access
                  </span>
                ) : (
                  <p className="font-mono text-lg font-bold text-slate-900 sm:text-xl">
                    {limit == null
                      ? "Not configured"
                      : Number(limit).toLocaleString("en-IN")}
                  </p>
                )}
              </div>
            </div>

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-2xs ring-1 ring-slate-200/80">
              {overrideActive ? <Sparkles size={17} /> : <Users size={17} />}
            </div>
          </div>

          <div className="mt-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-500">
                Active customers:{" "}
                <strong className="font-mono text-slate-900">
                  {activeCount.toLocaleString("en-IN")}
                </strong>
              </span>
              {hasNumericLimit && (
                <span className="font-mono font-semibold text-indigo-600">
                  {usagePercent}%
                </span>
              )}
            </div>

            {hasNumericLimit ? (
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                <div
                  style={{ width: barMounted ? `${usagePercent}%` : "0%" }}
                  className={`h-full rounded-full transition-all duration-700 ease-out ${
                    usagePercent >= 90 ? "bg-amber-500" : "bg-indigo-600"
                  }`}
                />
              </div>
            ) : (
              <p className="mt-1 text-[11px] text-slate-400">
                {overrideActive
                  ? "Unrestricted customer capacity active"
                  : "No ceiling enforced"}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* COMPACT 2-COLUMN MOBILE METADATA GRID */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5">
        <MetaTile
          icon={Clock}
          label="Billing Cycle"
          value={
            subscription.billing_cycle
              ? subscription.billing_cycle.charAt(0).toUpperCase() +
                subscription.billing_cycle.slice(1)
              : null
          }
        />
        <MetaTile
          icon={Gift}
          label="Complimentary"
          value={subscription.is_complimentary ? "Yes" : "No"}
        />
        <MetaTile
          icon={ShieldCheck}
          label="Full Access Override"
          value={overrideActive ? "Active" : "Inactive"}
          highlight={overrideActive}
        />
        <MetaTile
          icon={Sparkles}
          label="Override Expiry"
          value={formatDate(subscription.access_expires_at)}
        />
        <MetaTile
          icon={Calendar}
          label="Subscription Started"
          value={formatShortDate(subscription.starts_at)}
        />
        <MetaTile
          icon={Calendar}
          label="Subscription Ends"
          value={formatShortDate(subscription.ends_at)}
        />
        <MetaTile
          icon={Calendar}
          label="Trial Ends"
          value={formatShortDate(subscription.trial_ends_at)}
        />
        {subscription.grant_reason && (
          <MetaTile
            icon={FileText}
            label="Grant Reason"
            value={subscription.grant_reason}
            fullWidth
          />
        )}
      </div>

      {/* HISTORICAL AUDIT LOG PLACEHOLDER */}
      <div className="flex items-start gap-3 rounded-xl border border-dashed border-slate-300/90 bg-[#faf8f5]/70 p-3.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 ring-1 ring-slate-200/80">
          <History size={15} />
        </div>
        <div className="min-w-0">
          <h3 className="text-xs font-bold text-slate-800 sm:text-sm">{amritStaticT("Historical Subscription Changes")}</h3>
          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 sm:text-xs">
            Plan upgrades, extensions, and admin overrides will appear here once
            the subscription audit-log feed is connected.
          </p>
        </div>
      </div>
    </section>
  );
}
