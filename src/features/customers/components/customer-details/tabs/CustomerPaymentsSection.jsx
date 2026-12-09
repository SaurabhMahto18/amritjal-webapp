
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Filter,
  ChevronDown,
  RotateCcw,
  CreditCard,
  Plus,
  Search,
  CalendarDays,
  Wallet,
  ArrowDownLeft,
  X,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
  ReceiptText,
  Pencil,
  Trash2,
  Printer,
  Eye,
} from "lucide-react";

import paymentService from "../../../../payments/services/paymentService";

const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "card", label: "Card" },
  { value: "cheque", label: "Cheque" },
  { value: "wallet", label: "Wallet" },
  { value: "other", label: "Other" },
];

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const today = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getPaymentDate = (payment) =>
  payment.date ||
  payment.paymentDate ||
  payment.payment_date ||
  payment.createdAt ||
  payment.created_at;

const getDateKey = (value) => {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getAmount = (payment) =>
  Number(
    payment.amount ??
      payment.payment_amount ??
      payment.paymentAmount ??
      0
  ) || 0;

const getMode = (payment) =>
  payment.method ||
  payment.paymentMethod ||
  payment.payment_method ||
  payment.paymentMode ||
  payment.payment_mode ||
  "other";

const getReference = (payment) =>
  payment.referenceNo ||
  payment.reference_no ||
  payment.referenceNumber ||
  payment.reference_number ||
  "";

const getNotes = (payment) => payment.notes || "";

const modeLabel = (mode) => {
  const method = PAYMENT_METHODS.find(
    (item) => item.value === String(mode).toLowerCase()
  );

  return method?.label || String(mode || "Other");
};

const modeStyle = (mode) => {
  const value = String(mode).toLowerCase();

  if (value.includes("cash")) return "bg-emerald-50 text-emerald-700";
  if (value.includes("upi")) return "bg-violet-50 text-violet-700";
  if (value.includes("bank")) return "bg-blue-50 text-blue-700";
  if (value.includes("card")) return "bg-indigo-50 text-indigo-700";

  return "bg-slate-100 text-slate-600";
};

function SummaryCard({ label, value, icon: Icon, tone }) {
  const tones = {
    teal: "bg-teal-50 text-teal-700",
    blue: "bg-blue-50 text-blue-700",
    violet: "bg-violet-50 text-violet-700",
  };

  return (
    <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 sm:rounded-2xl sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[10px] font-medium text-slate-500 sm:text-xs">
          {label}
        </p>
        <span className={`shrink-0 rounded-lg p-1.5 ${tones[tone]}`}>
          <Icon size={15} />
        </span>
      </div>

      <p className="mt-2 break-words text-sm font-bold text-slate-900 tabular-nums sm:text-xl">
        {value}
      </p>
    </article>
  );
}

function PaymentSkeleton() {
  return (
    <div className="space-y-2 p-3">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-xl border border-slate-100 p-3"
        >
          <div className="h-3 w-24 rounded bg-slate-100" />
          <div className="mt-3 h-4 w-1/2 rounded bg-slate-100" />
          <div className="mt-3 h-8 rounded-lg bg-slate-50" />
        </div>
      ))}
    </div>
  );
}

/* ----------------------------------
   Add / Edit Payment Modal
---------------------------------- */

