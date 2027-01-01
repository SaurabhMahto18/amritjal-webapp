import ResponsiveOnly from "../../../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../../../i18n/LanguageProvider";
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
  ArrowDownToLine,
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
  Sparkles,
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

  if (value.includes("cash")) {
    return "border-emerald-200/80 bg-emerald-50 text-emerald-700";
  }
  if (value.includes("upi")) {
    return "border-violet-200/80 bg-violet-50 text-violet-700";
  }
  if (value.includes("bank")) {
    return "border-indigo-200/80 bg-indigo-50 text-indigo-700";
  }
  if (value.includes("card")) {
    return "border-blue-200/80 bg-blue-50 text-blue-700";
  }

  return "border-[#ECEAE2] bg-[#FAF9F5] text-slate-600";
};

function SummaryCard({ label, value, icon: Icon, tone }) {
  const tones = {
    indigo: "bg-indigo-50 text-indigo-700 ring-indigo-100",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    amber: "bg-amber-50 text-amber-800 ring-amber-100",
  };

  return (
    <article className="min-w-0 rounded-2xl border border-[#E6E4DD] bg-white p-3 shadow-[0_6px_20px_rgba(32,34,58,0.035)] sm:p-4">
      <div className="flex items-center justify-between gap-1.5">
        <p className="truncate text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {label}
        </p>
        <span
          className={`flex size-7 sm:size-8 shrink-0 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}
        >
          <Icon size={15} />
        </span>
      </div>

      <p className="mt-1.5 truncate text-xs sm:text-xl font-extrabold text-[#20223A] tabular-nums">
        {value}
      </p>
    </article>
  );
}

function PaymentSkeleton() {
  return (
    <div className="space-y-2.5 p-3.5 sm:p-4">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-3.5"
        >
          <div className="h-3 w-24 rounded bg-slate-200/70" />
          <div className="mt-2.5 h-4 w-1/2 rounded bg-slate-200/70" />
          <div className="mt-3 h-8 rounded-xl bg-white" />
        </div>
      ))}
    </div>
  );
}

/* ----------------------------------
   Add / Edit Payment Modal
---------------------------------- */

function PaymentFormModal({ customer, payment, saving, onClose, onSave }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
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
    "h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs sm:text-sm font-bold text-[#20223A] outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#20223A]/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[24px] border border-[#E6E4DD] bg-white shadow-2xl sm:rounded-[24px]"
      >
        <header className="flex items-center justify-between bg-gradient-to-r from-[#20223A] via-[#282B4A] to-[#1A1C30] px-4 py-3.5 text-white sm:px-5">
          <div>
            <h2 className="text-base font-extrabold text-white">
              {isEditing ? amritStaticT("Edit Customer Payment") : amritStaticT("Record Customer Payment")}
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              {customer?.name || "Customer"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label={amritStaticT("Close payment form")}
            className="rounded-xl p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </header>

        <form
          id="customer-payment-form"
          onSubmit={handleSubmit}
          className="space-y-4 overflow-y-auto p-4 sm:p-5"
        >
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-[#EEF0FF]/80 to-white p-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">
              Customer Account
            </p>
            <p className="mt-1 text-sm font-extrabold text-[#20223A]">
              {customer?.name || "Unknown customer"}
            </p>
            {customer?.phone && (
              <p className="mt-0.5 text-xs text-slate-500">{customer.phone}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="customer-payment-amount"
              className="mb-1.5 block text-xs font-bold text-[#20223A]"
            >{amritStaticT("Payment Amount (₹)")}</label>

            <div className="relative">
              <IndianRupee
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                id="customer-payment-amount"
                type="number"
                min="0.01"
                step="0.01"
                required
                autoFocus
                value={form.amount}
                onChange={(event) => updateField("amount", event.target.value)}
                placeholder="0.00"
                className={`${inputClass} pl-9 text-base font-extrabold tabular-nums`}
              />
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {[500, 1000, 2000, 5000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateField("amount", String(preset))}
                  className="rounded-lg border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-1 text-[10px] font-bold text-slate-600 tabular-nums transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  ₹{preset.toLocaleString("en-IN")}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="customer-payment-date"
                className="mb-1.5 block text-xs font-bold text-[#20223A]"
              >{amritStaticT("Payment Date")}</label>
              <input
                id="customer-payment-date"
                type="date"
                required
                value={form.date}
                onChange={(event) => updateField("date", event.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="customer-payment-method"
                className="mb-1.5 block text-xs font-bold text-[#20223A]"
              >{amritStaticT("Payment Mode")}</label>
              <select
                id="customer-payment-method"
                value={form.method}
                onChange={(event) => updateField("method", event.target.value)}
                className={inputClass}
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method.value} value={method.value}>
                    {amritStaticT(method.label)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="customer-payment-reference"
              className="mb-1.5 block text-xs font-bold text-[#20223A]"
            >{amritStaticT("Reference Number")}<span className="ml-1 font-normal text-slate-400">{amritStaticT("(Optional)")}</span>
            </label>
            <input
              id="customer-payment-reference"
              type="text"
              maxLength={120}
              value={form.referenceNo}
              onChange={(event) =>
                updateField("referenceNo", event.target.value)
              }
              placeholder={amritStaticT("UPI / UTR / cheque reference")}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="customer-payment-notes"
              className="mb-1.5 block text-xs font-bold text-[#20223A]"
            >{amritStaticT("Notes")}<span className="ml-1 font-normal text-slate-400">{amritStaticT("(Optional)")}</span>
            </label>
            <textarea
              id="customer-payment-notes"
              rows={2}
              maxLength={500}
              value={form.notes}
              onChange={(event) => updateField("notes", event.target.value)}
              placeholder="Add payment remarks..."
              className="w-full resize-y rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 py-2 text-xs sm:text-sm text-[#20223A] outline-none placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}
        </form>

        <footer className="flex gap-2.5 border-t border-[#F1EFEA] bg-[#FAF9F5] p-3.5 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-10 flex-1 rounded-xl border border-[#E6E4DD] bg-white px-4 text-xs sm:text-sm font-bold text-[#20223A] hover:bg-slate-50 disabled:opacity-50"
          >{amritStaticT("Cancel")}</button>

          <button
            type="submit"
            form="customer-payment-form"
            disabled={saving}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? (
              <LoaderCircle size={15} className="animate-spin" />
            ) : isEditing ? (
              <Pencil size={14} />
            ) : (
              <Plus size={15} />
            )}
            <span>
              {saving
                ? amritStaticT("Saving...")
                : isEditing
                  ? amritStaticT("Update Payment")
                  : amritStaticT("Save Payment")}
            </span>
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
  const { t: amritStaticT } = useAmritStaticLanguage();
  if (!payment) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#20223A]/60 p-4 backdrop-blur-xs">
      <section
        role="dialog"
        aria-modal="true"
        className="w-full max-w-sm rounded-[24px] border border-[#E6E4DD] bg-white p-5 shadow-2xl"
      >
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
          <Trash2 size={21} />
        </div>

        <h3 className="mt-4 text-center text-base font-extrabold text-[#20223A]">{amritStaticT("Delete Payment?")}</h3>

        <p className="mt-2 text-center text-xs sm:text-sm leading-6 text-slate-500">
          Are you sure you want to delete this payment of{" "}
          <strong className="font-extrabold text-[#20223A]">
            {currency(getAmount(payment))}
          </strong>
          ? This action cannot be undone.
        </p>

        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="h-10 flex-1 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-4 text-xs sm:text-sm font-bold text-[#20223A] hover:bg-slate-100"
          >{amritStaticT("Cancel")}</button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-rose-700 disabled:opacity-60"
          >
            {deleting && <LoaderCircle size={15} className="animate-spin" />}
            <span>{deleting ? amritStaticT("Deleting...") : amritStaticT("Delete")}</span>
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
    <div className="flex items-start justify-between gap-4 border-b border-[#F1EFEA] py-2.5 last:border-0">
      <dt className="shrink-0 text-xs font-medium text-slate-500">{label}</dt>
      <dd className="break-all text-right text-xs font-bold text-[#20223A]">
        {value || "—"}
      </dd>
    </div>
  );
}

function PaymentDetailsModal({ payment, onClose, onEdit, onDelete, onPrint }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  if (!payment) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-[#20223A]/60 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <section
        role="dialog"
        aria-modal="true"
        className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[24px] border border-[#E6E4DD] bg-white shadow-2xl sm:rounded-[24px]"
      >
        <header className="flex items-center justify-between bg-gradient-to-r from-[#20223A] via-[#282B4A] to-[#1A1C30] px-4 py-3.5 text-white">
          <div>
            <h3 className="text-sm font-extrabold text-white">{amritStaticT("Payment Receipt Details")}</h3>
            <p className="mt-0.5 text-xs text-slate-300">
              {formatDate(getPaymentDate(payment))}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X size={18} />
          </button>
        </header>

        <div className="overflow-y-auto p-4 sm:p-5">
          <div className="mb-4 rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50 to-white p-3.5">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">{amritStaticT("Amount Received")}</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-700 tabular-nums">
              {currency(getAmount(payment))}
            </p>
          </div>

          <dl>
            <DetailRow label="Customer" value={payment.customerName || "—"} />
            <DetailRow
              label="Payment Date"
              value={formatDate(getPaymentDate(payment))}
            />
            <DetailRow
              label="Payment Mode"
              value={modeLabel(getMode(payment))}
            />
            <DetailRow label="Reference No." value={getReference(payment)} />
            <DetailRow label="Payment ID" value={payment.id} />
            <DetailRow label="Notes" value={getNotes(payment)} />
          </dl>
        </div>

        <footer className="grid grid-cols-3 gap-2 border-t border-[#F1EFEA] bg-[#FAF9F5] p-3">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-[#E6E4DD] bg-white px-2 text-xs font-bold text-[#20223A] hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
          >
            <Pencil size={13} /> <span>{amritStaticT("Edit")}</span>
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2 text-xs font-bold text-rose-700 hover:bg-rose-600 hover:text-white"
          >
            <Trash2 size={13} /> <span>{amritStaticT("Delete")}</span>
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-indigo-600 px-2 text-xs font-bold text-white hover:bg-indigo-700"
          >
            <Printer size={13} /> <span>{amritStaticT("Print")}</span>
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
  const { t: amritStaticT } = useAmritStaticLanguage();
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

  useEffect(() => {
    const handlePaymentUpdate = () => loadPayments();

    window.addEventListener("amrit-jal-payments-updated", handlePaymentUpdate);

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
        paymentMode === "all" || String(mode).toLowerCase() === paymentMode;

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

  const exportCsv = () => {
    if (!filteredPayments.length) return;

    const headers = ["Date", "Amount", "Mode", "Reference", "Notes"];
    const rows = filteredPayments.map((payment) => [
      getDateKey(getPaymentDate(payment)),
      getAmount(payment),
      modeLabel(getMode(payment)),
      getReference(payment),
      getNotes(payment),
    ]);

    const escapeCsv = (val) => {
      let text = String(val ?? "");
      if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
      return `"${text.replace(/"/g, '""')}"`;
    };

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "customer-payments.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  async function handleSavePayment(payload) {
    setSaving(true);
    setSuccess("");

    try {
      if (editingPayment?.id) {
        await paymentService.updatePayment(editingPayment.id, payload);
        setSuccess("Payment updated and synced with invoices.");
      } else if (typeof onAddPayment === "function") {
        await onAddPayment(payload);
        setSuccess("Payment recorded and synced with invoices.");
      } else {
        await paymentService.createPayment(payload);
        setSuccess("Payment recorded and synced with invoices.");
      }

      setShowAddPayment(false);
      setEditingPayment(null);
      await loadPayments();

      // Sync CustomerDetailPage Invoices & Advance Balance immediately
      window.dispatchEvent(new Event("amrit-jal-payments-updated"));
      window.dispatchEvent(new Event("amrit-jal-invoices-updated"));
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
      setSuccess("Payment deleted and invoice balance updated.");

      await loadPayments();

      // Sync CustomerDetailPage Invoices & Due Balance immediately
      window.dispatchEvent(new Event("amrit-jal-payments-updated"));
      window.dispatchEvent(new Event("amrit-jal-invoices-updated"));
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
    <section
      aria-labelledby="customer-payments-heading"
      className="min-w-0 space-y-3.5 sm:space-y-5 font-sans text-[#20223A]"
    >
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

      {/* EXECUTIVE DARK HERO HEADER */}
      <header className="relative overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#2E3154] bg-gradient-to-br from-[#20223A] via-[#282B4A] to-[#1A1C30] p-4 text-white shadow-[0_12px_32px_rgba(32,34,58,0.12)] sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-indigo-500/20 blur-2xl" />

        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
                <Sparkles size={10} aria-hidden="true" />
                Collections & Receipts
              </span>

              <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-200 tabular-nums">
                {safePayments.length} Receipts
              </span>
            </div>

            <h2
              id="customer-payments-heading"
              className="mt-1.5 text-base sm:text-xl font-extrabold tracking-tight text-white"
            >{amritStaticT("Customer Payments")}</h2>

            <p className="mt-0.5 text-[11px] sm:text-xs text-slate-300">
              {customer?.name || "Customer"} · Payment history, receipts & settlement log
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {filteredPayments.length > 0 && (
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-bold text-white transition hover:bg-white/20 active:scale-95"
              >
                <ArrowDownToLine size={14} aria-hidden="true" />
                <span className="hidden sm:inline">{amritStaticT("Export CSV")}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setSuccess("");
                setEditingPayment(null);
                setShowAddPayment(true);
              }}
              className="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-bold text-[#20223A] shadow-2xs transition hover:bg-indigo-50 active:scale-95"
            >
              <Plus size={15} strokeWidth={2.5} />
              <span>{amritStaticT("Record Payment")}</span>
            </button>
          </div>
        </div>
      </header>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3.5">
        <SummaryCard
          label={amritStaticT("Total Received")}
          value={currency(totalReceived)}
          icon={Wallet}
          tone="emerald"
        />
        <SummaryCard
          label={amritStaticT("Total Receipts")}
          value={safePayments.length}
          icon={CreditCard}
          tone="indigo"
        />
        <div className="col-span-2 sm:col-span-1">
          <SummaryCard
            label={amritStaticT("Filtered Sum")}
            value={currency(filteredTotal)}
            icon={ReceiptText}
            tone="amber"
          />
        </div>
      </div>

      {/* STATUS MESSAGES */}
      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-xs font-bold text-emerald-900"
        >
          <CheckCircle2 size={15} className="text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-900"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label={amritStaticT("Dismiss error")}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* SEARCH & MODE FILTER BAR */}
      <section className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Payment Mode Pills */}
          <div
            role="group"
            aria-label={amritStaticT("Filter payments by mode")}
            className="flex items-center gap-1 overflow-x-auto rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {[
              { value: "all", label: "All Modes" },
              ...PAYMENT_METHODS.slice(0, 5),
            ].map((mode) => {
              const active = paymentMode === mode.value;
              return (
                <button
                  key={mode.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPaymentMode(mode.value)}
                  className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${
                    active
                      ? "bg-[#20223A] text-white shadow-2xs"
                      : "text-slate-600 hover:text-[#20223A]"
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>

          {/* Search & Date Toggle */}
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1 sm:w-56">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={amritStaticT("Search reference or notes...")}
                aria-label={amritStaticT("Search payments")}
                className="h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] pl-9 pr-3 text-xs sm:text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowFilters((value) => !value)}
              aria-expanded={showFilters}
              className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                showFilters || fromDate || toDate
                  ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                  : "border-[#E6E4DD] bg-[#FAF9F5] text-[#20223A] hover:bg-white"
              }`}
            >
              <Filter size={14} />
              <span>Dates</span>
              <ChevronDown
                size={14}
                className={`transition-transform ${
                  showFilters ? "rotate-180" : ""
                }`}
              />
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl px-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100 hover:text-[#20223A]"
              >
                <RotateCcw size={13} />
                <span className="hidden sm:inline">{amritStaticT("Reset")}</span>
              </button>
            )}
          </div>
        </div>

        {showFilters && (
          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-[#F1EFEA] pt-3 sm:grid-cols-3">
            <label className="text-[11px] font-bold text-slate-600">{amritStaticT("Payment Mode")}<select
                value={paymentMode}
                onChange={(event) => setPaymentMode(event.target.value)}
                className="mt-1.5 block h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs sm:text-sm font-bold text-[#20223A] outline-none focus:border-indigo-500 focus:bg-white"
              >
                <option value="all">All modes</option>
                {PAYMENT_METHODS.map((method) => (
                  <option key={method.value} value={method.value}>
                    {amritStaticT(method.label)}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-[11px] font-bold text-slate-600">{amritStaticT("From Date")}<input
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) => setFromDate(event.target.value)}
                className="mt-1.5 block h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs sm:text-sm font-bold text-[#20223A] outline-none focus:border-indigo-500 focus:bg-white"
              />
            </label>

            <label className="text-[11px] font-bold text-slate-600">{amritStaticT("To Date")}<input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) => setToDate(event.target.value)}
                className="mt-1.5 block h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs sm:text-sm font-bold text-[#20223A] outline-none focus:border-indigo-500 focus:bg-white"
              />
            </label>
          </div>
        )}
      </section>

      {/* PAYMENT HISTORY REGISTER */}
      <section className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]">
        <div className="flex items-center justify-between gap-2 border-b border-[#F1EFEA] px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-[#20223A]">{amritStaticT("Payment History")}</h3>
            <p className="mt-0.5 text-[11px] text-slate-500">{amritStaticT("Showing") + " "}{filteredPayments.length}{" " + amritStaticT("of") + " "}{safePayments.length}{" " + amritStaticT("records")}</p>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-700">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            <span>{amritStaticT("Received")}</span>
          </span>
        </div>

        {loading ? (
          <PaymentSkeleton />
        ) : filteredPayments.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
              <CreditCard size={22} />
            </span>
            <p className="mt-3 text-sm font-extrabold text-[#20223A]">{amritStaticT("No payments found")}</p>
            <p className="mt-1 text-xs text-slate-500">
              {hasActiveFilters
                ? "Try changing your search or filters."
                : "Payments received from this customer will appear here."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 text-xs font-bold text-indigo-700 underline"
              >{amritStaticT("Clear filters")}</button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile payment cards */}
            <ResponsiveOnly at="md" wide={false}>{()=>(<div data-jv-motion-list="true" className="space-y-2.5 bg-[#FAF9F5] p-2.5 sm:p-4 md:hidden">
              {filteredPayments.map((payment, index) => {
                const mode = getMode(payment);
                const date = getPaymentDate(payment);

                return (
                  <article
                    key={payment.id || `${date}-${index}`}
                    className="flex min-w-0 items-center justify-between gap-2 rounded-2xl border border-[#E6E4DD] bg-white p-3.5 shadow-2xs"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50 text-emerald-700">
                        <ArrowDownLeft size={18} />
                      </span>

                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#20223A] tabular-nums">
                          {currency(getAmount(payment))}
                        </p>
                        <p className="mt-0.5 text-[10px] font-semibold text-slate-500">
                          <CalendarDays size={10} className="mr-1 inline" />
                          {formatDate(date)}
                        </p>
                        {getReference(payment) && (
                          <p className="mt-0.5 truncate text-[10px] text-slate-500">{amritStaticT("Ref:") + " "}{getReference(payment)}
                          </p>
                        )}
                        {getNotes(payment) && (
                          <p className="mt-0.5 truncate text-[10px] text-slate-400">
                            {getNotes(payment)}
                          </p>
                        )}
                        <span
                          className={`mt-1.5 inline-flex rounded-full border px-2 py-0.5 text-[9px] font-extrabold ${modeStyle(
                            mode
                          )}`}
                        >
                          {modeLabel(mode)}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        title={amritStaticT("View details")}
                        aria-label={amritStaticT("View payment details")}
                        onClick={() => setSelectedPayment(payment)}
                        className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        type="button"
                        title={amritStaticT("Edit payment")}
                        aria-label={amritStaticT("Edit payment")}
                        onClick={() => openEdit(payment)}
                        className="rounded-xl p-2 text-indigo-700 hover:bg-indigo-50"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        title={amritStaticT("Delete payment")}
                        aria-label={amritStaticT("Delete payment")}
                        onClick={() => setDeletingPayment(payment)}
                        className="rounded-xl p-2 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 size={15} />
                      </button>
                      <button
                        type="button"
                        title={amritStaticT("Print receipt")}
                        aria-label={amritStaticT("Print receipt")}
                        onClick={() => openPrint(payment)}
                        className="rounded-xl p-2 text-slate-600 hover:bg-slate-100"
                      >
                        <Printer size={15} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>)}</ResponsiveOnly>

            {/* Desktop table */}
            <ResponsiveOnly at="md" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[850px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#ECEAE2] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3.5">{amritStaticT("Date")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("Reference / Notes")}</th>
                    <th className="px-4 py-3.5 text-right">{amritStaticT("Amount")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("Payment Mode")}</th>
                    <th className="px-4 py-3.5 text-right">{amritStaticT("Actions")}</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F1EFEA]">
                  {filteredPayments.map((payment, index) => {
                    const mode = getMode(payment);
                    const date = getPaymentDate(payment);

                    return (
                      <tr
                        key={payment.id || `${date}-${index}`}
                        className="transition-colors hover:bg-[#FAF9F5]"
                      >
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs font-bold text-[#20223A]">
                          {formatDate(date)}
                        </td>

                        <td className="max-w-sm px-4 py-3.5">
                          <p className="truncate text-xs font-bold text-[#20223A]">
                            {getReference(payment) || "Direct Receipt"}
                          </p>
                          {getNotes(payment) && (
                            <p className="mt-0.5 truncate text-[11px] text-slate-400">
                              {getNotes(payment)}
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs font-extrabold text-emerald-700 tabular-nums">
                          {currency(getAmount(payment))}
                        </td>

                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${modeStyle(
                              mode
                            )}`}
                          >
                            {modeLabel(mode)}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              title={amritStaticT("View details")}
                              onClick={() => setSelectedPayment(payment)}
                              className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              type="button"
                              title={amritStaticT("Edit payment")}
                              onClick={() => openEdit(payment)}
                              className="rounded-xl p-2 text-indigo-700 hover:bg-indigo-50"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              title={amritStaticT("Delete payment")}
                              onClick={() => setDeletingPayment(payment)}
                              className="rounded-xl p-2 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 size={15} />
                            </button>
                            <button
                              type="button"
                              title={amritStaticT("Print receipt")}
                              onClick={() => openPrint(payment)}
                              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100"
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
            </div>)}</ResponsiveOnly>
          </>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-[#F1EFEA] bg-[#FAF9F5] px-4 py-2.5 text-[11px] font-medium text-slate-500">
          <span>{amritStaticT("Showing") + " "}{loading ? "—" : filteredPayments.length}{" " + amritStaticT("of")}{" "}
            {safePayments.length}{" " + amritStaticT("payments")}</span>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-bold text-indigo-700 hover:underline"
            >{amritStaticT("Clear filters")}</button>
          )}
        </div>
      </section>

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
              <p className="mt-5 text-sm font-semibold">PAYMENT RECEIPT</p>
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
              <DetailRow label="Mobile" value={customer?.phone || "—"} />
              <DetailRow
                label="Payment Mode"
                value={modeLabel(getMode(printPayment))}
              />
              <DetailRow
                label="Reference No."
                value={getReference(printPayment)}
              />
              <DetailRow label="Payment ID" value={printPayment.id} />
              <DetailRow label="Notes" value={getNotes(printPayment)} />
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
    </section>
  );
}
