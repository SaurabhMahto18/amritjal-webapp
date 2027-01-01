import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  Banknote,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  LoaderCircle,
  ReceiptText,
  Save,
  Smartphone,
} from "lucide-react";

import { formatCurrency } from "../utils/invoiceUtils";
import { validateInvoicePayment } from "../services/invoiceValidation";

// ========================================
// HELPERS & CONSTANTS
// ========================================

const getTodayLocal = () => {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};

const PAYMENT_METHODS = [
  { value: "Cash", label: "Cash", icon: Banknote },
  { value: "UPI", label: "UPI", icon: Smartphone },
  { value: "Bank Transfer", label: "Bank", icon: CreditCard },
  { value: "Other", label: "Other", icon: IndianRupee },
];

const QUICK_PRESETS = [500, 1000, 2000];

const inputClass =
  "min-h-[44px] w-full min-w-0 rounded-xl border border-[#E6E3DC] bg-white px-3 text-sm font-medium text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 disabled:cursor-not-allowed disabled:bg-slate-100";

const labelClass =
  "mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#20223A]";

// ========================================
// INVOICE PAYMENT FORM
// ========================================

export default function InvoicePaymentForm({
  invoice,
  loading = false,
  onSubmit,
  onCancel,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [form, setForm] = useState({
    payment_amount: "",
    payment_date: getTodayLocal(),
    payment_method: "Cash",
    reference_number: "",
    notes: "",
  });

  const [error, setError] = useState("");

  const totalAmount = Number(invoice?.total_amount ?? invoice?.totalAmount ?? 0);
  const paidAmount = Number(
    invoice?.amount_paid ?? invoice?.paid_amount ?? invoice?.paidAmount ?? 0
  );
  const balance = Math.max(0, Number((totalAmount - paidAmount).toFixed(2)));

  const enteredAmount = Math.max(0, Number(form.payment_amount) || 0);
  const remainingAfterPayment = Math.max(
    0,
    Number((balance - enteredAmount).toFixed(2))
  );

  const validQuickChips = useMemo(
    () => QUICK_PRESETS.filter((amt) => amt < balance),
    [balance]
  );

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
    if (error) setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!invoice?.id) {
      setError("Invoice information is missing.");
      return;
    }

    const paymentError = validateInvoicePayment(form.payment_amount, balance);

    if (paymentError) {
      setError(paymentError);
      return;
    }

    if (!form.payment_date) {
      setError("Please select the payment date.");
      return;
    }

    if (typeof onSubmit !== "function") {
      setError("Payment submit handler is not configured.");
      return;
    }

    try {
      await onSubmit({
        invoice_id: invoice.id,
        payment_amount: Number(form.payment_amount),
        payment_date: form.payment_date,
        payment_method: form.payment_method,
        reference_number: form.reference_number.trim() || null,
        notes: form.notes.trim() || null,
      });
    } catch (submitError) {
      setError(
        submitError?.message ||
          "Unable to record payment. Please try again."
      );
    }
  };

  const invoiceLabel =
    invoice?.invoice_number != null
      ? `INV-${String(invoice.invoice_number).padStart(6, "0")}`
      : "Invoice";

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-[#20223A]">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-700 sm:text-sm"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Executive Invoice Snapshot */}
      <section className="overflow-hidden rounded-2xl border border-[#20223A]/15 bg-[#20223A] text-white shadow-xs">
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8.5 shrink-0 items-center justify-center rounded-xl bg-[#4F46E5] text-white">
              <ReceiptText size={16} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                Recording Payment For
              </p>
              <p className="text-sm font-extrabold tracking-tight text-white">
                {invoiceLabel}
              </p>
            </div>
          </div>

          {invoice?.customerName && (
            <span className="max-w-[45%] truncate rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-bold text-indigo-100">
              {invoice.customerName}
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 border-t border-white/10 bg-white/5">
          <div className="px-3 py-2.5 sm:px-4">
            <p className="text-[9px] font-bold uppercase tracking-wider text-indigo-200">{amritStaticT("Total")}</p>
            <p className="mt-0.5 text-xs font-extrabold tabular-nums text-white sm:text-sm">
              {formatCurrency(totalAmount)}
            </p>
          </div>

          <div className="border-l border-white/10 px-3 py-2.5 sm:px-4">
            <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-300">{amritStaticT("Paid")}</p>
            <p className="mt-0.5 text-xs font-extrabold tabular-nums text-emerald-400 sm:text-sm">
              {formatCurrency(paidAmount)}
            </p>
          </div>

          <div className="border-l border-white/10 bg-white/5 px-3 py-2.5 sm:px-4">
            <p className="text-[9px] font-bold uppercase tracking-wider text-amber-300">{amritStaticT("Balance Due")}</p>
            <p className="mt-0.5 text-xs font-extrabold tabular-nums text-amber-400 sm:text-sm">
              {formatCurrency(balance)}
            </p>
          </div>
        </div>
      </section>

      {balance <= 0 ? (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-800 sm:text-sm">
          <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
          <span>
            This invoice is fully paid. No additional payment is required.
          </span>
        </div>
      ) : (
        <div className="space-y-4 rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/70 p-3.5 sm:p-4">
          {/* Payment Mode Selector Pills */}
          <div>
            <span className={labelClass}>{amritStaticT("Payment Method") + " "}<span className="text-rose-600">*</span>
            </span>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PAYMENT_METHODS.map((method) => {
                const Icon = method.icon;
                const active = form.payment_method === method.value;

                return (
                  <button
                    key={method.value}
                    type="button"
                    disabled={loading}
                    onClick={() => updateField("payment_method", method.value)}
                    className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition touch-manipulation ${
                      active
                        ? "border-[#4F46E5] bg-[#4F46E5] text-white shadow-2xs"
                        : "border-[#E6E3DC] bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-[#20223A]"
                    }`}
                  >
                    <Icon size={14} />
                    <span>{amritStaticT(method.label)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Payment Amount & Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>{amritStaticT("Payment Amount (₹)") + " "}<span className="text-rose-600">*</span>
              </label>

              <div className="relative">
                <IndianRupee
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#4F46E5]"
                />
                <input
                  type="number"
                  min="0.01"
                  max={balance}
                  step="0.01"
                  inputMode="decimal"
                  disabled={loading}
                  className={`${inputClass} pl-9 text-base font-extrabold tabular-nums`}
                  value={form.payment_amount}
                  onChange={(event) =>
                    updateField("payment_amount", event.target.value)
                  }
                  placeholder="0.00"
                  required
                />
              </div>

              {/* Quick Balance Chips */}
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    updateField("payment_amount", balance.toFixed(2))
                  }
                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-[#4F46E5] transition hover:bg-indigo-100 touch-manipulation"
                >{amritStaticT("Full (")}{formatCurrency(balance)})
                </button>

                {balance > 10 && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      updateField("payment_amount", (balance / 2).toFixed(2))
                    }
                    className="rounded-lg border border-[#E6E3DC] bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 transition hover:border-indigo-200 hover:text-[#4F46E5] touch-manipulation"
                  >
                    50% ({formatCurrency(balance / 2)})
                  </button>
                )}

                {validQuickChips.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    disabled={loading}
                    onClick={() => updateField("payment_amount", String(amt))}
                    className="rounded-lg border border-[#E6E3DC] bg-white px-2 py-1 text-[11px] font-bold text-slate-600 transition hover:border-indigo-200 hover:text-[#4F46E5] touch-manipulation"
                  >
                    ₹{amt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className={labelClass}>{amritStaticT("Payment Date") + " "}<span className="text-rose-600">*</span>
              </label>

              <div className="relative">
                <input
                  type="date"
                  max={getTodayLocal()}
                  disabled={loading}
                  className={`${inputClass} pr-9`}
                  value={form.payment_date}
                  onChange={(event) =>
                    updateField("payment_date", event.target.value)
                  }
                  required
                />
                <CalendarDays
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#4F46E5]"
                />
              </div>

              {enteredAmount > 0 && (
                <p className="mt-2 text-[11px] font-semibold text-slate-500">
                  Remaining after payment:{" "}
                  <strong
                    className={
                      remainingAfterPayment === 0
                        ? "text-emerald-700"
                        : "text-amber-700"
                    }
                  >
                    {formatCurrency(remainingAfterPayment)}
                  </strong>
                </p>
              )}
            </div>
          </div>

          {/* Reference Number */}
          <div>
            <label className={labelClass}>{amritStaticT("Transaction / Reference Number")}{" "}
              <span className="font-normal lowercase text-slate-400">{amritStaticT("(optional)")}</span>
            </label>

            <input
              type="text"
              disabled={loading}
              className={inputClass}
              value={form.reference_number}
              onChange={(event) =>
                updateField("reference_number", event.target.value)
              }
              placeholder={amritStaticT("UPI ID, UTR number, or cheque reference")}
            />
          </div>

          {/* Payment Notes */}
          <div>
            <label className={labelClass}>{amritStaticT("Payment Notes")}{" "}
              <span className="font-normal lowercase text-slate-400">{amritStaticT("(optional)")}</span>
            </label>

            <textarea
              rows={2}
              disabled={loading}
              className="w-full resize-y rounded-xl border border-[#E6E3DC] bg-white px-3.5 py-2.5 text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 disabled:bg-slate-100"
              value={form.notes}
              onChange={(event) => updateField("notes", event.target.value)}
              placeholder="Optional payment remarks..."
            />
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:justify-end">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="min-h-[44px] w-full rounded-xl border border-[#E6E3DC] bg-white px-5 text-xs font-semibold text-[#20223A] transition hover:bg-[#FAF9F5] disabled:opacity-60 touch-manipulation sm:w-auto sm:text-sm"
          >{amritStaticT("Cancel")}</button>
        )}

        {balance > 0 && (
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-6 text-xs font-bold text-white shadow-sm transition hover:bg-[#4338CA] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 touch-manipulation sm:w-auto sm:text-sm"
          >
            {loading ? (
              <>
                <LoaderCircle size={16} className="animate-spin" />
                <span>{amritStaticT("Recording Payment...")}</span>
              </>
            ) : (
              <>
                <Save size={16} />
                <span>{amritStaticT("Record Payment")}</span>
              </>
            )}
          </button>
        )}
      </div>
    </form>
  );
}
