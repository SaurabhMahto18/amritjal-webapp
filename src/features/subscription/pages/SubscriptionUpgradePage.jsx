import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Crown,
  Edit3,
  Trash2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Receipt,
  Sparkles,
  X,
  Loader2,
  UploadCloud,
} from "lucide-react";

import {
  getActivePlans,
  getMyPayments,
  getMySubscription,
  updatePendingPayment,
  deletePendingPayment,
} from "../services/subscriptionService";
import { dateText, money } from "./subscriptionUi";
import { catalogPrice, catalogCapacity, catalogCanChoose } from "../services/subscriptionCatalog.js";

export default function SubscriptionUpgradePage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [pendingPayments, setPendingPayments] = useState([]);
  const [cycle, setCycle] = useState("monthly");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Edit / Delete state for pending payments
  const [editingPayment, setEditingPayment] = useState(null);
  const [editRef, setEditRef] = useState("");
  const [editMethod, setEditMethod] = useState("upi");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setPlans([]);
    setError("");

    try {
      const [plansRes, subRes, paymentsRes] = await Promise.allSettled([
        getActivePlans(),
        getMySubscription(),
        getMyPayments(),
      ]);

      if (plansRes.status === "fulfilled") {
        setPlans(Array.isArray(plansRes.value) ? plansRes.value : []);
      } else {
        throw plansRes.reason || new Error("Unable to load plans.");
      }

      if (subRes.status === "fulfilled") {
        const subData = subRes.value?.data ?? subRes.value ?? null;
        setSubscription(Array.isArray(subData) ? subData[0] || null : subData);
      }

      if (paymentsRes.status === "fulfilled") {
        const payList = paymentsRes.value?.data ?? paymentsRes.value ?? [];
        const list = Array.isArray(payList) ? payList : [];
        setPendingPayments(
          list.filter(
            (p) => String(p.payment_status || "").toLowerCase() === "pending"
          )
        );
      }
    } catch (err) {
      setError(err?.message || "Unable to load subscription plans.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Open Edit Modal for Pending Payment
  const openEditModal = (payment) => {
    setError("");
    setSuccess("");
    setEditingPayment(payment);
    setEditRef(payment.reference_no || "");
    setEditMethod(payment.payment_method || "upi");
  };

  // Save Edited Pending Payment via Service
  const handleSaveEdit = async (event) => {
    event.preventDefault();
    if (!editingPayment || savingEdit) return;

    if (!editRef.trim()) {
      setError("Please enter a valid UTR / transaction reference.");
      return;
    }

    setSavingEdit(true);
    setError("");

    try {
      await updatePendingPayment(editingPayment.id, {
        paymentMethod: editMethod,
        referenceNo: editRef.trim(),
      });

      setPendingPayments((prev) =>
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

      setSuccess("Pending payment details updated successfully.");
      setEditingPayment(null);
    } catch (err) {
      setError(
        err?.message || "Unable to update pending payment details."
      );
    } finally {
      setSavingEdit(false);
    }
  };

  // Delete Pending Payment Request via Service
  const handleDeletePending = async (payment) => {
    if (deletingId) return;

    const confirmed = window.confirm(
      "Delete this pending payment request? You can submit a new plan request afterwards."
    );
    if (!confirmed) return;

    setDeletingId(payment.id);
    setError("");
    setSuccess("");

    try {
      await deletePendingPayment(payment.id);

      setPendingPayments((prev) =>
        prev.filter((item) => item.id !== payment.id)
      );
      setSuccess("Pending payment request deleted.");
    } catch (err) {
      setError(
        err?.message || "Unable to delete pending payment request."
      );
    } finally {
      setDeletingId("");
    }
  };

  const handleChoosePlan = (plan) => {
    if (!catalogCanChoose(plan, cycle)) return;
    if (plan.is_custom) {
      navigate("/contact");
      return;
    }

    navigate(
      `/subscription/checkout?plan=${encodeURIComponent(
        plan.code
      )}&cycle=${cycle}`
    );
  };

  const sortedPlans = useMemo(
    () =>
      [...plans].sort((a, b) => {
        if (a.is_custom) return 1;
        if (b.is_custom) return -1;
        return Number(a.price_monthly || 0) - Number(b.price_monthly || 0);
      }),
    [plans]
  );

  const currentPlanCode = subscription?.subscription_plans?.code || "";

  return (
    <main className="min-h-screen bg-[#faf8f5] text-slate-900">
      <div className="mx-auto w-full max-w-6xl space-y-4 px-3 pb-16 pt-3.5 sm:space-y-5 sm:px-6 sm:pt-5">
        {/* Compact Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <Link
              to="/subscription/my-plan"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-indigo-600 shadow-2xs transition hover:bg-indigo-50/50"
            >
              <ArrowLeft size={14} />
              <span>My Plan</span>
            </Link>

            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">{amritStaticT("Upgrade or Renew")}</h1>
              <p className="text-[11px] text-slate-500">
                Compare plans or manage pending payment requests
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/subscription/history"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
            >
              <Receipt size={14} />
              <span>{amritStaticT("History")}</span>
            </Link>

            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              aria-label={amritStaticT("Refresh plans")}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                className={loading ? "animate-spin text-indigo-600" : ""}
              />
            </button>
          </div>
        </header>

        {/* Alerts */}
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-800"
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

        {success && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
          >
            <div className="flex min-w-0 items-center gap-2">
              <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
              <span>{success}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccess("")}
              aria-label={amritStaticT("Dismiss message")}
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Dark Slate (#161822) Pending Payment Management Card */}
        {pendingPayments.length > 0 && (
          <section className="space-y-2.5 rounded-2xl bg-[#161822] p-4 text-white shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/15 text-amber-400">
                  <Clock size={16} />
                </span>
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-amber-400">{amritStaticT("Pending Payment Request (")}{pendingPayments.length})
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Edit UTR/method, re-upload proof, or delete before starting a
                    new request
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              {pendingPayments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-3 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-white sm:text-sm">
                        {payment.subscription_plans?.name ||
                          payment.plan_name ||
                          "Subscription Plan"}
                      </span>
                      <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                        {money(payment.amount)} ·{" "}
                        {payment.billing_cycle || "monthly"}
                      </span>
                    </div>

                    <p className="mt-1 truncate text-[11px] text-slate-400">
                      UTR:{" "}
                      <strong className="font-mono text-slate-200">
                        {payment.reference_no || "—"}
                      </strong>{" "}
                      · Method:{" "}
                      <span className="capitalize text-slate-300">
                        {String(payment.payment_method || "—").replaceAll(
                          "_",
                          " "
                        )}
                      </span>{" "}
                      · {dateText(payment.created_at)}
                    </p>
                  </div>

                  {/* Edit / Upload Proof / Delete Controls */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      to={`/subscription/payment-submission?paymentId=${encodeURIComponent(
                        payment.id
                      )}`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-white/10 px-2.5 text-[11px] font-semibold text-indigo-300 transition hover:bg-white/20"
                    >
                      <UploadCloud size={12} />
                      <span>{amritStaticT("Proof")}</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => openEditModal(payment)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-indigo-600 px-2.5 text-[11px] font-semibold text-white transition hover:bg-indigo-500"
                    >
                      <Edit3 size={12} />
                      <span>{amritStaticT("Edit")}</span>
                    </button>

                    <button
                      type="button"
                      disabled={deletingId === payment.id}
                      onClick={() => handleDeletePending(payment)}
                      aria-label={amritStaticT("Delete pending payment")}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-400/30 bg-rose-500/15 px-2.5 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/25 disabled:opacity-50"
                    >
                      {deletingId === payment.id ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <Trash2 size={12} />
                      )}
                      <span>{amritStaticT("Delete")}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Billing Cycle Toolbar */}
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:flex-row sm:items-center sm:p-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Crown size={16} />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900">{amritStaticT("Available Subscription Plans")}</h2>
              <p className="text-[11px] text-slate-500">
                Switch between monthly and yearly billing
              </p>
            </div>
          </div>

          <div className="inline-flex self-start rounded-xl border border-slate-200/80 bg-[#faf8f5] p-1 sm:self-center">
            {["monthly", "yearly"].map((value) => {
              const active = cycle === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setCycle(value)}
                  aria-pressed={active}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold capitalize transition ${
                    active
                      ? "bg-indigo-600 text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span>{value}</span>

                </button>
              );
            })}
          </div>
        </section>

        {/* Plans Grid */}
        {loading ? (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-72 animate-pulse rounded-2xl border border-slate-200/80 bg-white"
              />
            ))}
          </div>
        ) : sortedPlans.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-2xs">
            <h2 className="text-sm font-bold text-slate-900">{amritStaticT("No plans available")}</h2>
            <p className="mt-1 text-xs text-slate-500">
              Please try again later.
            </p>
          </div>
        ) : (
          <div className="grid items-stretch gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {sortedPlans.map((plan) => {
              const price = catalogPrice(plan, cycle);
              const capacity = catalogCapacity(plan);
              const canChoose = catalogCanChoose(plan, cycle);
              const popular = plan.code === "growth";
              const isCurrent =
                currentPlanCode === plan.code &&
                String(subscription?.status || "").toLowerCase() === "active";

              return (
                <article
                  key={plan.id || plan.code}
                  className={`relative flex flex-col overflow-hidden rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-5 ${
                    popular
                      ? "border-indigo-500 bg-white ring-2 ring-indigo-500/15"
                      : "border-slate-200/80 bg-white shadow-2xs"
                  }`}
                >
                  {popular && (
                    <span className="absolute right-0 top-0 rounded-bl-xl bg-indigo-600 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-white">{amritStaticT("Most Popular")}</span>
                  )}

                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                          popular
                            ? "bg-indigo-600 text-white"
                            : "bg-[#faf8f5] text-indigo-600 ring-1 ring-slate-200/80"
                        }`}
                      >
                        {plan.name.charAt(0)}
                      </span>

                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-sm font-bold text-slate-900">
                            {plan.name}
                          </h3>
                          {isCurrent && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{amritStaticT("Active")}</span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400">
                          {capacity !== null
                            ? `Up to ${capacity} customers`
                            : amritStaticT(plan.is_custom ? "Custom capacity" : "Customer capacity unavailable")}
                        </p>
                      </div>
                    </div>

                    <p className="mt-2 min-h-[32px] text-[11px] leading-4 text-slate-500">
                      {plan.description ||
                        "Choose the right capacity for your business."}
                    </p>

                    {/* Price Box */}
                    <div className="mt-3 rounded-xl border border-slate-100 bg-[#faf8f5]/85 px-3 py-2.5">
                      {plan.is_custom ? (
                        <p className="text-xl font-extrabold text-slate-900">{amritStaticT("Custom")}</p>
                      ) : (
                        price === null ? <p className="text-xl font-bold">{amritStaticT("Unavailable")}</p> :
                        <div className="flex items-baseline gap-1">
                          <span className="text-2xl font-extrabold tabular-nums text-slate-900">
                            {new Intl.NumberFormat("en-IN", { style:"currency", currency:"INR", maximumFractionDigits:2 }).format(price)}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            /{cycle === "yearly" ? amritStaticT("year") : amritStaticT("month")}
                          </span>
                        </div>
                      )}

                      <p className="mt-0.5 text-[10px] text-slate-400">
                        {plan.is_custom
                          ? "Tailored enterprise pricing"
                          : "Billed per cycle"}
                      </p>
                    </div>

                    {/* Features */}
                    <ul className="mt-3 space-y-1.5">
                      {[
                        capacity !== null
                          ? `Up to ${capacity} active customers`
                          : plan.is_custom ? "Custom customer limit" : "Customer capacity unavailable",
                        "Deliveries, billing & staff ledger",
                        "Monthly PDF & Excel reports",
                      ].map((feat) => (
                        <li
                          key={feat}
                          className="flex items-center gap-2 text-[11px] text-slate-600"
                        >
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                            <Check size={10} strokeWidth={2.5} />
                          </span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleChoosePlan(plan)}
                    disabled={!canChoose}
                    className={`mt-4 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition ${
                      popular
                        ? "bg-indigo-600 text-white shadow-2xs hover:bg-indigo-700"
                        : "border border-slate-200/90 bg-[#faf8f5] text-slate-800 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                    }`}
                  >
                    <span>
                      {plan.is_custom
                        ? amritStaticT("Contact sales")
                        : !canChoose
                        ? amritStaticT("Unavailable")
                        : isCurrent
                        ? "Renew this plan"
                        : "Choose this plan"}
                    </span>
                    <ArrowRight size={13} />
                  </button>
                </article>
              );
            })}
          </div>
        )}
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
            aria-labelledby="edit-pending-title"
            className="w-full max-w-md overflow-hidden rounded-t-3xl border border-slate-200/80 bg-[#faf8f5] shadow-2xl sm:rounded-2xl"
          >
            <header className="flex items-center justify-between bg-[#161822] px-4 py-3 text-white sm:px-5">
              <div className="flex items-center gap-2">
                <Sparkles size={15} className="text-amber-400" />
                <h3
                  id="edit-pending-title"
                  className="text-xs font-bold uppercase tracking-wider sm:text-sm"
                >{amritStaticT("Edit Pending Payment")}</h3>
              </div>

              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditingPayment(null)}
                aria-label={amritStaticT("Close modal")}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-white/20"
              >
                <X size={15} />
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
                    htmlFor="edit-utr-input"
                    className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500"
                  >{amritStaticT("UTR / Transaction Reference")}</label>
                  <input
                    id="edit-utr-input"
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
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-2xs hover:bg-indigo-700 disabled:opacity-50"
                >
                  {savingEdit && <Loader2 size={13} className="animate-spin" />}
                  <span>{amritStaticT("Save Changes")}</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
