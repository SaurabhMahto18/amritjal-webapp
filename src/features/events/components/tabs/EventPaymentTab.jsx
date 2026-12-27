import { useLanguage as useAmritStaticLanguage } from "../../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDownLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  Eye,
  IndianRupee,
  LoaderCircle,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
  UserRound,
  Wallet,
  X,
} from "lucide-react";

import paymentService from "../../../payments/services/paymentService";

/* ---------------------------------------------
   Helpers
--------------------------------------------- */

const today = () => {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const displayDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const displayDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
};

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };

    return entities[character];
  });

const getPaymentMethodLabel = (method) => {
  const labels = {
    cash: "Cash",
    cheque: "Cheque",
    upi: "UPI",
    bank_transfer: "Bank Transfer",
    wallet: "Wallet",
    card: "Card",
  };

  return labels[method] || String(method || "Other").replaceAll("_", " ");
};

const methods = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "Online / UPI" },
  { value: "cheque", label: "Cheque" },
  { value: "wallet", label: "Wallet" },
];

const QUICK_AMOUNTS = [500, 1000, 2000, 5000];

const inputClass =
  "min-h-[44px] w-full rounded-xl border border-[#E6E3DC] bg-white px-3 text-sm font-medium text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 disabled:cursor-not-allowed disabled:bg-slate-100";

const labelClass =
  "mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#20223A]";

/* ---------------------------------------------
   Common Field
--------------------------------------------- */

function Field({ label, required, children }) {
  return (
    <label className="block min-w-0">
      <span className={labelClass}>
        {label}
        {required && <span className="ml-1 text-rose-600">*</span>}
      </span>
      {children}
    </label>
  );
}

/* ---------------------------------------------
   Payment Form Modal
--------------------------------------------- */

