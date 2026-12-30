import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../../lib/supabase";
import { catalogPrice, catalogCapacity, catalogCanChoose, catalogOffers, resolveSubscriptionCatalog } from "../services/subscriptionCatalog.js";

import {
  getActivePlans,
  getMyPayments,
  getMySubscription,
  updatePendingPayment,
  deletePendingPayment,
} from "../services/subscriptionService";

const FALLBACK_PLANS = [
  {
    code: "free_start",
    name: "Free Start",
    description: "Everything you need to get started.",
    max_customers: 25,
    price_monthly: 0,
    price_yearly: 0,
  },
  {
    code: "growth_starter",
    name: "Growth Starter",
    description: "For growing businesses getting organised.",
    max_customers: 50,
    price_monthly: 59,
    price_yearly: 590,
  },
  {
    code: "growth",
    name: "Growth",
    description: "More room for your expanding business.",
    max_customers: 100,
    price_monthly: 109,
    price_yearly: 1090,
  },
  {
    code: "growth_pro",
    name: "Growth Pro",
    description: "For established businesses with higher volume.",
    max_customers: 250,
    price_monthly: 349,
    price_yearly: 3490,
  },
  {
    code: "growth_business",
    name: "Growth Business",
    description: "For large and growing operations.",
    max_customers: 500,
    price_monthly: 699,
    price_yearly: 6990,
  },
  {
    code: "scale",
    name: "Scale",
    description: "A tailored plan for high-volume operations.",
    max_customers: null,
    is_custom: true,
    price_monthly: null,
    price_yearly: null,
  },
];

const PLAN_TIERS = [
  { id: "all", label: "All Plans" },
  { id: "starter", label: "Up to 100 Customers" },
  { id: "pro", label: "250+ & Enterprise" },
];

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Number(value ?? 0));

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);

  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const statusStyle = (status) => {
  const s = String(status || "").toLowerCase();

  if (["successful", "active", "approved", "paid"].includes(s)) {
    return "border-emerald-200/80 bg-emerald-50 text-emerald-700";
  }

  if (["pending", "trial", "trialing"].includes(s)) {
    return "border-amber-200/80 bg-amber-50 text-amber-700";
  }

  if (["rejected", "failed", "expired", "cancelled"].includes(s)) {
    return "border-rose-200/80 bg-rose-50 text-rose-700";
  }

  return "border-slate-200 bg-slate-100 text-slate-600";
};

function Status({ value }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold capitalize sm:text-[11px] ${statusStyle(value)}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {String(value || "Unknown").replaceAll("_", " ")}
    </span>
  );
}

