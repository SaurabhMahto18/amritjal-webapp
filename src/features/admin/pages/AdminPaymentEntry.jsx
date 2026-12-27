import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  Package,
  IndianRupee,
  Calendar,
  Hash,
  FileText,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Sparkles,
  Loader2,
  Smartphone,
  Landmark,
  Banknote,
  MoreHorizontal,
  ArrowUpRight,
  Clock,
  Receipt,
  X,
} from "lucide-react";
import { adminPaymentEntryService } from "../services/adminPaymentEntryService";

function getTodayDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  if (!value) return "Not available";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Not available";

  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatPrice(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

// Smooth count-up animation for settlement price
function useAnimatedPrice(target, duration = 380) {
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

const PAYMENT_METHODS = [
  { value: "upi", label: "UPI", icon: Smartphone, accent: "text-emerald-400" },
  { value: "bank_transfer", label: "Bank", icon: Landmark, accent: "text-indigo-400" },
  { value: "cash", label: "Cash", icon: Banknote, accent: "text-amber-400" },
  { value: "other", label: "Other", icon: MoreHorizontal, accent: "text-slate-300" },
];

const initialForm = {
  businessId: "",
  planId: "",
  amount: "",
  paymentMethod: "upi",
  paymentDate: getTodayDate(),
  referenceNo: "",
  billingCycle: "monthly",
  notes: "",
};

export default function AdminPaymentEntry() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);

  const [businesses, setBusinesses] = useState([]);
  const [plans, setPlans] = useState([]);

  const [currentSubscription, setCurrentSubscription] = useState(null);
  const [checkingSubscription, setCheckingSubscription] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  // SEO & Private Admin Indexing Guard
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Record Manual Payment | Amrit Jal HQ";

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
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadOptions() {
      try {
        setLoading(true);
        const data = await adminPaymentEntryService.getFormOptions();
        if (!mounted) return;

        setBusinesses(data.businesses || []);
        setPlans(data.plans || []);
      } catch (err) {
        if (mounted) {
          setError(err.message || "Unable to load payment form.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadOptions();

    return () => {
      mounted = false;
    };
  }, []);

  const selectedBusiness = useMemo(
    () => businesses.find((b) => b.id === form.businessId),
    [businesses, form.businessId]
  );

  const selectedPlan = useMemo(
    () => plans.find((plan) => plan.id === form.planId),
    [plans, form.planId]
  );

  const selectedPrice = selectedPlan
    ? form.billingCycle === "yearly"
      ? selectedPlan.price_yearly
      : selectedPlan.price_monthly
    : null;

  const animatedPayable = useAnimatedPrice(selectedPrice ?? 0);

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  function handleBusinessChange(businessId) {
    setForm((previous) => ({
      ...previous,
      businessId,
    }));

    setCurrentSubscription(null);
    setResult(null);
    setError("");

    if (!businessId) return;

    setCheckingSubscription(true);

    adminPaymentEntryService
      .getBusinessSubscription(businessId)
      .then((data) => {
        setCurrentSubscription(data);
      })
      .catch((err) => {
        setError(err.message || "Unable to load current subscription.");
      })
      .finally(() => {
        setCheckingSubscription(false);
      });
  }

  function handlePlanChange(planId) {
    const plan = plans.find((item) => item.id === planId);

    const price = plan
      ? form.billingCycle === "yearly"
        ? plan.price_yearly
        : plan.price_monthly
      : "";

    setForm((previous) => ({
      ...previous,
      planId,
      amount: price ?? "",
    }));

    setResult(null);
    setError("");
  }

  function handleBillingCycleChange(billingCycle) {
    const price = selectedPlan
      ? billingCycle === "yearly"
        ? selectedPlan.price_yearly
        : selectedPlan.price_monthly
      : "";

    setForm((previous) => ({
      ...previous,
      billingCycle,
      amount: price ?? "",
    }));

    setResult(null);
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (
      !selectedPlan ||
      selectedPrice === null ||
      selectedPrice === undefined ||
      Number(selectedPrice) <= 0
    ) {
      setError("Please select a plan with valid configured pricing.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setResult(null);

      const response =
        await adminPaymentEntryService.createManualPayment(form);

      setResult(response);

      if (form.businessId && response.status === "active") {
        const updatedSubscription =
          await adminPaymentEntryService.getBusinessSubscription(
            form.businessId
          );

        setCurrentSubscription(updatedSubscription);
      }
    } catch (err) {
      setError(err.message || "Unable to record payment.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-12 animate-pulse rounded-2xl border border-slate-200/80 bg-white" />
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="h-96 animate-pulse rounded-2xl border border-slate-200/80 bg-white lg:col-span-8" />
          <div className="h-72 animate-pulse rounded-2xl bg-[#090D16] lg:col-span-4" />
        </div>
      </div>
    );
  }

  const isSubmitDisabled =
    saving ||
    !form.businessId ||
    !form.planId ||
    !selectedPlan ||
    selectedPrice === null ||
    selectedPrice === undefined ||
    Number(selectedPrice) <= 0 ||
    checkingSubscription;

  return (
    <section
      aria-label={amritStaticT("Record manual subscription payment")}
      className="w-full min-w-0 space-y-4 pb-20 sm:space-y-5 lg:pb-6"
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

      {/* COMPACT NAVIGATION STRIP (No top refresh button or duplicate page title) */}
      <div className="hq-fade-up flex items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-2xs sm:px-4">
        <button
          type="button"
          onClick={() => navigate("/admin/revenue")}
          className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-xs font-bold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 active:scale-95"
        >
          <ArrowLeft size={15} className="text-emerald-600" />
          <span>Back to Revenue Ledger</span>
        </button>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200/80">
          <ShieldCheck size={12} className="text-emerald-600" />
          <span>Verified Entry</span>
        </span>
      </div>

      {/* ERROR ALERT */}
      {error && (
        <div
          role="alert"
          className="hq-fade-up flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 sm:text-sm"
        >
          <AlertCircle size={16} className="shrink-0 text-rose-600" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label={amritStaticT("Dismiss error")}
            className="rounded-lg p-1 text-rose-700/70 hover:bg-rose-100"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* OBSIDIAN SUCCESS RECEIPT BANNER */}
      {result && (
        <div className="hq-fade-up relative overflow-hidden rounded-2xl border border-emerald-500/40 bg-[#090D16] p-4 text-white shadow-lg sm:p-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-emerald-500/25 blur-2xl"
          />

          <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/35">
                <CheckCircle2 size={20} strokeWidth={2.3} />
              </div>

              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  Transaction Settled
                </p>
                <h2 className="mt-0.5 text-sm font-bold text-white sm:text-base">{amritStaticT("Payment Recorded & Verified")}</h2>
                <p className="mt-0.5 text-xs text-slate-300">
                  {result.status === "active"
                    ? "The business subscription is now live and active."
                    : "Payment logged and renewal queued for the scheduled start date."}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate("/admin/revenue")}
              className="inline-flex items-center gap-1.5 self-start rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-[#051B11] transition hover:bg-emerald-400 active:scale-95"
            >
              <span>View Revenue</span>
              <ArrowUpRight size={14} />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-3.5 text-xs sm:grid-cols-4">
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.04] p-2.5">
              <p className="font-mono text-[10px] uppercase text-slate-400">{amritStaticT("Payment ID")}</p>
              <p className="mt-0.5 truncate font-mono font-bold text-emerald-300">
                {result.payment_id}
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-white/[0.04] p-2.5">
              <p className="font-mono text-[10px] uppercase text-slate-400">
                Renewal Status
              </p>
              <p className="mt-0.5 font-bold capitalize text-white">
                {result.status}
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-white/[0.04] p-2.5">
              <p className="font-mono text-[10px] uppercase text-slate-400">
                Starts On
              </p>
              <p className="mt-0.5 font-semibold text-slate-200">
                {formatDate(result.scheduled_start_at)}
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-white/[0.04] p-2.5">
              <p className="font-mono text-[10px] uppercase text-slate-400">
                Expires On
              </p>
              <p className="mt-0.5 font-semibold text-slate-200">
                {formatDate(result.scheduled_end_at)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MAIN SPLIT WORKSPACE: LIGHT FORM (LEFT) + OBSIDIAN SETTLEMENT CARD (RIGHT) */}
      <form
        id="manual-payment-form"
        onSubmit={handleSubmit}
        className="grid items-start gap-4 lg:grid-cols-12 lg:gap-5"
      >
        {/* LEFT COLUMN: FORM SECTIONS */}
        <div className="space-y-4 lg:col-span-8">
          {/* STEP 1: BUSINESS & PLAN */}
          <section
            style={{ animationDelay: "50ms" }}
            className="hq-fade-up rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5"
          >
            <div className="mb-3.5 flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#090D16] font-mono text-xs font-bold text-emerald-400">
                  1
                </span>
                <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-800">{amritStaticT("Business & Subscription Plan")}</h2>
              </div>

              <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-[10px] font-bold text-indigo-700">{amritStaticT("Step 1 of 2")}</span>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Building2 size={13} className="text-indigo-600" />
                  <span>
                    Select Business <span className="text-rose-500">*</span>
                  </span>
                </label>

                <select
                  required
                  value={form.businessId}
                  onChange={(e) => handleBusinessChange(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
                >
                  <option value="">Choose business…</option>
                  {businesses.map((business) => (
                    <option key={business.id} value={business.id}>
                      {business.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Package size={13} className="text-emerald-600" />
                  <span>{amritStaticT("Subscription Plan") + " "}<span className="text-rose-500">*</span>
                  </span>
                </label>

                <select
                  required
                  value={form.planId}
                  onChange={(e) => handlePlanChange(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
                >
                  <option value="">Choose plan…</option>
                  {plans.map((plan) => {
                    const price =
                      form.billingCycle === "yearly"
                        ? plan.price_yearly
                        : plan.price_monthly;

                    const unavailable =
                      price === null ||
                      price === undefined ||
                      Number(price) <= 0;

                    return (
                      <option
                        key={plan.id}
                        value={plan.id}
                        disabled={unavailable}
                      >
                        {plan.name} —{" "}
                        {plan.max_customers
                          ? `${plan.max_customers} customers`
                          : amritStaticT("Custom")}
                        {unavailable ? " (Unavailable)" : ""}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            {/* BILLING CYCLE SEGMENTED CARDS */}
            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-bold text-slate-700">{amritStaticT("Billing Cycle") + " "}<span className="text-rose-500">*</span>
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleBillingCycleChange("monthly")}
                  className={`flex items-center justify-between rounded-xl border p-3 text-left transition active:scale-[0.99] ${
                    form.billingCycle === "monthly"
                      ? "border-emerald-500 bg-emerald-50/60 ring-2 ring-emerald-500/20"
                      : "border-slate-200 bg-slate-50/60 hover:bg-white"
                  }`}
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900 sm:text-sm">{amritStaticT("Monthly")}</p>
                    <p className="text-[11px] text-slate-500">1 month access</p>
                  </div>
                  <span
                    className={`h-4 w-4 rounded-full border-2 transition ${
                      form.billingCycle === "monthly"
                        ? "border-emerald-600 bg-emerald-500"
                        : "border-slate-300"
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => handleBillingCycleChange("yearly")}
                  className={`flex items-center justify-between rounded-xl border p-3 text-left transition active:scale-[0.99] ${
                    form.billingCycle === "yearly"
                      ? "border-emerald-500 bg-emerald-50/60 ring-2 ring-emerald-500/20"
                      : "border-slate-200 bg-slate-50/60 hover:bg-white"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-slate-900 sm:text-sm">{amritStaticT("Yearly")}</p>
                      <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[9px] font-bold text-indigo-700 ring-1 ring-indigo-200/70">
                        12 MONTHS
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Annual billing cycle
                    </p>
                  </div>
                  <span
                    className={`h-4 w-4 rounded-full border-2 transition ${
                      form.billingCycle === "yearly"
                        ? "border-emerald-600 bg-emerald-500"
                        : "border-slate-300"
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* CURRENT SUBSCRIPTION STATUS PREVIEW */}
            {checkingSubscription && (
              <div className="mt-3.5 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
                <Loader2 size={14} className="animate-spin text-emerald-600" />
                <span>{amritStaticT("Checking current business subscription…")}</span>
              </div>
            )}

            {currentSubscription && (
              <div className="hq-fade-up mt-3.5 rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-indigo-800">
                    Active Subscription Snapshot
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold capitalize text-emerald-700 ring-1 ring-emerald-200">
                    {currentSubscription.status}
                  </span>
                </div>

                <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <p className="text-[10px] text-slate-500">{amritStaticT("Current Plan")}</p>
                    <p className="truncate font-bold text-slate-900">
                      {currentSubscription.subscription_plans?.name || "Unknown"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] text-slate-500">{amritStaticT("Cycle")}</p>
                    <p className="font-semibold capitalize text-slate-900">
                      {currentSubscription.billing_cycle}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] text-slate-500">Expires</p>
                    <p className="font-semibold text-slate-900">
                      {formatDate(currentSubscription.ends_at)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* STEP 2: PAYMENT DETAILS */}
          <section
            style={{ animationDelay: "110ms" }}
            className="hq-fade-up rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5"
          >
            <div className="mb-3.5 flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#090D16] font-mono text-xs font-bold text-emerald-400">
                  2
                </span>
                <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-800">{amritStaticT("Payment Verification Details")}</h2>
              </div>

              <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                Step 2 of 2
              </span>
            </div>

            {/* PAYMENT METHOD PILLS */}
            <div className="mb-4">
              <label className="mb-1.5 block text-xs font-bold text-slate-700">{amritStaticT("Payment Mode") + " "}<span className="text-rose-500">*</span>
              </label>

              <div className="grid grid-cols-4 gap-2">
                {PAYMENT_METHODS.map((method) => {
                  const Icon = method.icon;
                  const active = form.paymentMethod === method.value;

                  return (
                    <button
                      key={method.value}
                      type="button"
                      onClick={() => updateField("paymentMethod", method.value)}
                      className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition active:scale-95 ${
                        active
                          ? "border-[#090D16] bg-[#090D16] text-white shadow-sm"
                          : "border-slate-200 bg-slate-50/70 text-slate-600 hover:bg-white hover:text-slate-900"
                      }`}
                    >
                      <Icon
                        size={15}
                        className={active ? method.accent : "text-slate-400"}
                      />
                      <span>{amritStaticT(method.label)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <IndianRupee size={13} className="text-emerald-600" />
                  <span>Verified Amount (₹)</span>
                </label>

                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.amount}
                  readOnly
                  placeholder={amritStaticT("Auto-filled")}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100/90 px-3 font-mono text-xs font-bold text-slate-900 outline-none sm:text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Calendar size={13} className="text-indigo-600" />
                  <span>{amritStaticT("Payment Date") + " "}<span className="text-rose-500">*</span>
                  </span>
                </label>

                <input
                  required
                  type="date"
                  max={getTodayDate()}
                  value={form.paymentDate}
                  onChange={(e) => updateField("paymentDate", e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-medium text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Hash size={13} className="text-amber-600" />
                  <span>Reference / UTR</span>
                </label>

                <input
                  value={form.referenceNo}
                  onChange={(e) => updateField("referenceNo", e.target.value)}
                  placeholder={amritStaticT("UPI Ref / UTR No.")}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 font-mono text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
                />
              </div>
            </div>

            <div className="mt-3.5">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <FileText size={13} className="text-slate-500" />
                <span>Admin Verification Notes</span>
              </label>

              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => updateField("notes", e.target.value)}
                placeholder="Optional bank/UPI verification remarks…"
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
              />
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: LIVE OBSIDIAN SETTLEMENT CARD */}
        <aside
          style={{ animationDelay: "160ms" }}
          className="hq-fade-up space-y-3.5 lg:sticky lg:top-20 lg:col-span-4"
        >
          <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#090D16] p-4 text-white shadow-lg sm:p-5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-emerald-500/25 blur-2xl"
            />

            <div className="relative flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                <Receipt size={12} />
                <span>Settlement Preview</span>
              </span>
              <Sparkles size={14} className="text-emerald-400" />
            </div>

            <div className="relative mt-3">
              <p className="text-[11px] text-slate-400">Payable Total</p>
              <p className="mt-0.5 font-mono text-2xl font-extrabold tabular-nums tracking-tight text-white sm:text-3xl">
                {selectedPrice !== null && selectedPrice !== undefined
                  ? formatPrice(animatedPayable)
                  : "₹0"}
              </p>
            </div>

            <div className="relative mt-4 space-y-2.5 border-t border-white/10 pt-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">{amritStaticT("Business")}</span>
                <span className="max-w-[175px] truncate font-bold text-white">
                  {selectedBusiness?.name || "Not selected"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">{amritStaticT("Plan")}</span>
                <span className="font-bold text-emerald-400">
                  {selectedPlan?.name || "Not selected"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Duration</span>
                <span className="inline-flex items-center gap-1 font-medium text-slate-200">
                  <Clock size={12} className="text-indigo-400" />
                  {form.billingCycle === "yearly" ? "12 Months" : "1 Month"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">{amritStaticT("Mode")}</span>
                <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-slate-200">
                  {form.paymentMethod.replace("_", " ")}
                </span>
              </div>
            </div>

            <p className="mt-3.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-2.5 text-[11px] leading-relaxed text-amber-200">
              Confirm bank/UPI receipt before submitting. Plan pricing is
              validated automatically by the database.
            </p>

            <div className="mt-4 space-y-2">
              <button
                type="submit"
                disabled={isSubmitDisabled}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-[#051B11] shadow-[0_0_20px_rgba(16,185,129,0.25)] transition hover:bg-emerald-400 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
              >
                {saving ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>{amritStaticT("Recording…")}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={15} />
                    <span>{amritStaticT("Verify & Record Payment")}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => navigate("/admin/revenue")}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
              >{amritStaticT("Cancel")}</button>
            </div>
          </div>
        </aside>
      </form>

      {/* MOBILE STICKY BOTTOM SETTLEMENT BAR (< lg) */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-slate-800 bg-[#090D16]/95 px-4 py-3 text-white backdrop-blur-md lg:hidden">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">{amritStaticT("Total Payable")}</p>
          <p className="truncate font-mono text-base font-extrabold text-emerald-400">
            {selectedPrice !== null && selectedPrice !== undefined
              ? formatPrice(animatedPayable)
              : "₹0"}
          </p>
        </div>

        <button
          type="submit"
          form="manual-payment-form"
          disabled={isSubmitDisabled}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-[#051B11] shadow-md transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {saving ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <CheckCircle2 size={14} />
          )}
          <span>{saving ? amritStaticT("Recording…") : amritStaticT("Verify & Record")}</span>
        </button>
      </div>
    </section>
  );
}