function PaymentModal({ event, customers, employees, onClose, onSaved }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const initialCustomerId = String(
    event?.customerId || event?.customer_id || ""
  );

  const [form, setForm] = useState({
    method: "cash",
    customerId: initialCustomerId,
    employeeId: "",
    date: today(),
    amount: "",
    notes: "",
    onlineMethod: "upi",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (e) => {
      if (e.key === "Escape" && !saving) onClose();
    };

    window.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [saving, onClose]);

  const selectedCustomer = customers.find(
    (customer) => String(customer.id) === String(form.customerId)
  );

  const selectedEmployee = employees.find(
    (employee) => String(employee.id) === String(form.employeeId)
  );

  function update(key, value) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
    setError("");
  }

  function resetForm() {
    setForm({
      method: "cash",
      customerId: initialCustomerId,
      employeeId: "",
      date: today(),
      amount: "",
      notes: "",
      onlineMethod: "upi",
    });
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!form.customerId) {
      setError("Please select a customer.");
      return;
    }

    if (!form.employeeId) {
      setError("Please select the receiver name.");
      return;
    }

    const amount = Number(form.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid amount greater than zero.");
      return;
    }

    if (!form.date) {
      setError("Please select a payment date.");
      return;
    }

    if (form.date > today()) {
      setError("Payment date cannot be in the future.");
      return;
    }

    setSaving(true);

    try {
      const method = form.method === "upi" ? form.onlineMethod : form.method;

      await paymentService.createPayment({
        eventId: event.id,
        customerId: form.customerId,
        employeeId: form.employeeId,
        amount,
        date: form.date,
        method,
        purpose: "customer_payment",
        notes: form.notes.trim(),
      });

      await onSaved();
    } catch (err) {
      setError(err?.message || "Unable to record payment. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#20223A]/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-payment-title"
        className="flex max-h-[94dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-[#E6E3DC] bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-2xl"
      >
        {/* Executive Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 bg-[#20223A] px-4 py-3.5 text-white sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-9.5 shrink-0 items-center justify-center rounded-xl bg-[#4F46E5] text-white">
              <CreditCard size={18} />
            </div>
            <div className="min-w-0">
              <h2
                id="event-payment-title"
                className="truncate text-base font-extrabold tracking-tight"
              >{amritStaticT("Record Event Payment")}</h2>
              <p className="truncate text-[11px] text-indigo-200">
                {event?.eventName || event?.event_name || "Event payment"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label={amritStaticT("Close payment form")}
            className="flex size-9 shrink-0 items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50 touch-manipulation"
          >
            <X size={18} />
          </button>
        </header>

        <form
          id="event-payment-form"
          onSubmit={handleSubmit}
          className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3.5 sm:p-5"
        >
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 sm:text-sm"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Payment Mode Pills */}
          <Field label={amritStaticT("1. Payment Mode")} required>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {methods.map((method) => {
                const active = form.method === method.value;

                return (
                  <button
                    key={method.value}
                    type="button"
                    onClick={() => update("method", method.value)}
                    className={`min-h-[42px] rounded-xl border px-2.5 text-xs font-bold transition touch-manipulation ${
                      active
                        ? "border-[#4F46E5] bg-[#4F46E5] text-white shadow-2xs"
                        : "border-[#E6E3DC] bg-[#FAF9F5]/70 text-slate-600 hover:border-indigo-200 hover:bg-white hover:text-[#20223A]"
                    }`}
                  >
                    <span className="flex items-center justify-center gap-1.5">
                      {active && <CheckCircle2 size={13} />}
                      <span>{amritStaticT(method.label)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </Field>

          {form.method === "upi" && (
            <Field label={amritStaticT("Online Payment Channel")} required>
              <select
                value={form.onlineMethod}
                onChange={(e) => update("onlineMethod", e.target.value)}
                className={inputClass}
              >
                <option value="upi">UPI</option>
                <option value="bank_transfer">{amritStaticT("Bank Transfer")}</option>
              </select>
            </Field>
          )}

          {/* Customer & Receiver */}
          <div className="space-y-3 rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/70 p-3.5">
            <Field label={amritStaticT("Customer Name")} required>
              <select
                value={form.customerId}
                onChange={(e) => update("customerId", e.target.value)}
                className={inputClass}
              >
                <option value="">Select customer...</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                    {customer.phone ? ` · ${customer.phone}` : ""}
                  </option>
                ))}
              </select>
              {selectedCustomer?.phone && (
                <p className="mt-1 text-[11px] font-medium text-slate-500">
                  Contact: {selectedCustomer.phone}
                </p>
              )}
            </Field>

            <Field label={amritStaticT("Received By (Staff)")} required>
              <select
                value={form.employeeId}
                onChange={(e) => update("employeeId", e.target.value)}
                className={inputClass}
              >
                <option value="">Select receiver...</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.name}
                  </option>
                ))}
              </select>
              {selectedEmployee?.phone && (
                <p className="mt-1 text-[11px] font-medium text-slate-500">
                  {selectedEmployee.phone}
                </p>
              )}
            </Field>
          </div>

          {/* Amount & Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Field label={amritStaticT("Amount (₹)")} required>
                <div className="relative">
                  <IndianRupee
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#4F46E5]"
                  />
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => update("amount", e.target.value)}
                    placeholder="0.00"
                    className={`${inputClass} pl-9 text-base font-extrabold tabular-nums`}
                  />
                </div>
              </Field>

              {/* Quick Amount Chips */}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_AMOUNTS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => update("amount", String(preset))}
                    className="rounded-lg border border-[#E6E3DC] bg-[#FAF9F5] px-2.5 py-0.5 text-[11px] font-bold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5] touch-manipulation"
                  >
                    +₹{preset}
                  </button>
                ))}
              </div>
            </div>

            <Field label={amritStaticT("Payment Date")} required>
              <input
                type="date"
                max={today()}
                value={form.date}
                onChange={(e) => update("date", e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>

          {/* Remark */}
          <Field label={amritStaticT("Remark (Optional)")}>
            <textarea
              rows={2}
              maxLength={500}
              value={form.notes}
              onChange={(e) => update("notes", e.target.value)}
              placeholder="Add UPI transaction ID, cheque number, or note..."
              className="w-full resize-none rounded-xl border border-[#E6E3DC] bg-white px-3.5 py-2.5 text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50"
            />
          </Field>
        </form>

        {/* Sticky Footer */}
        <footer className="grid shrink-0 grid-cols-2 gap-2.5 border-t border-[#E6E3DC] bg-[#FAF9F5] px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-5">
          <button
            type="button"
            onClick={resetForm}
            disabled={saving}
            className="min-h-[44px] rounded-xl border border-[#E6E3DC] bg-white text-xs font-semibold text-[#20223A] transition hover:bg-slate-50 disabled:opacity-50 touch-manipulation sm:text-sm"
          >{amritStaticT("Reset")}</button>

          <button
            type="submit"
            form="event-payment-form"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#4F46E5] text-xs font-bold text-white shadow-sm transition hover:bg-[#4338CA] active:scale-[0.99] disabled:opacity-60 touch-manipulation sm:text-sm"
          >
            {saving && <LoaderCircle size={16} className="animate-spin" />}
            <span>{saving ? amritStaticT("Saving...") : amritStaticT("Save Payment")}</span>
          </button>
        </footer>
      </section>
    </div>
  );
}