function PaymentFormModal({
  customer,
  payment,
  saving,
  onClose,
  onSave,
}) {
  const isEditing = Boolean(payment?.id);

  const [form, setForm] = useState({
    amount: payment ? String(getAmount(payment)) : "",
    date: payment ? getDateKey(getPaymentDate(payment)) : today(),
    method: getMode(payment || { method: "cash" }),
    purpose: payment?.purpose || "customer_payment",
    referenceNo: getReference(payment || {}),
    notes: getNotes(payment || {}),
  });

  const [error, setError] = useState("");

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    if (error) setError("");
  };

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const amount = Number(form.amount);

    if (!customer?.id) {
      setError("Customer information is missing.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid payment amount.");
      return;
    }

    if (!form.date) {
      setError("Please select payment date.");
      return;
    }

    if (form.referenceNo.length > 120) {
      setError("Reference number cannot exceed 120 characters.");
      return;
    }

    if (form.notes.length > 500) {
      setError("Notes cannot exceed 500 characters.");
      return;
    }

    try {
      await onSave({
        customerId: customer.id,
        amount,
        date: form.date,
        method: form.method,
        purpose: "customer_payment",
        referenceNo: form.referenceNo.trim(),
        notes: form.notes.trim(),
        eventId: payment?.eventId || null,
      });
    } catch (err) {
      setError(err?.message || "Unable to save payment.");
    }
  }

  const inputClass =
    "min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
      >
        <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {isEditing ? "Edit Customer Payment" : "Add Customer Payment"}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {customer?.name || "Customer"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close payment form"
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </header>

        <form
          id="customer-payment-form"
          onSubmit={handleSubmit}
          className="space-y-4 overflow-y-auto p-4 sm:p-5"
        >
          <div className="rounded-xl border border-teal-100 bg-teal-50/60 p-3">
            <p className="text-[10px] font-medium uppercase tracking-wide text-teal-700">
              Customer
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {customer?.name || "Unknown customer"}
            </p>
            {customer?.phone && (
              <p className="mt-0.5 text-xs text-slate-500">
                {customer.phone}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="customer-payment-amount"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Payment Amount (₹)
            </label>

            <div className="relative">
              <IndianRupee
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                id="customer-payment-amount"
                type="number"
                min="0.01"
                step="0.01"
                required
                autoFocus
                value={form.amount}
                onChange={(event) =>
                  updateField("amount", event.target.value)
                }
                placeholder="Enter amount"
                className={`${inputClass} pl-9 text-base font-semibold`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="customer-payment-date"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Payment Date
              </label>
              <input
                id="customer-payment-date"
                type="date"
                required
                value={form.date}
                onChange={(event) =>
                  updateField("date", event.target.value)
                }
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="customer-payment-method"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Payment Mode
              </label>
              <select
                id="customer-payment-method"
                value={form.method}
                onChange={(event) =>
                  updateField("method", event.target.value)
                }
                className={inputClass}
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method.value} value={method.value}>
                    {method.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="customer-payment-reference"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Reference Number
              <span className="ml-1 font-normal text-slate-400">
                (Optional)
              </span>
            </label>
            <input
              id="customer-payment-reference"
              type="text"
              maxLength={120}
              value={form.referenceNo}
              onChange={(event) =>
                updateField("referenceNo", event.target.value)
              }
              placeholder="UPI / transaction / cheque reference"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="customer-payment-notes"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Notes
              <span className="ml-1 font-normal text-slate-400">
                (Optional)
              </span>
            </label>
            <textarea
              id="customer-payment-notes"
              rows={3}
              maxLength={500}
              value={form.notes}
              onChange={(event) =>
                updateField("notes", event.target.value)
              }
              placeholder="Add payment notes..."
              className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />
            <p className="mt-1 text-right text-[10px] text-slate-400">
              {form.notes.length}/500
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </form>

        <footer className="flex gap-2 border-t border-slate-100 bg-slate-50/70 p-3 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="min-h-10 flex-1 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            form="customer-payment-form"
            disabled={saving}
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 disabled:opacity-60"
          >
            {saving ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : isEditing ? (
              <Pencil size={15} />
            ) : (
              <Plus size={16} />
            )}
            {saving
              ? "Saving..."
              : isEditing
                ? "Update Payment"
                : "Save Payment"}
          </button>
        </footer>
      </section>
    </div>
  );
}

/* ----------------------------------
   Delete Confirmation
---------------------------------- */

function DeletePaymentModal({ payment, deleting, onClose, onConfirm }) {
  if (!payment) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]">
      <section
        role="dialog"
        aria-modal="true"
        className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <Trash2 size={22} />
        </div>

        <h3 className="mt-4 text-center text-base font-bold text-slate-900">
          Delete Payment?
        </h3>

        <p className="mt-2 text-center text-sm leading-6 text-slate-500">
          Are you sure you want to delete this payment of{" "}
          <strong className="text-slate-800">
            {currency(getAmount(payment))}
          </strong>
          ? This action cannot be undone.
        </p>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="min-h-10 flex-1 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            {deleting && <LoaderCircle size={15} className="animate-spin" />}
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </section>
    </div>
  );
}