function Icon({ name, size = 16 }) {
  const paths = {
    overview: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    plans: (
      <>
        <path d="M3 7h18M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
        <path d="M7 11h10M7 15h6" />
      </>
    ),
    payments: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20M7 15h3" />
      </>
    ),
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    refresh: (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="10" cy="7" r="4" />
        <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    droplet: <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />,
    edit: (
      <>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </>
    ),
    trash: (
      <>
        <path d="M3 6h18" />
        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      </>
    ),
    upload: (
      <>
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </>
    ),
    close: <path d="M18 6 6 18M6 6l12 12" />,
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function SectionHeader({ eyebrow, title, description, action }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
          {eyebrow}
        </p>
        <h2 className="mt-0.5 text-base font-bold tracking-tight text-slate-900 sm:text-lg">
          {title}
        </h2>
        {description && (
          <p className="text-[11px] text-slate-500">{description}</p>
        )}
      </div>

      {action}
    </div>
  );
}

function PlanCard({ plan, cycle, onChoose, busy, currentPlan, reference }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const custom = Boolean(plan.is_custom);
  const price = catalogPrice(plan, cycle);
  const capacity = catalogCapacity(plan);
  const canChoose = catalogCanChoose(plan, cycle, reference);
  const popular = plan.code === "growth";
  const annualSavings =
    !custom && catalogPrice(plan, "monthly") > 0 && catalogPrice(plan, "yearly") > 0
      ? catalogPrice(plan, "monthly") * 12 - catalogPrice(plan, "yearly")
      : 0;

  return (
    <article
      className={`relative flex flex-col overflow-hidden rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-5 ${
        popular
          ? "border-indigo-500 bg-white ring-2 ring-indigo-500/15"
          : "border-slate-200/80 bg-white shadow-2xs"
      }`}
    >
      {popular && (
        <div className="absolute right-0 top-0 rounded-bl-xl bg-indigo-600 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-white">{amritStaticT("Most Popular")}</div>
      )}

      {/* Header */}
      <div className="mb-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
              popular
                ? "bg-indigo-600 text-white"
                : "bg-[#faf8f5] text-indigo-600 ring-1 ring-slate-200/80"
            }`}
          >
            {plan.name.charAt(0)}
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-slate-900">
              {plan.name}
            </h3>
            <p className="text-[11px] text-slate-400">
              {capacity !== null
                ? `${money(capacity)} customers`
                : amritStaticT(custom ? "Custom capacity" : "Customer capacity unavailable")}
            </p>
          </div>
        </div>

        <p className="mt-2 min-h-[32px] text-[11px] leading-4 text-slate-500">
          {plan.description}
        </p>
      </div>

      {/* Pricing Box */}
      <div className="mb-3 rounded-xl border border-slate-100 bg-[#faf8f5]/85 px-3 py-2.5">
        {reference && <p className="text-[10px] font-bold uppercase text-amber-700">{amritStaticT("Reference price")}</p>}
        {custom ? (
          <p className="text-xl font-extrabold text-slate-900">{amritStaticT("Custom")}</p>
        ) : (
          price === null ? <p className="text-xl font-bold text-slate-900">{amritStaticT("Unavailable")}</p> :
          <div className="flex items-baseline gap-1">
            <span className="text-xs font-bold text-slate-500">₹</span>
            <span className="text-2xl font-extrabold tabular-nums tracking-tight text-slate-900">
              {new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(price)}
            </span>
            <span className="text-[11px] text-slate-400">
              /{cycle === "yearly" ? amritStaticT("year") : amritStaticT("month")}
            </span>
          </div>
        )}

        {cycle === "yearly" && !custom && annualSavings > 0 ? (
          <p className="mt-0.5 text-[10px] font-semibold text-emerald-600">
            Save ₹{money(annualSavings)} yearly
          </p>
        ) : (
          <p className="mt-0.5 text-[10px] text-slate-400">
            {custom ? "Tailored volume pricing" : amritStaticT("Feature access and eligibility depend on the selected subscription.")}
          </p>
        )}
      </div>

      {/* Features */}
      <div className="mb-4 flex-1 space-y-2">
        <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 text-[11px]">
          <span className="text-slate-500">Customer limit</span>
          <span className="font-bold tabular-nums text-slate-900">
            {capacity !== null ? money(capacity) : amritStaticT(custom ? "Custom" : "Unavailable")}
          </span>
        </div>

        {[
          "Customer management",
          "Delivery management",
          "Business dashboard",
          "Records & reports",
        ].map((feature) => (
          <div
            key={feature}
            className="flex items-center gap-2 text-[11px] text-slate-600"
          >
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
              <Icon name="check" size={10} />
            </span>
            <span>{feature}</span>
          </div>
        ))}
      </div>

      {/* CTA Button */}
      <button
        type="button"
        disabled={busy || currentPlan || !canChoose}
        onClick={() => onChoose(plan)}
        className={`flex h-9 w-full items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
          currentPlan
            ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
            : popular
            ? "bg-indigo-600 text-white shadow-2xs hover:bg-indigo-700"
            : "border border-slate-200/90 bg-[#faf8f5] text-slate-800 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
        }`}
      >
        <span>
          {busy
            ? "Please wait..."
            : currentPlan
            ? "Current plan"
            : custom
            ? amritStaticT("Contact sales")
            : !canChoose
            ? amritStaticT("Check plan availability")
            : "Choose plan"}
        </span>

        {!busy && !currentPlan && canChoose && <Icon name="arrow" size={13} />}
      </button>
    </article>
  );
}

function MyPlanSection({ subscription, onUpgrade }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  if (!subscription) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-2xs">
        <h3 className="text-sm font-bold text-slate-900 sm:text-base">{amritStaticT("No active subscription")}</h3>
        <p className="mt-1 text-xs text-slate-500">
          Choose a plan to get started with Amrit Jal.
        </p>
        <button
          type="button"
          onClick={onUpgrade}
          className="mt-3.5 inline-flex h-8 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-2xs hover:bg-indigo-700"
        >
          <span>{amritStaticT("Explore plans")}</span>
          <Icon name="arrow" size={13} />
        </button>
      </div>
    );
  }

  const plan = subscription.subscription_plans || {};
  const limit =
    subscription.custom_customer_limit ?? plan.max_customers ?? 0;
  const used = Number(subscription.active_customer_count || 0);
  const percentage =
    limit > 0 ? Math.min((used / limit) * 100, 100) : 0;

  return (
    <div className="space-y-3">
      {/* Compact Soft-Greyish Current Membership Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-slate-100/85 p-3.5 shadow-2xs sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                Your Current Membership
              </span>
              <Status value={subscription.status} />
            </div>

            <div className="mt-1 flex flex-wrap items-baseline gap-2">
              <h3 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                {plan.name || "Subscription"}
              </h3>
              <span className="truncate text-xs text-slate-500">
                · {plan.description || "Active business subscription"}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onUpgrade}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
          >
            <span>Change subscription</span>
            <Icon name="arrow" size={13} />
          </button>
        </div>

        {/* Compact Billing Dates Strip */}
        <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 sm:gap-4 sm:px-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Billing Cycle")}</p>
            <p className="mt-0.5 text-xs font-bold capitalize text-slate-900 sm:text-sm">
              {subscription.billing_cycle || "—"}
            </p>
          </div>

          <div className="border-l border-slate-100 pl-2.5 sm:pl-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Started On
            </p>
            <p className="mt-0.5 text-xs font-bold text-slate-900 sm:text-sm">
              {formatDate(subscription.starts_at)}
            </p>
          </div>

          <div className="border-l border-slate-100 pl-2.5 sm:pl-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Valid Until
            </p>
            <p className="mt-0.5 text-xs font-bold text-indigo-600 sm:text-sm">
              {formatDate(
                subscription.access_expires_at || subscription.ends_at
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Customer Capacity & Subscription Info Bento */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Customer Capacity")}</p>
              <p className="text-[11px] text-slate-400">
                Active customers in your business
              </p>
            </div>

            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Icon name="users" size={16} />
            </div>
          </div>

          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span className="text-xl font-extrabold tabular-nums text-slate-900 sm:text-2xl">
              {money(used)}
            </span>
            <span className="text-xs font-semibold text-slate-400">
              / {limit ? money(limit) : amritStaticT("Custom")}
            </span>
          </div>

          {limit > 0 && (
            <>
              <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[#faf8f5] ring-1 ring-inset ring-slate-200/70">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all"
                  style={{ width: `${percentage}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                {Math.round(percentage)}% of your customer limit used
              </p>
            </>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Subscription Information
          </p>

          <div className="mt-2.5 space-y-2 rounded-xl border border-slate-100 bg-[#faf8f5]/80 p-3 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Plan type</span>
              <span className="font-bold text-slate-800">
                {subscription.is_complimentary ? amritStaticT("Complimentary") : amritStaticT("Paid")}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">{amritStaticT("Status")}</span>
              <Status value={subscription.status} />
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Access override</span>
              <span className="font-bold text-slate-800">
                {subscription.full_access_override ? amritStaticT("Enabled") : amritStaticT("No")}
              </span>
            </div>
          </div>

          {subscription.grant_reason && (
            <p className="mt-2 rounded-xl bg-indigo-50/70 px-3 py-2 text-[11px] text-indigo-800">
              {subscription.grant_reason}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function PaymentHistory({
  payments,
  loading,
  error,
  onRetry,
  onUploadProof,
  onEditPending,
  onDeletePending,
  deletingId,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center text-xs font-medium text-slate-500 shadow-2xs">{amritStaticT("Loading transactions...")}</div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-6 text-center">
        <p className="text-xs font-semibold text-rose-700">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
        >{amritStaticT("Retry")}</button>
      </div>
    );
  }

  if (!payments.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center shadow-2xs">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#faf8f5] text-slate-400">
          <Icon name="payments" size={20} />
        </div>

        <h3 className="mt-3 text-sm font-bold text-slate-900">{amritStaticT("No transactions yet")}</h3>

        <p className="mt-1 text-xs text-slate-500">
          Your payment records will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{amritStaticT("All Transactions")}</h3>
          <p className="text-[11px] text-slate-500">
            {payments.length} payment record(s)
          </p>
        </div>

        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-600">
          INR · India
        </span>
      </div>

      {/* Mobile Compact Cards */}
      <div className="divide-y divide-slate-100 md:hidden">
        {payments.map((payment) => {
          const isPending =
            String(payment.payment_status || "").toLowerCase() === "pending";

          return (
            <article key={payment.id} className="space-y-2 px-3.5 py-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    {payment.subscription_plans?.name ||
                      payment.plan_name ||
                      "Subscription"}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {formatDate(payment.created_at)} ·{" "}
                    {String(payment.payment_method || "—").replaceAll(
                      "_",
                      " "
                    )}
                  </p>
                </div>

                <span className="text-xs font-extrabold tabular-nums text-slate-900">
                  ₹{money(payment.amount)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-[10px] text-slate-500">{amritStaticT("Ref:") + " "}{payment.reference_no || "No reference"}
                </span>
                <Status value={payment.payment_status} />
              </div>

              {isPending && (
                <div className="flex items-center justify-end gap-1.5 border-t border-slate-100 pt-2">
                  <button
                    type="button"
                    onClick={() => onUploadProof(payment)}
                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-[#faf8f5] px-2.5 text-[11px] font-semibold text-slate-700"
                  >
                    <Icon name="upload" size={12} />
                    <span>{amritStaticT("Proof")}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onEditPending(payment)}
                    className="inline-flex h-7 items-center gap-1 rounded-lg bg-indigo-50 px-2.5 text-[11px] font-semibold text-indigo-600"
                  >
                    <Icon name="edit" size={12} />
                    <span>{amritStaticT("Edit")}</span>
                  </button>

                  <button
                    type="button"
                    disabled={deletingId === payment.id}
                    onClick={() => onDeletePending(payment)}
                    className="inline-flex h-7 items-center gap-1 rounded-lg bg-rose-50 px-2.5 text-[11px] font-semibold text-rose-600 disabled:opacity-50"
                  >
                    <Icon name="trash" size={12} />
                    <span>
                      {deletingId === payment.id ? amritStaticT("Deleting...") : amritStaticT("Delete")}
                    </span>
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead className="border-b border-slate-100 bg-[#faf8f5]/80 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">{amritStaticT("Transaction")}</th>
              <th className="px-4 py-3">{amritStaticT("Date")}</th>
              <th className="px-4 py-3">{amritStaticT("Method / UTR")}</th>
              <th className="px-4 py-3 text-right">{amritStaticT("Amount")}</th>
              <th className="px-4 py-3">{amritStaticT("Status")}</th>
              <th className="px-4 py-3">{amritStaticT("Remarks / Actions")}</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {payments.map((payment) => {
              const isPending =
                String(payment.payment_status || "").toLowerCase() ===
                "pending";

              return (
                <tr
                  key={payment.id}
                  className="transition hover:bg-[#faf8f5]/60"
                >
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">
                      {payment.subscription_plans?.name ||
                        payment.plan_name ||
                        "Subscription"}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      #{String(payment.id).slice(0, 8)}
                    </p>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {formatDate(payment.created_at)}
                  </td>

                  <td className="px-4 py-3">
                    <p className="font-medium capitalize text-slate-800">
                      {String(payment.payment_method || "—").replaceAll(
                        "_",
                        " "
                      )}
                    </p>
                    <p className="font-mono text-[11px] text-slate-400">
                      {payment.reference_no || "No reference"}
                    </p>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-right font-extrabold tabular-nums text-slate-900">
                    ₹{money(payment.amount)}
                  </td>

                  <td className="px-4 py-3">
                    <Status value={payment.payment_status} />
                  </td>

                  <td className="px-4 py-3">
                    {isPending ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUploadProof(payment)}
                          className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          <Icon name="upload" size={12} />
                          <span>{amritStaticT("Proof")}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onEditPending(payment)}
                          className="inline-flex h-7 items-center gap-1 rounded-lg bg-indigo-50 px-2.5 text-[11px] font-semibold text-indigo-600 transition hover:bg-indigo-100"
                        >
                          <Icon name="edit" size={12} />
                          <span>{amritStaticT("Edit")}</span>
                        </button>

                        <button
                          type="button"
                          disabled={deletingId === payment.id}
                          onClick={() => onDeletePending(payment)}
                          className="inline-flex h-7 items-center gap-1 rounded-lg bg-rose-50 px-2.5 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-100 disabled:opacity-50"
                        >
                          <Icon name="trash" size={12} />
                          <span>
                            {deletingId === payment.id ? "..." : amritStaticT("Delete")}
                          </span>
                        </button>
                      </div>
                    ) : (
                      <span className="block max-w-[180px] truncate text-[11px] text-slate-500">
                        {payment.rejection_reason || payment.notes || "—"}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function PublicSubscriptionPage({
  checkoutPath = "/subscription/checkout",
  loginPath = "/login",
  contactPath = "/contact",
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const navigate = useNavigate();
  const initialTabSetRef = useRef(false);

  const [tab, setTab] = useState("plans");
  const [cycle, setCycle] = useState("monthly");
  const [planTier, setPlanTier] = useState("all");
  const [plans, setPlans] = useState([]);
  const [catalogStatus, setCatalogStatus] = useState("loading");
  const [subscription, setSubscription] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loggedIn, setLoggedIn] = useState(false);

  const [loadingPlans, setLoadingPlans] = useState(true);
  const [loadingAccount, setLoadingAccount] = useState(false);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [busyPlan, setBusyPlan] = useState("");
  const [error, setError] = useState("");
  const [accountError, setAccountError] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [toastSuccess, setToastSuccess] = useState("");

  // Edit / Delete Pending Payment States
  const [editingPayment, setEditingPayment] = useState(null);
  const [editRef, setEditRef] = useState("");
  const [editMethod, setEditMethod] = useState("upi");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const loadPlans = useCallback(async () => {
    setLoadingPlans(true);
    setCatalogStatus("loading");
    setError("");
    try {
      const catalog = resolveSubscriptionCatalog(await getActivePlans(), FALLBACK_PLANS);
      setPlans(catalog.plans);
      setCatalogStatus(catalog.status);
      if (catalog.status !== "live") setError("Live pricing is unavailable. Reference prices are not confirmed offers.");
    } catch (e) {
      console.error(e);
      setPlans(FALLBACK_PLANS);
      setCatalogStatus("reference");
      setError("Live pricing is unavailable. Reference prices are not confirmed offers.");
    } finally {
      setLoadingPlans(false);
    }
  }, []);

  const loadAccount = useCallback(async () => {
    setLoadingAccount(true);
    setAccountError("");

    try {
      const result = await getMySubscription();
      const data = result?.data ?? result ?? null;
      setSubscription(Array.isArray(data) ? data[0] || null : data);
    } catch (e) {
      console.error(e);
      setAccountError(e?.message || "Unable to load your subscription.");
      setSubscription(null);
    } finally {
      setLoadingAccount(false);
    }
  }, []);

  const loadPayments = useCallback(async () => {
    setLoadingPayments(true);
    setPaymentError("");

    try {
      const result = await getMyPayments();
      const data = result?.data ?? result ?? [];
      setPayments(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      setPaymentError(e?.message || "Unable to load payment history.");
      setPayments([]);
    } finally {
      setLoadingPayments(false);
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    const { data, error: sessionError } = await supabase.auth.getSession();

    if (sessionError) {
      console.error(sessionError);
      return;
    }

    const logged = Boolean(data?.session);
    setLoggedIn(logged);

    if (logged) {
      if (!initialTabSetRef.current) {
        setTab("overview");
        initialTabSetRef.current = true;
      }
      await Promise.allSettled([loadAccount(), loadPayments()]);
    } else {
      setSubscription(null);
      setPayments([]);
      setTab("plans");
    }
  }, [loadAccount, loadPayments]);

  useEffect(() => {
    loadPlans();
    loadDashboard();
  }, [loadPlans, loadDashboard]);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return;

      const logged = Boolean(session);
      setLoggedIn(logged);

      if (logged) {
        loadAccount();
        loadPayments();
      } else {
        initialTabSetRef.current = false;
        setSubscription(null);
        setPayments([]);
        setTab("plans");
      }
    });

    return () => data.subscription.unsubscribe();
  }, [loadAccount, loadPayments]);

  const openEditModal = (payment) => {
    setToastSuccess("");
    setPaymentError("");
    setEditingPayment(payment);
    setEditRef(payment.reference_no || "");
    setEditMethod(payment.payment_method || "upi");
  };

  const handleUploadProof = (payment) => {
    navigate(
      `/subscription/payment-submission?paymentId=${encodeURIComponent(
        payment.id
      )}`
    );
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    if (!editingPayment || savingEdit || !editRef.trim()) return;

    setSavingEdit(true);
    setPaymentError("");

    try {
      await updatePendingPayment(editingPayment.id, {
        paymentMethod: editMethod,
        referenceNo: editRef.trim(),
      });

      setPayments((prev) =>
        prev.map((item) =>
          item.id === editingPayment.id
            ? {
                ...item,
                reference_no: editRef.trim(),
                payment_method: editMethod,
                updated_at: new Date().toISOString(),
              }
            : item
        )
      );

      setToastSuccess("Pending payment updated.");
      setEditingPayment(null);
    } catch (e) {
      setPaymentError(e?.message || "Unable to update pending payment.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeletePending = async (payment) => {
    if (deletingId) return;

    const confirmed = window.confirm(
      "Delete this pending payment request?"
    );
    if (!confirmed) return;

    setDeletingId(payment.id);
    setToastSuccess("");
    setPaymentError("");

    try {
      await deletePendingPayment(payment.id);

      setPayments((prev) =>
        prev.filter((item) => item.id !== payment.id)
      );
      setToastSuccess("Pending payment deleted.");
    } catch (e) {
      setPaymentError(e?.message || "Unable to delete pending payment.");
    } finally {
      setDeletingId("");
    }
  };

  const pendingPayments = useMemo(
    () =>
      payments.filter(
        (p) => String(p.payment_status || "").toLowerCase() === "pending"
      ),
    [payments]
  );

  const visiblePlans = useMemo(() => {
    const sorted = [...plans].sort((a, b) => {
      if (a.is_custom) return 1;
      if (b.is_custom) return -1;
      return Number(a.price_monthly || 0) - Number(b.price_monthly || 0);
    });

    if (planTier === "starter") {
      return sorted.filter(
        (p) => !p.is_custom && Number(p.max_customers || 0) <= 100
      );
    }

    if (planTier === "pro") {
      return sorted.filter(
        (p) => p.is_custom || Number(p.max_customers || 0) >= 250
      );
    }

    return sorted;
  }, [plans, planTier]);

  // SEO + Structured Data
  useEffect(() => {
    const pageTitle =
      "Amrit Jal Subscription Plans | Water Jar Business Management Software";
    const pageDescription =
      "Explore Amrit Jal subscription plans for water jar businesses. Manage customers, deliveries, business records and reports with flexible monthly and yearly pricing.";
    const pageUrl = `${window.location.origin}/subscription`;

    document.title = pageTitle;

    const setMeta = (key, value, attribute = "name") => {
      let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
      }
      element.setAttribute("content", value);
    };

    setMeta("description", pageDescription);
    setMeta(
      "keywords",
      "Amrit Jal, Amrit Jal pricing, water jar business software, water delivery management software, customer management software, business management software India"
    );
    setMeta("author", "Amrit Jal");
    setMeta("robots", "index, follow");
    setMeta("googlebot", "index, follow");
    setMeta("theme-color", "#faf8f5");

    setMeta("og:type", "website", "property");
    setMeta("og:site_name", "Amrit Jal", "property");
    setMeta("og:title", pageTitle, "property");
    setMeta("og:description", pageDescription, "property");
    setMeta("og:url", pageUrl, "property");

    setMeta("twitter:card", "summary");
    setMeta("twitter:title", pageTitle);
    setMeta("twitter:description", pageDescription);

    const isLocalhost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!isLocalhost) {
      if (!canonical) {
        canonical = document.createElement("link");
        canonical.rel = "canonical";
        document.head.appendChild(canonical);
      }
      canonical.href = pageUrl;
    }

    const structuredData = {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "Amrit Jal",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description: pageDescription,
      ...(catalogStatus === "live" ? { offers: catalogOffers(plans, pageUrl) } : {}),
    };

    let schemaScript = document.getElementById("amrit-jal-subscription-schema");
    if (!schemaScript) {
      schemaScript = document.createElement("script");
      schemaScript.id = "amrit-jal-subscription-schema";
      schemaScript.type = "application/ld+json";
      document.head.appendChild(schemaScript);
    }
    schemaScript.textContent = JSON.stringify(structuredData);
  }, [plans, catalogStatus]);

  const choosePlan = async (plan) => {
    if (busyPlan || !catalogCanChoose(plan, cycle, catalogStatus !== "live")) return;

    if (plan.is_custom) {
      navigate(contactPath);
      return;
    }

    setBusyPlan(plan.code);

    try {
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;

      const destination = `${checkoutPath}?${new URLSearchParams({
        plan: plan.code,
        cycle,
      }).toString()}`;

      if (!data?.session) {
        navigate(`${loginPath}?redirect=${encodeURIComponent(destination)}`);
        return;
      }

      navigate(destination);
    } catch (e) {
      console.error(e);
      setError("Unable to verify your login session. Please try again.");
    } finally {
      setBusyPlan("");
    }
  };

  const activeSubStatus = String(subscription?.status || "").toLowerCase();
  const isActiveSubscription =
    activeSubStatus === "active" || activeSubStatus === "trialing";

  const tabs = [
    ...(loggedIn
      ? [{ id: "overview", label: "Overview", icon: "overview" }]
      : []),
    { id: "plans", label: "Plans & Pricing", icon: "plans" },
    ...(loggedIn
      ? [{ id: "payments", label: "Payments", icon: "payments" }]
      : []),
  ];

  return (
    <main className="min-h-screen bg-[#faf8f5] text-slate-900">
      <div className="mx-auto w-full max-w-6xl space-y-4 px-3 pb-14 pt-3.5 sm:space-y-5 sm:px-6 sm:pt-5">
        {/* Compact Brand Header */}
        <header className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-2xs">
              <Icon name="droplet" size={18} />
            </span>

            <div>
              <p className="text-sm font-extrabold tracking-tight text-slate-900">
                AMRIT JAL
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Subscription Centre
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 shadow-2xs">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>{loggedIn ? "Business account" : "Public pricing"}</span>
          </div>
        </header>

        {/* Compact Dark Slate (#161822) Hero + Workspace Tabs */}
        <section className="relative overflow-hidden rounded-2xl bg-[#161822] p-5 text-white shadow-sm sm:p-6">
          <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-indigo-500/20 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />{amritStaticT("Amrit Jal · Subscription Centre")}</span>

              <h1 className="mt-2 text-xl font-extrabold tracking-tight text-white sm:text-3xl">{amritStaticT("Water Jar Business")}{" "}
                <span className="text-amber-400">Management Plans</span>
              </h1>

              <p className="mt-1.5 text-xs leading-relaxed text-slate-400 sm:text-sm">
                Manage customers, track water jar deliveries, organise records,
                and monitor operations from one platform.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!loggedIn ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigate(loginPath)}
                    className="h-9 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500"
                  >{amritStaticT("Sign in")}</button>
                  <button
                    type="button"
                    onClick={() => navigate(contactPath)}
                    className="h-9 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
                  >{amritStaticT("Contact sales")}</button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate(contactPath)}
                  className="h-9 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
                >{amritStaticT("Need help? Contact support ↗")}</button>
              )}
            </div>
          </div>

          {tabs.length > 1 && (
            <nav
              aria-label={amritStaticT("Subscription workspace")}
              className="relative mt-4 flex flex-wrap gap-1.5 border-t border-white/10 pt-3.5"
            >
              {tabs.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition ${
                      active
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon name={item.icon} size={14} />
                    <span>{item.label}</span>
                    {item.id === "payments" && pendingPayments.length > 0 && (
                      <span className="rounded-full bg-amber-400 px-1.5 py-0.2 text-[9px] font-extrabold text-slate-900">
                        {pendingPayments.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          )}
        </section>

        {/* Success Toast */}
        {toastSuccess && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
          >
            <span>{toastSuccess}</span>
            <button
              type="button"
              onClick={() => setToastSuccess("")}
              aria-label={amritStaticT("Dismiss")}
            >
              <Icon name="close" size={14} />
            </button>
          </div>
        )}

        {/* OVERVIEW TAB */}
        {tab === "overview" && loggedIn && (
          <section className="space-y-3.5">
            <SectionHeader
              eyebrow="Account Overview"
              title="My Subscription"
              description="Your active plan, customer capacity, and membership schedule."
              action={
                <button
                  type="button"
                  onClick={loadDashboard}
                  className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
                >
                  <Icon name="refresh" size={13} />
                  <span>{amritStaticT("Refresh")}</span>
                </button>
              }
            />

            {/* Pending Payment Quick Action Strip */}
            {pendingPayments.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/90 bg-amber-50/85 px-4 py-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                    <Icon name="clock" size={16} />
                  </span>
                  <div>
                    <p className="font-bold text-amber-950">
                      {pendingPayments.length} pending payment request awaiting
                      review
                    </p>
                    <p className="text-[11px] text-amber-800">
                      UTR: {pendingPayments[0].reference_no || "—"} · ₹
                      {money(pendingPayments[0].amount)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleUploadProof(pendingPayments[0])}
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-amber-300 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-amber-50"
                  >
                    <Icon name="upload" size={12} />
                    <span>{amritStaticT("Proof")}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(pendingPayments[0])}
                    className="inline-flex h-8 items-center gap-1 rounded-xl bg-indigo-600 px-3 text-[11px] font-semibold text-white hover:bg-indigo-700"
                  >
                    <Icon name="edit" size={12} />
                    <span>{amritStaticT("Edit")}</span>
                  </button>

                  <button
                    type="button"
                    disabled={deletingId === pendingPayments[0].id}
                    onClick={() => handleDeletePending(pendingPayments[0])}
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                  >
                    <Icon name="trash" size={12} />
                    <span>{amritStaticT("Delete")}</span>
                  </button>
                </div>
              </div>
            )}

            {loadingAccount ? (
              <div className="h-44 animate-pulse rounded-2xl border border-slate-200/80 bg-white" />
            ) : accountError ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-xs font-medium text-rose-700">
                {accountError}
              </div>
            ) : (
              <MyPlanSection
                subscription={subscription}
                onUpgrade={() => setTab("plans")}
              />
            )}

            {/* Recent Payments Preview */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{amritStaticT("Recent Payments")}</h3>
                  <p className="text-[11px] text-slate-500">
                    Your latest subscription transactions
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setTab("payments")}
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >{amritStaticT("View all ↗")}</button>
              </div>

              {loadingPayments ? (
                <p className="mt-3 text-xs text-slate-500">{amritStaticT("Loading recent payments...")}</p>
              ) : payments.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">
                  No payment records found.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {payments.slice(0, 3).map((payment) => {
                    const isPending =
                      String(payment.payment_status || "").toLowerCase() ===
                      "pending";

                    return (
                      <div
                        key={payment.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            {payment.subscription_plans?.name ||
                              payment.plan_name ||
                              "Subscription"}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {formatDate(payment.created_at)}
                            {payment.reference_no
                              ? ` · UTR: ${payment.reference_no}`
                              : ""}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-extrabold tabular-nums text-slate-900">
                            ₹{money(payment.amount)}
                          </span>
                          <Status value={payment.payment_status} />

                          {isPending && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleUploadProof(payment)}
                                title={amritStaticT("Upload or replace payment proof")}
                                className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-[#faf8f5] px-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                <Icon name="upload" size={11} />
                                <span>{amritStaticT("Proof")}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => openEditModal(payment)}
                                title={amritStaticT("Edit pending payment")}
                                className="inline-flex h-7 items-center gap-1 rounded-lg bg-indigo-50 px-2 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-100"
                              >
                                <Icon name="edit" size={11} />
                                <span>{amritStaticT("Edit")}</span>
                              </button>

                              <button
                                type="button"
                                disabled={deletingId === payment.id}
                                onClick={() => handleDeletePending(payment)}
                                title={amritStaticT("Delete pending payment")}
                                className="inline-flex h-7 items-center gap-1 rounded-lg bg-rose-50 px-2 text-[11px] font-semibold text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                              >
                                <Icon name="trash" size={11} />
                                <span>{amritStaticT("Delete")}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* PLANS & PRICING TAB */}
        {tab === "plans" && (
          <section className="space-y-3.5">
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                    Plans & Pricing
                  </p>
                  <h2 className="text-sm font-bold text-slate-900 sm:text-base">{amritStaticT("Choose the right customer capacity")}</h2>
                </div>

                {/* Monthly / Yearly Switch */}
                <div className="inline-flex rounded-xl border border-slate-200/80 bg-[#faf8f5] p-1">
                  {["monthly", "yearly"].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setCycle(value)}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                        cycle === value
                          ? "bg-indigo-600 text-white shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {value}

                    </button>
                  ))}
                </div>
              </div>

              {/* Customer Tier Quick-Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
                <span className="mr-1 text-[11px] font-semibold text-slate-400">
                  Filter capacity:
                </span>
                {PLAN_TIERS.map((tier) => {
                  const active = planTier === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setPlanTier(tier.id)}
                      className={`h-7 rounded-lg px-2.5 text-[11px] font-semibold transition ${
                        active
                          ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200"
                          : "bg-[#faf8f5] text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {tier.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs font-medium text-amber-800">
                <p>{error}</p>
                {catalogStatus === "reference" && (
                  <button type="button" onClick={loadPlans} className="mt-2 font-bold underline">
                    {amritStaticT("Retry")}
                  </button>
                )}
              </div>
            )}

            {loadingPlans ? (
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-80 animate-pulse rounded-2xl border border-slate-200/80 bg-white"
                  />
                ))}
              </div>
            ) : visiblePlans.length === 0 ? (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-2xs">
                <p className="text-sm font-bold text-slate-900">
                  No plans match this filter.
                </p>
                <button
                  type="button"
                  onClick={() => setPlanTier("all")}
                  className="mt-3 text-xs font-bold text-indigo-600 hover:underline"
                >{amritStaticT("Show all plans")}</button>
              </div>
            ) : (
              <div className="grid items-stretch gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {visiblePlans.map((plan) => (
                  <PlanCard
                    key={plan.id || plan.code}
                    plan={plan}
                    cycle={cycle}
                    reference={catalogStatus !== "live"}
                    onChoose={choosePlan}
                    busy={busyPlan === plan.code}
                    currentPlan={
                      isActiveSubscription &&
                      subscription?.subscription_plans?.code === plan.code
                    }
                  />
                ))}
              </div>
            )}

            {/* Custom Scale Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
              <div>
                <p className="text-xs font-bold text-slate-900 sm:text-sm">
                  Need higher customer capacity?
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600">
                  Talk to our team about a tailored Scale plan for large water
                  plants.
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate(contactPath)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
              >
                <span>{amritStaticT("Contact sales")}</span>
                <Icon name="arrow" size={13} />
              </button>
            </div>
          </section>
        )}

        {/* PAYMENTS TAB */}
        {tab === "payments" && loggedIn && (
          <section>
            <SectionHeader
              eyebrow="Billing Activity"
              title="Payment History"
              description="A complete record of your subscription transactions."
              action={
                <button
                  type="button"
                  onClick={loadPayments}
                  className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
                >
                  <Icon name="refresh" size={13} />
                  <span>{amritStaticT("Refresh")}</span>
                </button>
              }
            />

            <PaymentHistory
              payments={payments}
              loading={loadingPayments}
              error={paymentError}
              onRetry={loadPayments}
              onUploadProof={handleUploadProof}
              onEditPending={openEditModal}
              onDeletePending={handleDeletePending}
              deletingId={deletingId}
            />
          </section>
        )}

        {/* Compact Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-4 text-[11px] text-slate-400">
          <p>© {new Date().getFullYear()}{" " + amritStaticT("Amrit Jal · Subscription Centre")}</p>
          <p>All prices in INR · Manual payments subject to verification</p>
        </footer>
      </div>

      {/* Edit Pending Payment Modal */}
      {editingPayment && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-[#161822]/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !savingEdit) {
              setEditingPayment(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="public-edit-pending-title"
            className="w-full max-w-md overflow-hidden rounded-t-3xl border border-slate-200/80 bg-[#faf8f5] shadow-2xl sm:rounded-2xl"
          >
            <header className="flex items-center justify-between bg-[#161822] px-4 py-3 text-white sm:px-5">
              <h3
                id="public-edit-pending-title"
                className="text-xs font-bold uppercase tracking-wider sm:text-sm"
              >{amritStaticT("Edit Pending Payment")}</h3>

              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditingPayment(null)}
                aria-label={amritStaticT("Close modal")}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-white/20"
              >
                <Icon name="close" size={15} />
              </button>
            </header>

            <form onSubmit={handleSaveEdit} className="space-y-3.5 p-4">
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                <div>
                  <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Payment Method")}</span>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      ["upi", "UPI"],
                      ["bank_transfer", "Bank Transfer"],
                    ].map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setEditMethod(val)}
                        className={`h-9 rounded-xl border text-xs font-semibold transition ${
                          editMethod === val
                            ? "border-indigo-600 bg-indigo-600 text-white"
                            : "border-slate-200 bg-[#faf8f5]/70 text-slate-700"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="public-edit-utr"
                    className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500"
                  >{amritStaticT("UTR / Transaction Reference")}</label>
                  <input
                    id="public-edit-utr"
                    type="text"
                    required
                    maxLength={120}
                    value={editRef}
                    onChange={(e) => setEditRef(e.target.value)}
                    placeholder={amritStaticT("Enter updated UTR or transaction ID")}
                    className="h-10 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-3 font-mono text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={() => setEditingPayment(null)}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >{amritStaticT("Cancel")}</button>

                <button
                  type="submit"
                  disabled={savingEdit || !editRef.trim()}
                  className="h-9 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-2xs hover:bg-indigo-700 disabled:opacity-50"
                >
                  {savingEdit ? amritStaticT("Saving...") : amritStaticT("Save Changes")}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