/* ---------------------------------------------
   Payment Details Modal
--------------------------------------------- */

function PaymentDetailsModal({ payment, receiver, event, onClose, onPrint }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  useEffect(() => {
    if (!payment) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (e) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [payment, onClose]);

  if (!payment) return null;

  return (
    <div
      className="fixed inset-0 z-[110] flex items-end justify-center bg-[#20223A]/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-details-title"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-[#E6E3DC] bg-white shadow-2xl sm:rounded-2xl"
      >
        <header className="flex items-center justify-between bg-[#20223A] px-5 py-3.5 text-white">
          <div className="min-w-0">
            <h2 id="payment-details-title" className="text-base font-extrabold">{amritStaticT("Payment Receipt Details")}</h2>
            <p className="mt-0.5 truncate text-[11px] text-indigo-200">
              {event?.eventName || event?.event_name || "Event"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={amritStaticT("Close details")}
            className="flex size-9 items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <X size={18} />
          </button>
        </header>

        <div className="p-4 sm:p-5">
          <div className="rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5] px-4 py-5 text-center">
            <div className="mx-auto flex size-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80">
              <Wallet size={22} />
            </div>

            <p className="mt-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Payment Received
            </p>

            <p className="mt-1 text-3xl font-extrabold tabular-nums text-emerald-700">
              {currency(payment.amount)}
            </p>

            <span className="mt-2.5 inline-flex rounded-lg bg-indigo-50 px-3 py-1 text-xs font-bold capitalize text-[#4F46E5] ring-1 ring-indigo-200/70">
              {getPaymentMethodLabel(payment.method)}
            </span>
          </div>

          <div className="mt-4 divide-y divide-[#E6E3DC]/70">
            {[
              ["Customer", payment.customerName || "—"],
              ["Received By", receiver?.name || "—"],
              ["Payment Date", displayDate(payment.date)],
              ["Payment Mode", getPaymentMethodLabel(payment.method)],
              ["Remark", payment.notes || "No remark"],
              ["Reference ID", payment.id || "—"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-start justify-between gap-4 py-2.5"
              >
                <span className="text-xs font-semibold text-slate-400">
                  {label}
                </span>

                <span className="max-w-[65%] break-words text-right text-xs font-bold text-[#20223A] sm:text-sm">
                  {value}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] flex-1 rounded-xl border border-[#E6E3DC] bg-white text-xs font-semibold text-[#20223A] hover:bg-[#FAF9F5] sm:text-sm"
            >{amritStaticT("Close")}</button>

            <button
              type="button"
              onClick={() => onPrint(payment, receiver)}
              className="inline-flex min-h-[44px] flex-[1.5] items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#4338CA] sm:text-sm"
            >
              <Printer size={16} />
              <span>{amritStaticT("Print Receipt")}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ---------------------------------------------
   Main Event Payment Tab
--------------------------------------------- */

export default function EventPaymentTab({ event }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [payments, setPayments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  /* ---------------------------------------------
     Load data
  --------------------------------------------- */

  const loadData = useCallback(async () => {
    if (!event?.id) return;

    setLoading(true);
    setError("");

    try {
      const [paymentRows, customerRows, employeeRows] = await Promise.all([
        paymentService.getPayments({
          eventId: event.id,
        }),
        paymentService.getCustomers(),
        paymentService.getEmployees(),
      ]);

      setPayments(paymentRows || []);
      setCustomers(customerRows || []);
      setEmployees(employeeRows || []);
    } catch (err) {
      setError(err?.message || "Unable to load event payments.");
    } finally {
      setLoading(false);
    }
  }, [event?.id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  /* ---------------------------------------------
     Totals
  --------------------------------------------- */

  const totalCollected = useMemo(
    () =>
      payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0),
    [payments]
  );

  const cashCollected = useMemo(
    () =>
      payments
        .filter((payment) => payment.method === "cash")
        .reduce((sum, payment) => sum + Number(payment.amount || 0), 0),
    [payments]
  );

  const digitalCollected = useMemo(
    () =>
      payments
        .filter((payment) =>
          ["upi", "bank_transfer", "wallet", "card"].includes(payment.method)
        )
        .reduce((sum, payment) => sum + Number(payment.amount || 0), 0),
    [payments]
  );

  /* ---------------------------------------------
     Maps & Callbacks
  --------------------------------------------- */

  const employeeMap = useMemo(
    () =>
      new Map(
        employees.map((employee) => [String(employee.id), employee])
      ),
    [employees]
  );

  async function handleSaved() {
    setModalOpen(false);
    setSuccess("Payment recorded successfully.");
    await loadData();
  }

  async function handleDelete(payment) {
    if (!payment?.id) return;

    const confirmed = window.confirm(
      `Delete this payment of ${currency(payment.amount)}? This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(payment.id);
    setError("");
    setSuccess("");

    try {
      if (typeof paymentService.deletePayment !== "function") {
        throw new Error(
          "deletePayment() is not available in paymentService. Add the delete method before using this action."
        );
      }

      await paymentService.deletePayment(payment.id);

      setPayments((previous) =>
        previous.filter((item) => String(item.id) !== String(payment.id))
      );

      if (
        selectedPayment &&
        String(selectedPayment.id) === String(payment.id)
      ) {
        setSelectedPayment(null);
      }

      setSuccess("Payment deleted successfully.");
    } catch (err) {
      setError(err?.message || "Unable to delete payment.");
    } finally {
      setDeletingId(null);
    }
  }

  function handlePrint(payment, receiver) {
    const printWindow = window.open("", "_blank", "width=750,height=850");

    if (!printWindow) {
      setError("Please allow pop-ups to print the payment receipt.");
      return;
    }

    const eventTitle = event?.eventName || event?.event_name || "Event";

    const receiptHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Payment Receipt</title>
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <style>
            * { box-sizing: border-box; }
            body {
              margin: 0;
              padding: 32px;
              font-family: Arial, sans-serif;
              color: #20223A;
              background: #fff;
            }
            .receipt {
              max-width: 650px;
              margin: 0 auto;
              border: 1px solid #e6e3dc;
              border-radius: 16px;
              overflow: hidden;
            }
            .header {
              background: #20223A;
              color: #fff;
              padding: 28px;
              text-align: center;
            }
            .header h1 { margin: 0; font-size: 24px; letter-spacing: 1px; }
            .header p { margin: 6px 0 0; font-size: 13px; color: #c7d2fe; }
            .content { padding: 28px; }
            .amount {
              text-align: center;
              background: #eef2ff;
              border-radius: 12px;
              padding: 22px;
              margin-bottom: 24px;
            }
            .amount small { color: #4F46E5; font-weight: 700; text-transform: uppercase; font-size: 11px; }
            .amount strong {
              display: block;
              font-size: 30px;
              margin-top: 8px;
              color: #047857;
            }
            .row {
              display: flex;
              justify-content: space-between;
              gap: 20px;
              padding: 13px 0;
              border-bottom: 1px solid #e6e3dc;
              font-size: 14px;
            }
            .row span:first-child { color: #64748b; }
            .row span:last-child {
              font-weight: 600;
              text-align: right;
              overflow-wrap: anywhere;
            }
            .footer {
              margin-top: 28px;
              text-align: center;
              color: #94a3b8;
              font-size: 11px;
            }
            @media print {
              body { padding: 0; }
              .receipt { border: 0; }
            }
          </style>
        </head>
        <body>
          <main class="receipt">
            <header class="header">
              <h1>AMRIT JAL</h1>
              <p>Event Payment Receipt</p>
            </header>
            <section class="content">
              <div class="amount">
                <small>Amount Received</small>
                <strong>${escapeHtml(currency(payment.amount))}</strong>
              </div>

              <div class="row">
                <span>Event</span>
                <span>${escapeHtml(eventTitle)}</span>
              </div>
              <div class="row">
                <span>Customer</span>
                <span>${escapeHtml(payment.customerName || "—")}</span>
              </div>
              <div class="row">
                <span>Receiver</span>
                <span>${escapeHtml(receiver?.name || "—")}</span>
              </div>
              <div class="row">
                <span>Payment Date</span>
                <span>${escapeHtml(displayDate(payment.date))}</span>
              </div>
              <div class="row">
                <span>Payment Mode</span>
                <span>${escapeHtml(getPaymentMethodLabel(payment.method))}</span>
              </div>
              <div class="row">
                <span>Remark</span>
                <span>${escapeHtml(payment.notes || "—")}</span>
              </div>
              <div class="row">
                <span>Payment ID</span>
                <span>${escapeHtml(payment.id || "—")}</span>
              </div>

              <div class="footer">
                This is a computer-generated payment receipt.
              </div>
            </section>
          </main>
          <script>
            window.onload = function () {
              window.print();
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(receiptHtml);
    printWindow.document.close();
  }

  /* ---------------------------------------------
     Render
  --------------------------------------------- */

  return (
    <div className="space-y-3.5 pb-16 sm:pb-4">
      {/* Compact Header */}
      <header className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#E6E3DC] bg-white px-3.5 py-3 shadow-2xs sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5] ring-1 ring-indigo-100">
            <Wallet size={18} />
          </div>

          <div className="min-w-0">
            <h2 className="truncate text-sm font-extrabold text-[#20223A] sm:text-base">{amritStaticT("Event Payments")}</h2>
            <p className="truncate text-[11px] text-slate-500">
              {payments.length} payment record
              {payments.length === 1 ? "" : "s"} collected
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            aria-label={amritStaticT("Refresh payments")}
            className="flex size-9.5 shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] text-[#20223A] transition hover:bg-indigo-50 hover:text-[#4F46E5] disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin text-[#4F46E5]" : ""}
            />
          </button>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="hidden h-9.5 items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 text-xs font-bold text-white shadow-2xs transition hover:bg-[#4338CA] sm:inline-flex sm:text-sm"
          >
            <Plus size={16} />
            <span>{amritStaticT("Add Payment")}</span>
          </button>
        </div>
      </header>

      {/* Alerts */}
      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 sm:text-sm"
        >
          <div className="flex items-start gap-2">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label={amritStaticT("Dismiss error")}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center justify-between gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800 sm:text-sm"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>

          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label={amritStaticT("Dismiss success")}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* 3-Card Collection Summary */}
      <section className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <div className="rounded-2xl border border-[#20223A] bg-[#20223A] p-3.5 text-white shadow-sm sm:p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                Total Collection
              </p>
              <p className="mt-1 truncate text-xl font-extrabold tabular-nums text-emerald-400 sm:text-2xl">
                {currency(totalCollected)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-300">
                Across {payments.length} receipt
                {payments.length === 1 ? "" : "s"}
              </p>
            </div>
            <span className="flex size-9.5 shrink-0 items-center justify-center rounded-xl bg-white/10 text-indigo-200">
              <Wallet size={18} />
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:col-span-2 sm:gap-3.5">
          <div className="rounded-2xl border border-[#E6E3DC] bg-white p-3.5 shadow-2xs sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Cash Collected
              </span>
              <span className="flex size-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <CreditCard size={15} />
              </span>
            </div>
            <p className="mt-1.5 truncate text-base font-extrabold tabular-nums text-[#20223A] sm:text-xl">
              {currency(cashCollected)}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E6E3DC] bg-white p-3.5 shadow-2xs sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Online / UPI
              </span>
              <span className="flex size-8 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
                <ArrowDownLeft size={15} />
              </span>
            </div>
            <p className="mt-1.5 truncate text-base font-extrabold tabular-nums text-[#20223A] sm:text-xl">
              {currency(digitalCollected)}
            </p>
          </div>
        </div>
      </section>

      {/* Payment Records */}
      <section className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs">
        <div className="flex items-center justify-between gap-3 border-b border-[#E6E3DC] bg-[#FAF9F5] px-4 py-3 sm:px-5">
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#20223A] sm:text-sm">{amritStaticT("Payment History")}</h3>
            <p className="text-[11px] text-slate-500">
              View receipt details or print customer copies
            </p>
          </div>

          <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-[#4F46E5] ring-1 ring-indigo-200/70">
            {payments.length}
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-44 items-center justify-center gap-2 text-xs font-semibold text-slate-500 sm:text-sm">
            <LoaderCircle size={18} className="animate-spin text-[#4F46E5]" />
            <span>{amritStaticT("Loading payments...")}</span>
          </div>
        ) : payments.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5]">
              <Wallet size={28} />
            </div>

            <p className="mt-3 text-sm font-extrabold text-[#20223A]">
              No payments recorded yet
            </p>

            <p className="mx-auto mt-1 max-w-xs text-xs leading-5 text-slate-500">
              Record advance or settlement payments collected for this event.
            </p>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#4338CA] sm:text-sm"
            >
              <Plus size={16} />
              <span>{amritStaticT("Record First Payment")}</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E6E3DC]/70">
            {payments.map((payment) => {
              const receiver = employeeMap.get(
                String(payment.employeeId || payment.employee_id || "")
              );

              const deleting = String(deletingId) === String(payment.id);

              return (
                <article
                  key={payment.id}
                  className="p-3.5 transition hover:bg-[#FAF9F5]/60 sm:p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70">
                        <ArrowDownLeft size={19} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-extrabold text-[#20223A]">
                            {payment.customerName ||
                              payment.customer_name ||
                              "Customer"}
                          </p>

                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase text-[#4F46E5]">
                            {getPaymentMethodLabel(payment.method)}
                          </span>
                        </div>

                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
                          <UserRound size={11} className="shrink-0 text-slate-400" />
                          <span>Received by {receiver?.name || "—"}</span>
                        </p>

                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-400">
                          <span className="inline-flex items-center gap-1 font-medium text-slate-500">
                            <CalendarDays size={11} />
                            {displayDate(payment.date)}
                          </span>

                          {payment.createdAt || payment.created_at ? (
                            <span className="inline-flex items-center gap-1">
                              <Clock3 size={11} />
                              {displayDateTime(
                                payment.createdAt || payment.created_at
                              )}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <p className="shrink-0 text-base font-extrabold tabular-nums text-emerald-700 sm:text-lg">
                      +{currency(payment.amount)}
                    </p>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#E6E3DC]/70 pt-2.5 sm:flex sm:justify-end">
                    <button
                      type="button"
                      onClick={() => setSelectedPayment(payment)}
                      className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-3 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5] touch-manipulation"
                    >
                      <Eye size={14} />
                      <span>{amritStaticT("Details")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePrint(payment, receiver)}
                      className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-white px-3 text-xs font-bold text-[#20223A] transition hover:bg-[#FAF9F5] touch-manipulation"
                    >
                      <Printer size={14} />
                      <span>{amritStaticT("Receipt")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDelete(payment)}
                      disabled={deleting || Boolean(deletingId)}
                      className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3 text-xs font-bold text-rose-600 transition hover:bg-rose-100 disabled:opacity-50 touch-manipulation"
                    >
                      {deleting ? (
                        <LoaderCircle size={14} className="animate-spin" />
                      ) : (
                        <Trash2 size={14} />
                      )}
                      <span>{deleting ? amritStaticT("Deleting") : amritStaticT("Delete")}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Mobile Floating Add Payment Button (Positioned cleanly above bottom nav) */}
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        aria-label={amritStaticT("Add payment")}
        className="fixed bottom-[calc(82px+env(safe-area-inset-bottom))] right-4 z-30 inline-flex h-12 items-center gap-1.5 rounded-full bg-[#4F46E5] px-4.5 text-xs font-bold text-white shadow-lg shadow-indigo-950/25 transition hover:bg-[#4338CA] active:scale-95 touch-manipulation sm:hidden"
      >
        <Plus size={18} strokeWidth={2.5} />
        <span>{amritStaticT("Add Payment")}</span>
      </button>

      {/* Add Payment Modal */}
      {modalOpen && (
        <PaymentModal
          event={event}
          customers={customers}
          employees={employees}
          onClose={() => setModalOpen(false)}
          onSaved={handleSaved}
        />
      )}

      {/* Payment Details Modal */}
      {selectedPayment && (
        <PaymentDetailsModal
          payment={selectedPayment}
          receiver={employeeMap.get(
            String(
              selectedPayment.employeeId || selectedPayment.employee_id || ""
            )
          )}
          event={event}
          onClose={() => setSelectedPayment(null)}
          onPrint={handlePrint}
        />
      )}
    </div>
  );
}