/* ----------------------------------
   Payment Details
---------------------------------- */

function DetailRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 py-2 last:border-0">
      <dt className="shrink-0 text-xs text-slate-500">{label}</dt>
      <dd className="break-all text-right text-xs font-semibold text-slate-800">
        {value || "—"}
      </dd>
    </div>
  );
}

function PaymentDetailsModal({ payment, onClose, onEdit, onDelete, onPrint }) {
  if (!payment) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4">
      <section
        role="dialog"
        aria-modal="true"
        className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
      >
        <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Payment Details
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {formatDate(getPaymentDate(payment))}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </header>

        <div className="overflow-y-auto p-4">
          <div className="mb-4 rounded-xl bg-emerald-50 p-3">
            <p className="text-xs text-emerald-700">Amount received</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {currency(getAmount(payment))}
            </p>
          </div>

          <dl>
            <DetailRow label="Customer" value={payment.customerName || "—"} />
            <DetailRow label="Payment Date" value={formatDate(getPaymentDate(payment))} />
            <DetailRow label="Payment Mode" value={modeLabel(getMode(payment))} />
            <DetailRow label="Reference No." value={getReference(payment)} />
            <DetailRow label="Payment ID" value={payment.id} />
            <DetailRow label="Notes" value={getNotes(payment)} />
          </dl>
        </div>

        <footer className="grid grid-cols-3 gap-2 border-t border-slate-100 bg-slate-50 p-3">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2 text-xs font-semibold text-teal-700"
          >
            <Pencil size={14} /> Edit
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 text-xs font-semibold text-rose-700"
          >
            <Trash2 size={14} /> Delete
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg bg-teal-700 px-2 text-xs font-semibold text-white"
          >
            <Printer size={14} /> Print
          </button>
        </footer>
      </section>
    </div>
  );
}

/* ----------------------------------
   Main Component
---------------------------------- */

