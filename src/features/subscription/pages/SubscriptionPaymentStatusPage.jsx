import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  RefreshCw,
  Receipt,
  CreditCard,
  Copy,
  Check,
  RotateCcw,
  Crown,
  Edit3,
  Trash2,
  UploadCloud,
  X,
  Loader2,
  Sparkles,
} from "lucide-react";

import {
  getPaymentById,
  updatePendingPayment,
  deletePendingPayment,
} from "../services/subscriptionService";
import { dateText, money } from "./subscriptionUi";

const STATUS_META = {
  pending: {
    label: "Under Review",
    badge: "border-amber-400/30 bg-amber-500/15 text-amber-300",
    dot: "bg-amber-400",
    icon: Clock,
    step: 2,
    banner: {
      classes: "border-amber-200/80 bg-amber-50/85 text-amber-900",
      iconColor: "text-amber-600",
      title: "Verification in progress",
      text: "Your payment proof has been submitted. Our admin team will verify the transaction before activating your plan.",
    },
  },
  successful: {
    label: "Approved & Paid",
    badge: "border-emerald-400/30 bg-emerald-500/15 text-emerald-300",
    dot: "bg-emerald-400",
    icon: CheckCircle2,
    step: 3,
    banner: {
      classes: "border-emerald-200/80 bg-emerald-50/85 text-emerald-900",
      iconColor: "text-emerald-600",
      title: "Payment approved",
      text: "Your payment has been verified. Your subscription is now active or queued according to your current plan validity.",
    },
  },
  rejected: {
    label: "Rejected",
    badge: "border-rose-400/30 bg-rose-500/15 text-rose-300",
    dot: "bg-rose-400",
    icon: XCircle,
    step: 2,
    banner: {
      classes: "border-rose-200/80 bg-rose-50/85 text-rose-900",
      iconColor: "text-rose-600",
      title: "Payment rejected by admin",
      text: "Please review the rejection reason below and submit a valid payment proof or choose another plan.",
    },
  },
  failed: {
    label: "Failed",
    badge: "border-rose-400/30 bg-rose-500/15 text-rose-300",
    dot: "bg-rose-400",
    icon: AlertCircle,
    step: 1,
    banner: {
      classes: "border-rose-200/80 bg-rose-50/85 text-rose-900",
      iconColor: "text-rose-600",
      title: "Payment failed",
      text: "This payment was marked as failed. Please contact support or initiate a new checkout.",
    },
  },
  refunded: {
    label: "Refunded",
    badge: "border-indigo-400/30 bg-indigo-500/15 text-indigo-300",
    dot: "bg-indigo-400",
    icon: RotateCcw,
    step: 3,
    banner: {
      classes: "border-indigo-200/80 bg-indigo-50/75 text-indigo-900",
      iconColor: "text-indigo-600",
      title: "Payment refunded",
      text: "This transaction has been marked as refunded.",
    },
  },
};

export default function SubscriptionPaymentStatusPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const paymentId = params.get("paymentId");

  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [copied, setCopied] = useState(false);

  // Edit / Delete pending states
  const [editOpen, setEditOpen] = useState(false);
  const [editRef, setEditRef] = useState("");
  const [editMethod, setEditMethod] = useState("upi");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadPayment = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      if (!paymentId) {
        throw new Error("Payment ID is missing.");
      }

      const result = await getPaymentById(paymentId);

      if (!result) {
        throw new Error("Payment record not found.");
      }

      setPayment(result);
    } catch (err) {
      setError(err?.message || "Unable to load payment status.");
    } finally {
      setLoading(false);
    }
  }, [paymentId]);

  useEffect(() => {
    loadPayment();
  }, [loadPayment]);

  const handleCopyId = async () => {
    if (!payment?.id) return;
    try {
      await navigator.clipboard.writeText(String(payment.id));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const openEditModal = () => {
    if (!payment) return;
    setError("");
    setSuccess("");
    setEditRef(payment.reference_no || "");
    setEditMethod(payment.payment_method || "upi");
    setEditOpen(true);
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    if (!payment || savingEdit) return;

    if (!editRef.trim()) {
      setError("Please enter a valid UTR or transaction reference.");
      return;
    }

    setSavingEdit(true);
    setError("");

    try {
      await updatePendingPayment(payment.id, {
        paymentMethod: editMethod,
        referenceNo: editRef.trim(),
      });

      setPayment((prev) =>
        prev
          ? {
              ...prev,
              reference_no: editRef.trim(),
              payment_method: editMethod,
              updated_at: new Date().toISOString(),
            }
          : prev
      );
      setSuccess("Pending payment details updated.");
      setEditOpen(false);
    } catch (err) {
      setError(err?.message || "Unable to update pending payment.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeletePending = async () => {
    if (!payment || deleting) return;

    const confirmed = window.confirm(
      "Delete this pending payment request? You can choose a plan again afterwards."
    );
    if (!confirmed) return;

    setDeleting(true);
    setError("");

    try {
      await deletePendingPayment(payment.id);
      navigate("/subscription/upgrade", { replace: true });
    } catch (err) {
      setError(err?.message || "Unable to delete pending payment.");
      setDeleting(false);
    }
  };

  const rawStatus = String(payment?.payment_status || "pending").toLowerCase();
  const isPending = rawStatus === "pending";

  const meta = STATUS_META[rawStatus] || {
    label: payment?.payment_status || "Status",
    badge: "border-white/20 bg-white/10 text-slate-200",
    dot: "bg-slate-300",
    icon: Clock,
    step: 1,
    banner: null,
  };

  const StatusIcon = meta.icon;

  return (
    <main className="min-h-screen bg-[#faf8f5] text-slate-900">
      <div className="mx-auto w-full max-w-2xl space-y-3.5 px-3 pb-16 pt-3.5 sm:space-y-4 sm:px-6 sm:pt-5">
        {/* Compact Top Header */}
        <header className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <Link
              to="/subscription/history"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-indigo-600 shadow-2xs transition hover:bg-indigo-50/50"
            >
              <ArrowLeft size={14} />
              <span>{amritStaticT("History")}</span>
            </Link>

            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">{amritStaticT("Payment Status")}</h1>
              <p className="text-[11px] text-slate-500">
                Verification progress & transaction receipt
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadPayment}
            disabled={loading}
            aria-label={amritStaticT("Refresh payment status")}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={loading ? "animate-spin text-indigo-600" : ""}
            />
            <span className="hidden sm:inline">{amritStaticT("Refresh")}</span>
          </button>
        </header>

        {/* Success Toast Banner */}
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

        {/* Loading State */}
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white py-14 text-center shadow-2xs">
            <RefreshCw size={22} className="animate-spin text-indigo-600" />
            <p className="text-xs font-semibold text-slate-600">{amritStaticT("Loading payment status...")}</p>
          </div>
        ) : error && !payment ? (
          /* Error Card */
          <div
            role="alert"
            className="space-y-3 rounded-2xl border border-rose-200 bg-white p-5 shadow-2xs"
          >
            <div className="flex items-start gap-2.5 text-xs text-rose-700">
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-rose-600" />
              <p className="font-medium">{error}</p>
            </div>

            <button
              type="button"
              onClick={loadPayment}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
            >
              <RefreshCw size={13} />
              <span>{amritStaticT("Try again")}</span>
            </button>
          </div>
        ) : payment ? (
          <>
            {/* Inline Error (e.g. failed edit/delete) */}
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

            {/* Dark Slate (#161822) Receipt Summary Card */}
            <section className="relative overflow-hidden rounded-2xl bg-[#161822] p-4 text-white shadow-sm sm:p-5">
              <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-indigo-500/15 blur-2xl" />

              <div className="relative flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Transaction Amount
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold tabular-nums text-amber-400 sm:text-3xl">
                    {money(payment.amount)}
                  </h2>
                  <p className="mt-0.5 text-xs capitalize text-slate-400">
                    {payment.billing_cycle || "Subscription"} billing ·{" "}
                    {String(payment.payment_method || "Online").replaceAll(
                      "_",
                      " "
                    )}
                  </p>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${meta.badge}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                  <span>{meta.label}</span>
                </span>
              </div>

              {/* Compact 3-Step Progress Tracker */}
              <div className="relative mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3.5 text-[10px] font-semibold">
                {[
                  { num: 1, label: "Submitted" },
                  { num: 2, label: "Admin Review" },
                  { num: 3, label: "Plan Active" },
                ].map((s) => {
                  const done = meta.step >= s.num && rawStatus !== "failed";
                  return (
                    <div
                      key={s.num}
                      className="flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5"
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-extrabold ${
                          done
                            ? "bg-indigo-500 text-white"
                            : "bg-white/10 text-slate-400"
                        }`}
                      >
                        {s.num}
                      </span>
                      <span
                        className={`truncate ${
                          done ? "text-white" : "text-slate-400"
                        }`}
                      >
                        {amritStaticT(s.label)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Status Callout Banner */}
            {meta.banner && (
              <div
                className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs ${meta.banner.classes}`}
              >
                <StatusIcon
                  size={16}
                  className={`mt-0.5 shrink-0 ${meta.banner.iconColor}`}
                />
                <div className="min-w-0">
                  <p className="font-bold">{meta.banner.title}</p>
                  <p className="mt-0.5 leading-relaxed opacity-90">
                    {meta.banner.text}
                  </p>
                </div>
              </div>
            )}

            {/* Pending Payment Quick Controls (Edit / Re-upload Proof / Delete) */}
            {isPending && (
              <section className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-3 shadow-2xs sm:px-4">
                <p className="text-xs font-bold text-slate-800">
                  Manage Pending Request
                </p>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    to={`/subscription/payment-submission?paymentId=${encodeURIComponent(
                      payment.id
                    )}`}
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200/90 bg-[#faf8f5] px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-600"
                  >
                    <UploadCloud size={13} />
                    <span>{amritStaticT("Proof")}</span>
                  </Link>

                  <button
                    type="button"
                    onClick={openEditModal}
                    className="inline-flex h-8 items-center gap-1 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
                  >
                    <Edit3 size={13} />
                    <span>{amritStaticT("Edit")}</span>
                  </button>

                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDeletePending}
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                  >
                    {deleting ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Trash2 size={13} />
                    )}
                    <span>{amritStaticT("Delete")}</span>
                  </button>
                </div>
              </section>
            )}

            {/* Admin Rejection Reason (When Rejected) */}
            {rawStatus === "rejected" && (
              <div className="rounded-2xl border border-rose-200 bg-white p-3.5 shadow-2xs sm:p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-rose-600">
                  Admin Rejection Reason
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700 sm:text-sm">
                  {payment.rejection_reason ||
                    "No rejection reason was provided. Please contact support."}
                </p>
              </div>
            )}

            {/* Transaction Receipt Details Card */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-5">
              <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Receipt size={14} />
                  </span>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Transaction Details")}</h3>
                </div>

                <button
                  type="button"
                  onClick={handleCopyId}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#faf8f5] px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-600"
                >
                  {copied ? (
                    <>
                      <Check size={12} className="text-emerald-600" />
                      <span>Copied ID</span>
                    </>
                  ) : (
                    <>
                      <Copy size={12} />
                      <span>Copy ID</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-100 bg-[#faf8f5]/80 p-3 text-xs sm:gap-3.5 sm:p-3.5">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("UTR / Reference")}</p>
                  <p className="mt-0.5 break-all font-bold text-slate-900">
                    {payment.reference_no || "—"}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Submitted On
                  </p>
                  <p className="mt-0.5 font-bold text-slate-900">
                    {dateText(payment.created_at)}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Payment Method")}</p>
                  <p className="mt-0.5 font-bold capitalize text-slate-900">
                    {String(payment.payment_method || "—").replaceAll("_", " ")}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Billing Cycle")}</p>
                  <p className="mt-0.5 font-bold capitalize text-slate-900">
                    {payment.billing_cycle || "—"}
                  </p>
                </div>

                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Payment ID")}</p>
                  <p className="mt-0.5 truncate font-mono text-[11px] font-semibold text-slate-700">
                    {payment.id}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Last Updated")}</p>
                  <p className="mt-0.5 font-bold text-slate-900">
                    {dateText(payment.updated_at)}
                  </p>
                </div>
              </div>
            </section>

            {/* Footer Action Buttons */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Link
                to="/subscription/history"
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700"
              >
                <CreditCard size={14} />
                <span>{amritStaticT("Payment History")}</span>
              </Link>

              <Link
                to="/subscription/my-plan"
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-4 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
              >
                <Crown size={14} className="text-indigo-600" />
                <span>{amritStaticT("My Subscription")}</span>
              </Link>

              {rawStatus === "rejected" && (
                <Link
                  to="/subscription/upgrade"
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                >
                  <span>Choose Another Plan</span>
                </Link>
              )}
            </div>
          </>
        ) : null}
      </div>

      {/* Edit Pending Payment Modal */}
      {editOpen && payment && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-[#161822]/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !savingEdit) {
              setEditOpen(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="status-edit-pending-title"
            className="w-full max-w-md overflow-hidden rounded-t-3xl border border-slate-200/80 bg-[#faf8f5] shadow-2xl sm:rounded-2xl"
          >
            <header className="flex items-center justify-between bg-[#161822] px-4 py-3 text-white sm:px-5">
              <div className="flex items-center gap-2">
                <Sparkles size={15} className="text-amber-400" />
                <h3
                  id="status-edit-pending-title"
                  className="text-xs font-bold uppercase tracking-wider sm:text-sm"
                >{amritStaticT("Edit Pending Payment")}</h3>
              </div>

              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditOpen(false)}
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
                    htmlFor="status-edit-utr"
                    className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500"
                  >{amritStaticT("UTR / Transaction Reference")}</label>
                  <input
                    id="status-edit-utr"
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
                  onClick={() => setEditOpen(false)}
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
