import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CreditCard,
  CheckCircle2,
  Clock,
  AlertCircle,
  RefreshCw,
  Edit3,
  Trash2,
  UploadCloud,
  ExternalLink,
  Search,
  X,
  Loader2,
  Sparkles,
  Crown,
} from "lucide-react";

import {
  getMyPayments,
  updatePendingPayment,
  deletePendingPayment,
} from "../services/subscriptionService";
import { dateText, money } from "./subscriptionUi";

const STATUS_BADGE = {
  successful: {
    label: "Approved",
    classes: "border-emerald-200/80 bg-emerald-50 text-emerald-700",
    dot: "bg-emerald-500",
  },
  active: {
    label: "Active",
    classes: "border-emerald-200/80 bg-emerald-50 text-emerald-700",
    dot: "bg-emerald-500",
  },
  paid: {
    label: "Paid",
    classes: "border-emerald-200/80 bg-emerald-50 text-emerald-700",
    dot: "bg-emerald-500",
  },
  pending: {
    label: "Pending",
    classes: "border-amber-200/80 bg-amber-50 text-amber-700",
    dot: "bg-amber-500",
  },
  rejected: {
    label: "Rejected",
    classes: "border-rose-200/80 bg-rose-50 text-rose-700",
    dot: "bg-rose-500",
  },
  failed: {
    label: "Failed",
    classes: "border-rose-200/80 bg-rose-50 text-rose-700",
    dot: "bg-rose-500",
  },
  refunded: {
    label: "Refunded",
    classes: "border-indigo-200/80 bg-indigo-50 text-indigo-700",
    dot: "bg-indigo-500",
  },
};

function PaymentStatusBadge({ status }) {
  const key = String(status || "pending").toLowerCase();
  const meta = STATUS_BADGE[key] || {
    label: status || "Unknown",
    classes: "border-slate-200 bg-slate-100 text-slate-600",
    dot: "bg-slate-400",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold capitalize sm:text-[11px] ${meta.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      <span>{meta.label}</span>
    </span>
  );
}

const FILTER_TABS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "successful", label: "Approved" },
  { id: "rejected", label: "Rejected" },
];