export default function CustomerPaymentsSection({
  customer,
  payments = [],
  loading: externalLoading = false,
  error: externalError = "",
  onAddPayment,
}) {
  const [records, setRecords] = useState(
    Array.isArray(payments) ? payments : []
  );

  const [loading, setLoading] = useState(externalLoading);
  const [error, setError] = useState(externalError);

  const [showFilters, setShowFilters] = useState(false);
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [deletingPayment, setDeletingPayment] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [paymentMode, setPaymentMode] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [printPayment, setPrintPayment] = useState(null);

  const safePayments = Array.isArray(records) ? records : [];

  /* Load payments for this customer */
  const loadPayments = useCallback(async () => {
    if (!customer?.id) {
      setRecords([]);
      return;
    }

    setError("");
    setLoading(true);

    try {
      const result = await paymentService.getCustomerPayments(customer.id);
      setRecords(Array.isArray(result) ? result : []);
    } catch (err) {
      console.error("Unable to load customer payments:", err);
      setError(err?.message || "Unable to load payment records.");
    } finally {
      setLoading(false);
    }
  }, [customer?.id]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  /* Refresh when payment service dispatches update event */
  useEffect(() => {
    const handlePaymentUpdate = () => loadPayments();

    window.addEventListener(
      "amrit-jal-payments-updated",
      handlePaymentUpdate
    );

    return () => {
      window.removeEventListener(
        "amrit-jal-payments-updated",
        handlePaymentUpdate
      );
    };
  }, [loadPayments]);

  const filteredPayments = useMemo(() => {
    return safePayments.filter((payment) => {
      const mode = getMode(payment);
      const date = getDateKey(getPaymentDate(payment));
      const query = search.toLowerCase();

      const matchesSearch =
        !query ||
        String(getReference(payment)).toLowerCase().includes(query) ||
        String(getNotes(payment)).toLowerCase().includes(query) ||
        modeLabel(mode).toLowerCase().includes(query);

      const matchesMode =
        paymentMode === "all" ||
        String(mode).toLowerCase() === paymentMode;

      const matchesFrom = !fromDate || (date && date >= fromDate);
      const matchesTo = !toDate || (date && date <= toDate);

      return matchesSearch && matchesMode && matchesFrom && matchesTo;
    });
  }, [safePayments, search, paymentMode, fromDate, toDate]);

  const totalReceived = safePayments.reduce(
    (total, payment) => total + getAmount(payment),
    0
  );

  const filteredTotal = filteredPayments.reduce(
    (total, payment) => total + getAmount(payment),
    0
  );

  const hasActiveFilters = Boolean(
    search || paymentMode !== "all" || fromDate || toDate
  );

  const resetFilters = () => {
    setSearch("");
    setPaymentMode("all");
    setFromDate("");
    setToDate("");
  };

  async function handleSavePayment(payload) {
    setSaving(true);
    setSuccess("");

    try {
      if (editingPayment?.id) {
        await paymentService.updatePayment(editingPayment.id, payload);
        setSuccess("Payment updated successfully.");
      } else if (typeof onAddPayment === "function") {
        await onAddPayment(payload);
        setSuccess("Payment recorded successfully.");
      } else {
        await paymentService.createPayment(payload);
        setSuccess("Payment recorded successfully.");
      }

      setShowAddPayment(false);
      setEditingPayment(null);
      await loadPayments();
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePayment() {
    if (!deletingPayment?.id) return;

    setDeleting(true);
    setSuccess("");

    try {
      await paymentService.deletePayment(deletingPayment.id);

      setDeletingPayment(null);
      setSelectedPayment(null);
      setSuccess("Payment deleted successfully.");

      await loadPayments();
    } catch (err) {
      setError(err?.message || "Unable to delete payment.");
    } finally {
      setDeleting(false);
    }
  }

  function openEdit(payment) {
    setSelectedPayment(null);
    setEditingPayment(payment);
    setShowAddPayment(true);
  }

  function openPrint(payment) {
    setPrintPayment(payment);
  }

  useEffect(() => {
    if (!printPayment) return;

    const timer = window.setTimeout(() => {
      window.print();
      setPrintPayment(null);
    }, 250);

    return () => window.clearTimeout(timer);
  }, [printPayment]);

  return (
    <div className="min-w-0 space-y-3 pb-20 sm:space-y-4 sm:pb-6">
      <style>
        {`
          @media print {
            body * {
              visibility: hidden !important;
            }
            #customer-payment-print,
            #customer-payment-print * {
              visibility: visible !important;
            }
            #customer-payment-print {
              position: absolute !important;
              inset: 0 !important;
              width: 100% !important;
              padding: 28px !important;
              background: white !important;
              color: black !important;
            }
          }
        `}
      </style>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        <SummaryCard
          label="Total received"
          value={currency(totalReceived)}
          icon={Wallet}
          tone="teal"
        />
        <SummaryCard
          label="Total payments"
          value={safePayments.length}
          icon={CreditCard}
          tone="blue"
        />
        <div className="col-span-2 sm:col-span-1">
          <SummaryCard
            label="Filtered amount"
            value={currency(filteredTotal)}
            icon={ReceiptText}
            tone="violet"
          />
        </div>
      </div>

      {/* Status messages */}
      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 size={15} />
          {success}
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-100 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Search and filters */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white sm:rounded-2xl">
        <div className="flex items-center gap-2 p-3 sm:p-4">
          <div className="relative min-w-0 flex-1">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search reference, notes or mode..."
              aria-label="Search payments"
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:ring-2 focus:ring-teal-50 sm:text-sm"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((value) => !value)}
            aria-expanded={showFilters}
            className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
              showFilters || hasActiveFilters
                ? "border-teal-200 bg-teal-50 text-teal-700"
                : "border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Filter size={14} />
            Filters
            <ChevronDown
              size={14}
              className={`transition-transform ${showFilters ? "rotate-180" : ""}`}
            />
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-2 gap-2.5 border-t border-slate-100 bg-slate-50/70 p-3 sm:grid-cols-4 sm:gap-3">
            <label className="text-[10px] font-medium text-slate-500">
              Payment mode
              <select
                value={paymentMode}
                onChange={(event) => setPaymentMode(event.target.value)}
                className="mt-1 block min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-teal-400"
              >
                <option value="all">All modes</option>
                {PAYMENT_METHODS.map((method) => (
                  <option key={method.value} value={method.value}>
                    {method.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-[10px] font-medium text-slate-500">
              From date
              <input
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) => setFromDate(event.target.value)}
                className="mt-1 block min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-teal-400"
              />
            </label>

            <label className="text-[10px] font-medium text-slate-500">
              To date
              <input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) => setToDate(event.target.value)}
                className="mt-1 block min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-teal-400"
              />
            </label>

            <div className="flex items-end">
              <button
                type="button"
                onClick={resetFilters}
                disabled={!hasActiveFilters}
                className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40"
              >
                <RotateCcw size={13} />
                Reset filters
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Payment history */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white sm:rounded-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-3 sm:px-4">
          <div className="min-w-0">
            <h3 className="text-xs font-semibold text-slate-800 sm:text-sm">
              Payment history
            </h3>
            <p className="mt-0.5 text-[10px] text-slate-400 sm:text-xs">
              {filteredPayments.length} of {safePayments.length} records
            </p>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Received
          </span>
        </div>

        {loading ? (
          <PaymentSkeleton />
        ) : filteredPayments.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
              <CreditCard size={19} />
            </span>
            <p className="mt-2 text-sm font-semibold text-slate-700">
              No payments found
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {hasActiveFilters
                ? "Try changing your search or filters."
                : "Payments received from this customer will appear here."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 text-xs font-semibold text-teal-700"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile payment cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {filteredPayments.map((payment, index) => {
                const mode = getMode(payment);
                const date = getPaymentDate(payment);

                return (
                  <article
                    key={payment.id || `${date}-${index}`}
                    className="flex min-w-0 items-center justify-between gap-2 px-3 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                        <ArrowDownLeft size={17} />
                      </span>

                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 tabular-nums">
                          {currency(getAmount(payment))}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          <CalendarDays size={10} className="mr-1 inline" />
                          {formatDate(date)}
                        </p>
                        {getReference(payment) && (
                          <p className="mt-0.5 truncate text-[10px] text-slate-400">
                            Ref: {getReference(payment)}
                          </p>
                        )}
                        {getNotes(payment) && (
                          <p className="mt-0.5 truncate text-[10px] text-slate-400">
                            {getNotes(payment)}
                          </p>
                        )}
                        <span
                          className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[9px] font-semibold ${modeStyle(mode)}`}
                        >
                          {modeLabel(mode)}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        title="View details"
                        aria-label="View payment details"
                        onClick={() => setSelectedPayment(payment)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        type="button"
                        title="Edit payment"
                        aria-label="Edit payment"
                        onClick={() => openEdit(payment)}
                        className="rounded-lg p-2 text-teal-700 hover:bg-teal-50"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        title="Delete payment"
                        aria-label="Delete payment"
                        onClick={() => setDeletingPayment(payment)}
                        className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 size={15} />
                      </button>
                      <button
                        type="button"
                        title="Print receipt"
                        aria-label="Print receipt"
                        onClick={() => openPrint(payment)}
                        className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                      >
                        <Printer size={15} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Reference / Notes</th>
                    <th className="px-4 py-3 text-right font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Payment Mode</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredPayments.map((payment, index) => {
                    const mode = getMode(payment);
                    const date = getPaymentDate(payment);

                    return (
                      <tr
                        key={payment.id || `${date}-${index}`}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                          {formatDate(date)}
                        </td>

                        <td className="max-w-sm px-4 py-3">
                          <p className="truncate text-xs font-medium text-slate-800">
                            {getReference(payment) || "—"}
                          </p>
                          {getNotes(payment) && (
                            <p className="mt-0.5 truncate text-[10px] text-slate-400">
                              {getNotes(payment)}
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right text-xs font-semibold text-emerald-700 tabular-nums">
                          {currency(getAmount(payment))}
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${modeStyle(mode)}`}
                          >
                            {modeLabel(mode)}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              title="View details"
                              onClick={() => setSelectedPayment(payment)}
                              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              type="button"
                              title="Edit payment"
                              onClick={() => openEdit(payment)}
                              className="rounded-lg p-2 text-teal-700 hover:bg-teal-50"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              title="Delete payment"
                              onClick={() => setDeletingPayment(payment)}
                              className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 size={15} />
                            </button>
                            <button
                              type="button"
                              title="Print receipt"
                              onClick={() => openPrint(payment)}
                              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                            >
                              <Printer size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-3 py-2.5 text-[10px] text-slate-400 sm:px-4">
          <span>
            Showing {loading ? "—" : filteredPayments.length} of{" "}
            {safePayments.length} payments
          </span>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-teal-700"
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {/* Add Payment Button */}
      <button
        type="button"
        onClick={() => {
          setSuccess("");
          setEditingPayment(null);
          setShowAddPayment(true);
        }}
        className="fixed bottom-5 right-4 z-40 inline-flex min-h-12 items-center gap-2 rounded-full bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-900/25 transition hover:-translate-y-0.5 hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-200 sm:bottom-7 sm:right-7"
      >
        <Plus size={18} strokeWidth={2.5} />
        Add Payment
      </button>

      {/* Add / Edit Modal */}
      {showAddPayment && (
        <PaymentFormModal
          customer={customer}
          payment={editingPayment}
          saving={saving}
          onClose={() => {
            if (!saving) {
              setShowAddPayment(false);
              setEditingPayment(null);
            }
          }}
          onSave={handleSavePayment}
        />
      )}

      {/* Payment Details */}
      {selectedPayment && (
        <PaymentDetailsModal
          payment={selectedPayment}
          onClose={() => setSelectedPayment(null)}
          onEdit={() => openEdit(selectedPayment)}
          onDelete={() => {
            setDeletingPayment(selectedPayment);
            setSelectedPayment(null);
          }}
          onPrint={() => openPrint(selectedPayment)}
        />
      )}

      {/* Delete Confirmation */}
      {deletingPayment && (
        <DeletePaymentModal
          payment={deletingPayment}
          deleting={deleting}
          onClose={() => {
            if (!deleting) setDeletingPayment(null);
          }}
          onConfirm={handleDeletePayment}
        />
      )}

      {/* Printable Receipt */}
      {printPayment && (
        <div id="customer-payment-print" className="hidden print:block">
          <div className="mx-auto max-w-xl">
            <div className="border-b-2 border-dashed border-slate-300 pb-5 text-center">
              <h1 className="text-2xl font-bold">AMRIT JAL</h1>
              <p className="mt-1 text-sm text-slate-500">
                R.O. Mineral Water Supplier
              </p>
              <p className="mt-5 text-sm font-semibold">
                PAYMENT RECEIPT
              </p>
              <p className="mt-2 text-3xl font-bold">
                {currency(getAmount(printPayment))}
              </p>
              <p className="mt-2 text-sm">
                Payment Date: {formatDate(getPaymentDate(printPayment))}
              </p>
            </div>

            <div className="space-y-3 py-5 text-sm">
              <DetailRow
                label="Customer"
                value={customer?.name || "Unknown Customer"}
              />
              <DetailRow
                label="Mobile"
                value={customer?.phone || "—"}
              />
              <DetailRow
                label="Payment Mode"
                value={modeLabel(getMode(printPayment))}
              />
              <DetailRow
                label="Reference No."
                value={getReference(printPayment)}
              />
              <DetailRow
                label="Payment ID"
                value={printPayment.id}
              />
              <DetailRow
                label="Notes"
                value={getNotes(printPayment)}
              />
            </div>

            <div className="border-t-2 border-dashed border-slate-300 pt-5 text-center">
              <p className="font-semibold">Thank you!</p>
              <p className="mt-1 text-xs text-slate-500">
                Amrit Jal — R.O. Mineral Water Supplier
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
