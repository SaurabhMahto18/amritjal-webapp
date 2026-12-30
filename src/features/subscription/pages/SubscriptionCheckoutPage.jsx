import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  Smartphone,
  Landmark,
  Hash,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  Loader2,
  Users,
  X,
} from "lucide-react";

import {
  getPlanByCode,
  submitPayment,
} from "../services/subscriptionService";
import { catalogPrice, catalogCapacity, catalogCanSubmitPayment, samePayablePlan } from "../services/subscriptionCatalog.js";

export default function SubscriptionCheckoutPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const code = params.get("plan") || "";
  const initialCycle = params.get("cycle") === "yearly" ? "yearly" : "monthly";

  const [plan, setPlan] = useState(null);
  const [cycle, setCycle] = useState(initialCycle);
  const [method, setMethod] = useState("upi");
  const [reference, setReference] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setPlan(null);
    setLoading(true);
    setError("");

    if (!code) {
      setError("No subscription plan was selected.");
      setLoading(false);
      return;
    }

    getPlanByCode(code)
      .then((value) => {
        if (active) setPlan(value);
      })
      .catch((e) => {
        if (active) setError(e?.message || "Selected plan could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [code]);

  const amount = catalogPrice(plan, cycle);
  const payable = catalogCanSubmitPayment(plan, code, cycle);

  const handleContinue = async (event) => {
    event.preventDefault();
    if (saving) return;

    if (!payable) {
      setError("Verified payable plan required. Do not transfer money.");
      return;
    }

    if (!reference.trim()) {
      setError("Please enter your UTR or transaction reference.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      // Re-read canonical price immediately before submitting a manual payment.
      const currentPlan = await getPlanByCode(code);
      if (!samePayablePlan(plan, currentPlan, code, cycle)) {
        setPlan(currentPlan);
        setReference("");
        setError("Plan details changed. Confirm the current price before transferring. If you already transferred, contact support.");
        return;
      }
      const result = await submitPayment({
        planId: plan.id,
        billingCycle: cycle,
        paymentMethod: method,
        referenceNo: reference.trim(),
      });

      const paymentId =
        result?.payment_id || result?.id || result?.payment?.id;

      if (!paymentId) {
        throw new Error(
          "Payment request was created, but no payment ID was returned. Check payment history before trying again."
        );
      }

      navigate(
        `/subscription/payment-submission?paymentId=${encodeURIComponent(
          paymentId
        )}`
      );
    } catch (e) {
      setError(e?.message || "Unable to create payment request.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#faf8f5] text-slate-900">
      <div className="mx-auto w-full max-w-3xl space-y-3.5 px-3 pb-16 pt-3.5 sm:space-y-4 sm:px-6 sm:pt-5">
        {/* Compact Header */}
        <header className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <Link
              to="/subscription"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-indigo-600 shadow-2xs transition hover:bg-indigo-50/50"
            >
              <ArrowLeft size={14} />
              <span>Plans</span>
            </Link>

            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">{amritStaticT("Complete Subscription")}</h1>
              <p className="text-[11px] text-slate-500">
                Confirm billing cycle & enter payment reference
              </p>
            </div>
          </div>

          <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-600">{amritStaticT("Step 1 of 2")}</span>
        </header>

        {/* Loading State */}
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white py-14 text-center shadow-2xs">
            <RefreshCw size={20} className="animate-spin text-indigo-600" />
            <p className="text-xs font-semibold text-slate-600">{amritStaticT("Loading selected plan...")}</p>
          </div>
        ) : !plan ? (
          /* Plan Not Found Card */
          <div className="space-y-3 rounded-2xl border border-rose-200 bg-white p-5 shadow-2xs">
            <div className="flex items-start gap-2.5 text-xs text-rose-700">
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-rose-600" />
              <p className="font-medium">
                {error || "Selected plan could not be loaded."}
              </p>
            </div>

            <Link
              to="/subscription"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
            >
              <ArrowLeft size={13} />
              <span>Back to subscription plans</span>
            </Link>
          </div>
        ) : (
          <>
            {/* Dark Slate (#161822) Order Summary Banner */}
            <section className="relative overflow-hidden rounded-2xl bg-[#161822] p-4 text-white shadow-sm sm:p-5">
              <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-indigo-500/15 blur-2xl" />

              <div className="relative flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                    <Crown size={11} />
                    <span>Order Summary</span>
                  </div>

                  <h2 className="mt-2 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                    {plan.name}
                  </h2>

                  {plan.description && (
                    <p className="mt-0.5 text-xs text-slate-400">
                      {plan.description}
                    </p>
                  )}
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Total Payable")}</p>
                  <p className="mt-0.5 text-2xl font-extrabold tabular-nums text-amber-400 sm:text-3xl">
                    {amount === null ? amritStaticT("Unavailable") : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(amount)}
                  </p>
                  <p className="text-[10px] capitalize text-slate-400">
                    Billed {cycle}
                  </p>
                </div>
              </div>

              {/* Mini Spec Strip */}
              <div className="relative mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Users size={13} className="text-indigo-300" />
                  Customer limit:{" "}
                  <strong className="text-white">
                    {catalogCapacity(plan) ?? amritStaticT(plan.is_custom ? "Custom" : "Unavailable")}
                  </strong>
                </span>

                <span className="capitalize text-slate-400">{amritStaticT("Cycle:") + " "}<strong className="text-white">{cycle}</strong>
                </span>
              </div>
            </section>

            {/* Payment Details Form Card */}
            <form
              onSubmit={handleContinue}
              className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-5"
            >
              {/* Billing Cycle Selector */}
              <div>
                <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Billing Cycle")}</span>

                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: "monthly", label: "Monthly", badge: null },
                    { value: "yearly", label: "Yearly", badge: null },
                  ].map((item) => {
                    const active = cycle === item.value;
                    return (
                      <button
                        type="button"
                        key={item.value}
                        onClick={() => setCycle(item.value)}
                        className={`flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                          active
                            ? "border-indigo-600 bg-indigo-600 text-white shadow-2xs"
                            : "border-slate-200/90 bg-[#faf8f5]/70 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span>{amritStaticT(item.label)}</span>
                        {item.badge && (
                          <span
                            className={`rounded px-1.5 py-0.2 text-[9px] font-bold ${
                              active
                                ? "bg-white/20 text-white"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Legal information is visible before any transfer or submission. */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-700">
                <p className="font-semibold">{amritStaticT("Review before making a payment")}</p>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                  <Link className="font-bold underline" to="/terms" target="_blank" rel="noopener noreferrer">{amritStaticT("Terms & Conditions")}</Link>
                  <Link className="font-bold underline" to="/privacy-policy" target="_blank" rel="noopener noreferrer">{amritStaticT("Privacy Policy")}</Link>
                  <Link className="font-bold underline" to="/refund-cancellation-policy" target="_blank" rel="noopener noreferrer">{amritStaticT("Cancellation & Refund Policy")}</Link>
                </div>
                <p className="mt-1">{amritStaticT("Only transfer after confirming the live amount and official payment instructions.")}</p>
              </div>
              {!payable && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
                {amount === 0 && plan.is_custom !== true
                  ? amritStaticT("This plan has no payment due. Check plan activation in your account or contact support.")
                  : amritStaticT("A verified payable price is unavailable. Do not transfer money.")}
              </p>}
              {error && !payable && <p role="alert" className="text-xs text-rose-700">{error}</p>}
              <fieldset disabled={!payable || saving} className="space-y-4 disabled:opacity-60">
              {/* Payment Method Selector */}
              <div>
                <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Payment Method")}</span>

                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    {
                      value: "upi",
                      label: "UPI Transfer",
                      hint: "GPay, PhonePe, Paytm",
                      icon: Smartphone,
                    },
                    {
                      value: "bank_transfer",
                      label: "Bank Transfer",
                      hint: "NEFT / IMPS / RTGS",
                      icon: Landmark,
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = method === item.value;

                    return (
                      <button
                        type="button"
                        key={item.value}
                        onClick={() => setMethod(item.value)}
                        className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                          active
                            ? "border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-500/10"
                            : "border-slate-200/90 bg-[#faf8f5]/70 hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                            active
                              ? "bg-indigo-600 text-white"
                              : "bg-white text-slate-500 shadow-2xs"
                          }`}
                        >
                          <Icon size={14} />
                        </span>

                        <div className="min-w-0">
                          <p
                            className={`text-xs font-bold ${
                              active ? "text-indigo-900" : "text-slate-800"
                            }`}
                          >
                            {amritStaticT(item.label)}
                          </p>
                          <p className="mt-0.5 truncate text-[10px] text-slate-500">
                            {item.hint}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Transaction Reference Input */}
              <div>
                <label
                  htmlFor="checkout-utr"
                  className="mb-1 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500"
                >
                  <span>{amritStaticT("UTR / Transaction Reference")}{" "}
                    <span className="text-rose-500">*</span>
                  </span>
                </label>

                <div className="relative">
                  <Hash
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="checkout-utr"
                    type="text"
                    value={reference}
                    onChange={(e) => {
                      setReference(e.target.value);
                      if (error) setError("");
                    }}
                    required
                    maxLength={120}
                    placeholder={amritStaticT("Enter 12-digit UTR or bank transaction ID")}
                    className="h-10 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 pl-9 pr-3 font-mono text-xs text-slate-900 outline-none transition placeholder:font-sans placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 sm:text-sm"
                  />
                </div>

                <p className="mt-1 text-[11px] text-slate-400">
                  Copy the reference number from your UPI or banking app receipt.
                </p>
              </div>

              {/* Error Alert */}
              {error && (
                <div
                  role="alert"
                  className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/90 px-3 py-2.5 text-xs font-medium text-rose-800"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <AlertCircle size={15} className="shrink-0 text-rose-600" />
                    <span>{error}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setError("")}
                    aria-label={amritStaticT("Dismiss error")}
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {/* Verification Notice */}
              <div className="flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/75 px-3 py-2.5 text-[11px] leading-relaxed text-amber-900">
                <ShieldCheck
                  size={15}
                  className="mt-0.5 shrink-0 text-amber-600"
                />
                <p>
                  Payment verification is manual. Do not submit another request
                  while one is already under review.
                </p>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={!payable || saving || !reference.trim()}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
              >
                {saving ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Creating payment request...</span>
                  </>
                ) : (
                  <>
                    <span>Continue to Payment Proof</span>
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
              </fieldset>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