export default function SubscriptionHistoryPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [payments, setPayments] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Edit / Delete state for pending rows
  const [editingPayment, setEditingPayment] = useState(null);
  const [editRef, setEditRef] = useState("");
  const [editMethod, setEditMethod] = useState("upi");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getMyPayments();
      const rows = result?.data ?? result ?? [];
      setPayments(Array.isArray(rows) ? rows : []);
    } catch (err) {
      setError(err?.message || "Unable to load subscription history.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const metrics = useMemo(() => {
    return payments.reduce(
      (acc, p) => {
        const st = String(p.payment_status || "").toLowerCase();
        const amt = Number(p.amount) || 0;
        acc.total += 1;

        if (["successful", "paid", "approved", "active"].includes(st)) {
          acc.approved += 1;
          acc.paidTotal += amt;
        } else if (st === "pending") {
          acc.pending += 1;
        } else if (["rejected", "failed"].includes(st)) {
          acc.rejected += 1;
        }

        return acc;
      },
      { total: 0, approved: 0, pending: 0, rejected: 0, paidTotal: 0 }
    );
  }, [payments]);

  const filteredPayments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return payments.filter((p) => {
      const st = String(p.payment_status || "").toLowerCase();

      if (statusFilter !== "all") {
        if (statusFilter === "successful") {
          if (!["successful", "paid", "approved", "active"].includes(st)) {
            return false;
          }
        } else if (statusFilter === "rejected") {
          if (!["rejected", "failed"].includes(st)) {
            return false;
          }
        } else if (st !== statusFilter) {
          return false;
        }
      }

      if (!query) return true;

      return [
        p.reference_no,
        p.plan_name,
        p.subscription_plans?.name,
        p.payment_method,
        p.id,
      ].some((val) => String(val ?? "").toLowerCase().includes(query));
    });
  }, [payments, statusFilter, search]);

  const openEditModal = (payment) => {
    setError("");
    setSuccess("");
    setEditingPayment(payment);
    setEditRef(payment.reference_no || "");
    setEditMethod(payment.payment_method || "upi");
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    if (!editingPayment || savingEdit) return;

    if (!editRef.trim()) {
      setError("Please enter a valid UTR or transaction reference.");
      return;
    }

    setSavingEdit(true);
    setError("");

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

      setSuccess("Pending payment details updated.");
      setEditingPayment(null);
    } catch (err) {
      setError(err?.message || "Unable to update pending payment.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeletePending = async (payment) => {
    if (deletingId) return;

    const confirmed = window.confirm(
      "Delete this pending payment request? You can submit a new request afterwards."
    );
    if (!confirmed) return;

    setDeletingId(payment.id);
    setError("");
    setSuccess("");

    try {
      await deletePendingPayment(payment.id);

      setPayments((prev) => prev.filter((item) => item.id !== payment.id));
      setSuccess("Pending payment request deleted.");
    } catch (err) {
      setError(err?.message || "Unable to delete pending payment.");
    } finally {
      setDeletingId("");
    }
  };

  return (
    <main className="min-h-screen bg-[#faf8f5] text-slate-900">
      <div className="mx-auto w-full max-w-5xl space-y-3.5 px-3 pb-16 pt-3.5 sm:space-y-4 sm:px-6 sm:pt-5">
        {/* Compact Page Header */}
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
              <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">{amritStaticT("Subscription History")}</h1>
              <p className="text-[11px] text-slate-500">
                Payment records, UTR references, and verification status
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/subscriptions"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
            >
              <Crown size={14} />
              <span>View Plans</span>
            </Link>

            <button
              type="button"
              onClick={loadPayments}
              disabled={loading}
              aria-label={amritStaticT("Refresh history")}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                className={loading ? "animate-spin text-indigo-600" : ""}
              />
            </button>
          </div>
        </header>

        {/* Compact 3-Card Summary Row (With Dark Slate Highlight Card) */}
        <section className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
          {/* Dark Slate Highlight Card */}
          <article className="flex items-start justify-between rounded-2xl bg-[#161822] p-3 text-white shadow-sm sm:p-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Total Paid")}</p>
              <p className="mt-1 truncate text-base font-extrabold tabular-nums text-amber-400 sm:text-xl">
                {loading ? "—" : money(metrics.paidTotal)}
              </p>
              <p className="mt-0.5 hidden text-[11px] text-slate-400 sm:block">
                {metrics.approved} approved{" "}
                {metrics.approved === 1 ? "payment" : amritStaticT("payments")}
              </p>
            </div>
            <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-indigo-300 sm:flex">
              <CreditCard size={15} />
            </span>
          </article>

          {/* Pending Requests */}
          <article className="flex items-start justify-between rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs sm:p-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Pending")}</p>
              <p className="mt-1 text-base font-extrabold tabular-nums text-amber-600 sm:text-xl">
                {loading ? "—" : metrics.pending}
              </p>
              <p className="mt-0.5 hidden text-[11px] text-slate-400 sm:block">
                Awaiting verification
              </p>
            </div>
            <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 sm:flex">
              <Clock size={15} />
            </span>
          </article>

          {/* Total Records */}
          <article className="flex items-start justify-between rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs sm:p-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Total Records
              </p>
              <p className="mt-1 text-base font-extrabold tabular-nums text-slate-900 sm:text-xl">
                {loading ? "—" : metrics.total}
              </p>
              <p className="mt-0.5 hidden text-[11px] text-slate-400 sm:block">
                All billing entries
              </p>
            </div>
            <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 sm:flex">
              <CheckCircle2 size={15} />
            </span>
          </article>
        </section>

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

        {/* Main History Card */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
          {/* Single-Row Filter Pills + Search */}
          <div className="flex flex-col gap-2.5 border-b border-slate-100 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {FILTER_TABS.map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`h-8 shrink-0 rounded-xl px-3 text-xs font-semibold transition ${
                      active
                        ? "bg-indigo-600 text-white shadow-2xs"
                        : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {amritStaticT(tab.label)}
                  </button>
                );
              })}
            </div>

            <div className="relative min-w-0 sm:w-56">
              <Search
                size={13}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={amritStaticT("Search UTR or plan...")}
                aria-label={amritStaticT("Search payment history")}
                className="h-8 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 pl-8 pr-7 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label={amritStaticT("Clear search")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {/* Loading Skeleton */}
          {loading && (
            <div className="space-y-2.5 p-4">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-14 animate-pulse rounded-xl bg-[#faf8f5]"
                />
              ))}
            </div>
          )}

          {/* Empty State */}
          {!loading && filteredPayments.length === 0 && (
            <div className="px-4 py-12 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#faf8f5] text-slate-400">
                <CreditCard size={20} />
              </div>

              <h2 className="mt-3 text-sm font-bold text-slate-900">
                {payments.length === 0
                  ? amritStaticT("No subscription payments yet")
                  : amritStaticT("No matching payment records")}
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                {payments.length === 0
                  ? "Your subscription payment history will appear here."
                  : "Try clearing your search or switching status tabs."}
              </p>

              {payments.length === 0 ? (
                <Link
                  to="/subscriptions"
                  className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-2xs hover:bg-indigo-700"
                >
                  <span>Explore Plans</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("all");
                    setSearch("");
                  }}
                  className="mt-3 text-xs font-semibold text-indigo-600 hover:underline"
                >{amritStaticT("Reset filters")}</button>
              )}
            </div>
          )}

          {/* Mobile Compact Cards */}
          {!loading && filteredPayments.length > 0 && (
            <ResponsiveOnly at="md" wide={false}>{()=>(<div data-jv-motion-list="true" className="divide-y divide-slate-100 md:hidden">
              {filteredPayments.map((payment) => {
                const isPending =
                  String(payment.payment_status || "").toLowerCase() ===
                  "pending";

                return (
                  <article key={payment.id} className="space-y-2.5 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-xs font-bold text-slate-900">
                            {payment.subscription_plans?.name ||
                              payment.plan_name ||
                              "Subscription"}
                          </p>
                          <PaymentStatusBadge status={payment.payment_status} />
                        </div>

                        <p className="mt-1 text-[11px] text-slate-500">
                          {dateText(payment.created_at)} ·{" "}
                          <span className="capitalize">
                            {payment.billing_cycle || "—"}
                          </span>
                        </p>
                      </div>

                      <p className="shrink-0 text-sm font-extrabold tabular-nums text-slate-900">
                        {money(payment.amount)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#faf8f5]/80 px-2.5 py-1.5 text-[11px]">
                      <span className="truncate font-mono text-slate-600">{amritStaticT("Ref:") + " "}{payment.reference_no || "—"}
                      </span>
                      <span className="shrink-0 capitalize text-slate-400">
                        {String(payment.payment_method || "—").replaceAll(
                          "_",
                          " "
                        )}
                      </span>
                    </div>

                    {/* Row Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <Link
                        to={`/subscription/payment-status?paymentId=${encodeURIComponent(
                          payment.id
                        )}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        <span>{amritStaticT("View details")}</span>
                        <ExternalLink size={12} />
                      </Link>

                      {isPending && (
                        <div className="flex items-center gap-1.5">
                          <Link
                            to={`/subscription/payment-submission?paymentId=${encodeURIComponent(
                              payment.id
                            )}`}
                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-700"
                          >
                            <UploadCloud size={11} />
                            <span>{amritStaticT("Proof")}</span>
                          </Link>

                          <button
                            type="button"
                            onClick={() => openEditModal(payment)}
                            className="inline-flex h-7 items-center gap-1 rounded-lg bg-indigo-600 px-2.5 text-[11px] font-semibold text-white"
                          >
                            <Edit3 size={11} />
                            <span>{amritStaticT("Edit")}</span>
                          </button>

                          <button
                            type="button"
                            disabled={deletingId === payment.id}
                            onClick={() => handleDeletePending(payment)}
                            aria-label={amritStaticT("Delete pending payment")}
                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 text-[11px] font-semibold text-rose-700 disabled:opacity-50"
                          >
                            {deletingId === payment.id ? (
                              <Loader2 size={11} className="animate-spin" />
                            ) : (
                              <Trash2 size={11} />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>)}</ResponsiveOnly>
          )}

          {/* Desktop Table */}
          {!loading && filteredPayments.length > 0 && (
            <ResponsiveOnly at="md" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="border-b border-slate-100 bg-[#faf8f5]/80 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">{amritStaticT("Date")}</th>
                    <th className="px-4 py-3">{amritStaticT("UTR / Reference")}</th>
                    <th className="px-4 py-3">{amritStaticT("Method")}</th>
                    <th className="px-4 py-3">{amritStaticT("Cycle")}</th>
                    <th className="px-4 py-3 text-right">{amritStaticT("Amount")}</th>
                    <th className="px-4 py-3">{amritStaticT("Status")}</th>
                    <th className="px-4 py-3 text-right">{amritStaticT("Actions")}</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredPayments.map((payment) => {
                    const isPending =
                      String(payment.payment_status || "").toLowerCase() ===
                      "pending";

                    return (
                      <tr
                        key={payment.id}
                        className="transition hover:bg-[#faf8f5]/60"
                      >
                        <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-700">
                          {dateText(payment.created_at)}
                        </td>

                        <td className="max-w-[170px] truncate px-4 py-3 font-mono text-[11px] font-semibold text-slate-800">
                          {payment.reference_no || "—"}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 capitalize text-slate-600">
                          {String(payment.payment_method || "—").replaceAll(
                            "_",
                            " "
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 capitalize text-slate-600">
                          {payment.billing_cycle || "—"}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right font-extrabold tabular-nums text-slate-900">
                          {money(payment.amount)}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
                          <PaymentStatusBadge status={payment.payment_status} />
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {isPending && (
                              <>
                                <Link
                                  to={`/subscription/payment-submission?paymentId=${encodeURIComponent(
                                    payment.id
                                  )}`}
                                  title="Upload or replace payment proof"
                                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50"
                                >
                                  <UploadCloud size={12} />
                                  <span>{amritStaticT("Proof")}</span>
                                </Link>

                                <button
                                  type="button"
                                  onClick={() => openEditModal(payment)}
                                  title={amritStaticT("Edit UTR or payment method")}
                                  className="inline-flex h-7 items-center gap-1 rounded-lg bg-indigo-600 px-2.5 text-[11px] font-semibold text-white transition hover:bg-indigo-700"
                                >
                                  <Edit3 size={12} />
                                  <span>{amritStaticT("Edit")}</span>
                                </button>

                                <button
                                  type="button"
                                  disabled={deletingId === payment.id}
                                  onClick={() => handleDeletePending(payment)}
                                  title={amritStaticT("Delete pending payment")}
                                  aria-label={amritStaticT("Delete pending payment")}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                                >
                                  {deletingId === payment.id ? (
                                    <Loader2
                                      size={12}
                                      className="animate-spin"
                                    />
                                  ) : (
                                    <Trash2 size={12} />
                                  )}
                                </button>
                              </>
                            )}

                            <Link
                              to={`/subscription/payment-status?paymentId=${encodeURIComponent(
                                payment.id
                              )}`}
                              className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-indigo-600 transition hover:bg-indigo-50"
                            >
                              <span>{amritStaticT("Details")}</span>
                              <ExternalLink size={11} />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>)}</ResponsiveOnly>
          )}
        </section>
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
            aria-labelledby="history-edit-pending-title"
            className="w-full max-w-md overflow-hidden rounded-t-3xl border border-slate-200/80 bg-[#faf8f5] shadow-2xl sm:rounded-2xl"
          >
            <header className="flex items-center justify-between bg-[#161822] px-4 py-3 text-white sm:px-5">
              <div className="flex items-center gap-2">
                <Sparkles size={15} className="text-amber-400" />
                <h3
                  id="history-edit-pending-title"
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
                    htmlFor="history-edit-utr"
                    className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500"
                  >{amritStaticT("UTR / Transaction Reference")}</label>
                  <input
                    id="history-edit-utr"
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
