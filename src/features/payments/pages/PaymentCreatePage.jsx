import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  CreditCard,
  LoaderCircle,
  Save,
  UserRound,
  Wallet,
  IndianRupee,
  Sparkles,
  Hash,
} from "lucide-react";

import paymentService from "../services/paymentService";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const today = () => {
  const now = new Date();
  const localDate = new Date(
    now.getTime() - now.getTimezoneOffset() * 60000
  );
  return localDate.toISOString().slice(0, 10);
};

const paymentMethods = [
  { value: "cash", label: "Cash", description: "Direct cash received" },
  { value: "upi", label: "UPI", description: "GPay, PhonePe, QR" },
  {
    value: "bank_transfer",
    label: "Bank Transfer",
    description: "NEFT / IMPS / RTGS",
  },
  { value: "other", label: "Other", description: "Cheque or wallet" },
];

export default function PaymentCreatePage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [customerSearch, setCustomerSearch] = useState("");

  const [form, setForm] = useState({
    customerId: "",
    amount: "",
    date: today(),
    method: "cash",
    referenceNo: "",
    notes: "",
  });

  const loadCustomers = useCallback(async () => {
    setLoadingCustomers(true);
    setError("");

    try {
      const result = await paymentService.getCustomers();
      setCustomers(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(err.message || "Unable to load customers.");
    } finally {
      setLoadingCustomers(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const filteredCustomers = customers.filter((customer) => {
    const term = customerSearch.trim().toLowerCase();

    return (
      !term ||
      (customer.name || "").toLowerCase().includes(term) ||
      (customer.phone || "").toLowerCase().includes(term)
    );
  });

  const selectedCustomer = customers.find(
    (customer) => String(customer.id) === String(form.customerId)
  );

  const customerDue = Math.max(
    0,
    Number(
      selectedCustomer?.due ??
        selectedCustomer?.totalDue ??
        selectedCustomer?.total_due ??
        0
    )
  );

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));

    setFieldErrors((current) => ({
      ...current,
      [field]: "",
    }));

    setError("");
  };

  const validateForm = () => {
    const errors = {};
    const amount = Number(form.amount);

    if (!form.customerId) {
      errors.customerId = "Please select a customer.";
    }

    if (
      form.amount.trim() === "" ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      errors.amount = "Enter an amount greater than zero.";
    }

    if (!form.date || !/^\d{4}-\d{2}-\d{2}$/.test(form.date)) {
      errors.date = "Please select a valid payment date.";
    } else {
      const [year, month, day] = form.date.split("-").map(Number);
      const parsedDate = new Date(year, month - 1, day);
      const isRealDate =
        Number.isInteger(year) &&
        Number.isInteger(month) &&
        Number.isInteger(day) &&
        parsedDate.getFullYear() === year &&
        parsedDate.getMonth() === month - 1 &&
        parsedDate.getDate() === day;

      if (!isRealDate) {
        errors.date = "Please select a valid payment date.";
      }
    }

    if (form.date && form.date > today()) {
      errors.date = "Payment date cannot be in the future.";
    }

    if (!paymentMethods.some((method) => method.value === form.method)) {
      errors.method = "Please select a valid payment method.";
    }

    if (form.referenceNo.length > 120) {
      errors.referenceNo = "Reference number cannot exceed 120 characters.";
    }

    if (form.notes.length > 500) {
      errors.notes = "Notes cannot exceed 500 characters.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!validateForm()) {
      return;
    }

    setSaving(true);

    try {
      const payment = await paymentService.createPayment({
        customerId: form.customerId,
        amount: Number(form.amount),
        date: form.date,
        method: form.method,
        referenceNo: form.referenceNo.trim(),
        notes: form.notes.trim(),
      });

      navigate("/payments", {
        replace: true,
        state: {
          success: `Payment of ${currency(
            payment.amount
          )} recorded successfully.`,
          newPaymentId: payment.id,
        },
      });
    } catch (err) {
      setError(
        err.message || "Unable to record payment. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 text-xs sm:text-sm font-bold text-[#20223A] outline-none transition placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10";

  const fieldLabel =
    "mb-1.5 block text-xs font-extrabold text-[#20223A]";

  const fieldError = (message) =>
    message ? (
      <p className="mt-1.5 text-xs font-medium text-rose-600" role="alert">
        {message}
      </p>
    ) : null;

  return (
    <main className="min-h-screen bg-[#FAF9F5] px-3.5 py-5 font-sans text-[#20223A] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-4 sm:space-y-5">
        {/* EXECUTIVE DARK HERO HEADER */}
        <header className="relative overflow-hidden rounded-[22px] sm:rounded-[26px] border border-[#2E3154] bg-gradient-to-br from-[#20223A] via-[#282B4A] to-[#1A1C30] p-4 text-white shadow-[0_12px_32px_rgba(32,34,58,0.12)] sm:p-6">
          <div className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-indigo-500/20 blur-2xl" />

          <div className="relative flex items-center gap-3.5">
            <Link
              to="/payments"
              aria-label="Back to payments"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
            >
              <ArrowLeft size={18} />
            </Link>

            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
                <Sparkles size={10} aria-hidden="true" />
                Collection Entry
              </span>
              <h1 className="mt-1 text-lg sm:text-2xl font-extrabold tracking-tight text-white">{amritStaticT("Record Payment")}</h1>
              <p className="mt-0.5 text-xs text-slate-300">
                Amrit Jal · Log a customer collection & generate receipt
              </p>
            </div>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-xs sm:text-sm font-medium text-rose-900"
          >
            <CircleAlert size={18} className="mt-0.5 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <form data-aj-mobile-form="payment"
          onSubmit={handleSubmit}
          noValidate
          className="overflow-hidden rounded-[22px] sm:rounded-[26px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]"
        >
          <div className="border-b border-[#F1EFEA] px-5 py-4 sm:px-7">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700">
                <Wallet size={20} />
              </span>

              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-[#20223A]">{amritStaticT("Payment Details")}</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Select customer, enter amount collected, and choose payment mode.
                </p>
              </div>
            </div>
          </div>

          <div data-aj-mobile-field-grid="payment" className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 sm:p-7">
            <div className="sm:col-span-2">
              <label htmlFor="customerSearch" className={fieldLabel}>{amritStaticT("Find Customer")}</label>

              <input
                id="customerSearch"
                type="search"
                value={customerSearch}
                onChange={(event) => setCustomerSearch(event.target.value)}
                placeholder={amritStaticT("Search by customer name or phone...")}
                className={`${inputClass} mb-3.5`}
              />

              <label htmlFor="customerId" className={fieldLabel}>{amritStaticT("Customer") + " "}<span className="text-rose-600">*</span>
              </label>

              <div className="relative">
                <UserRound
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <select
                  id="customerId"
                  value={form.customerId}
                  onChange={(event) =>
                    updateField("customerId", event.target.value)
                  }
                  disabled={loadingCustomers}
                  aria-invalid={Boolean(fieldErrors.customerId)}
                  className={`${inputClass} appearance-none pl-10 disabled:opacity-60`}
                >
                  <option value="">
                    {loadingCustomers
                      ? amritStaticT("Loading customers...")
                      : amritStaticT("Select a customer")}
                  </option>

                  {filteredCustomers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                      {customer.phone ? ` — ${customer.phone}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              {fieldError(fieldErrors.customerId)}

              {!loadingCustomers && customers.length === 0 && (
                <p className="mt-2 text-xs font-medium text-amber-800">
                  No active customers found. Add or activate a customer first.
                </p>
              )}

              {!loadingCustomers &&
                customerSearch.trim() !== "" &&
                filteredCustomers.length === 0 && (
                  <p className="mt-2 text-xs text-slate-500">
                    No customers match your search.
                  </p>
                )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="amount" className="text-xs font-extrabold text-[#20223A]">{amritStaticT("Amount (₹)") + " "}<span className="text-rose-600">*</span>
                </label>

                {customerDue > 0 && (
                  <button
                    type="button"
                    onClick={() => updateField("amount", String(customerDue))}
                    className="text-[11px] font-extrabold text-indigo-700 hover:underline"
                  >{amritStaticT("Settle Full Due (")}{currency(customerDue)})
                  </button>
                )}
              </div>

              <div className="relative">
                <IndianRupee
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="amount"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={(event) =>
                    updateField("amount", event.target.value)
                  }
                  placeholder="0.00"
                  aria-invalid={Boolean(fieldErrors.amount)}
                  className={`${inputClass} pl-9 text-base font-extrabold tabular-nums`}
                />
              </div>

              {fieldError(fieldErrors.amount)}

              {/* Quick Amount Chips */}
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

            <div>
              <label htmlFor="date" className={fieldLabel}>{amritStaticT("Payment Date") + " "}<span className="text-rose-600">*</span>
              </label>

              <div className="relative">
                <CalendarDays
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="date"
                  type="date"
                  value={form.date}
                  max={today()}
                  onChange={(event) =>
                    updateField("date", event.target.value)
                  }
                  aria-invalid={Boolean(fieldErrors.date)}
                  className={`${inputClass} pl-10`}
                />
              </div>

              {fieldError(fieldErrors.date)}
            </div>

            <div className="sm:col-span-2">
              <label className={fieldLabel}>{amritStaticT("Payment Mode") + " "}<span className="text-rose-600">*</span>
              </label>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {paymentMethods.map((method) => {
                  const selected = form.method === method.value;

                  return (
                    <button
                      key={method.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => updateField("method", method.value)}
                      className={`rounded-2xl border p-3.5 text-left transition active:scale-95 ${
                        selected
                          ? "border-indigo-600 bg-indigo-50/80 ring-2 ring-indigo-500/15"
                          : "border-[#E6E4DD] bg-[#FAF9F5] hover:border-slate-300 hover:bg-white"
                      }`}
                    >
                      <span className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#20223A]">
                        <CreditCard
                          size={16}
                          className={
                            selected ? "text-indigo-700" : "text-slate-400"
                          }
                        />
                        <span>{amritStaticT(method.label)}</span>
                        {selected && (
                          <CheckCircle2
                            size={15}
                            className="ml-auto text-indigo-700"
                          />
                        )}
                      </span>

                      <span className="mt-1 block text-[11px] text-slate-500">
                        {method.description}
                      </span>
                    </button>
                  );
                })}
              </div>

              {fieldError(fieldErrors.method)}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="referenceNo" className={fieldLabel}>{amritStaticT("Transaction / Reference No.")}{" "}
                <span className="font-normal text-slate-400">{amritStaticT("(Optional)")}</span>
              </label>

              <div className="relative">
                <Hash
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="referenceNo"
                  type="text"
                  maxLength={120}
                  value={form.referenceNo}
                  onChange={(event) =>
                    updateField("referenceNo", event.target.value)
                  }
                  placeholder={amritStaticT("UPI transaction ID, UTR, or cheque number...")}
                  className={`${inputClass} pl-9`}
                />
              </div>
              {fieldError(fieldErrors.referenceNo)}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="notes" className={fieldLabel}>{amritStaticT("Notes")}{" "}
                <span className="font-normal text-slate-400">{amritStaticT("(Optional)")}</span>
              </label>

              <textarea
                id="notes"
                rows={2}
                maxLength={500}
                value={form.notes}
                onChange={(event) =>
                  updateField("notes", event.target.value)
                }
                placeholder="Additional payment remarks..."
                aria-invalid={Boolean(fieldErrors.notes)}
                className="w-full resize-y rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 py-2.5 text-xs sm:text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
              />

              <div className="mt-1 flex items-center justify-between">
                {fieldError(fieldErrors.notes)}
                <p className="ml-auto text-[10px] font-semibold text-slate-400 tabular-nums">
                  {form.notes.length}/500
                </p>
              </div>
            </div>

            {/* Live Selected Customer & Receipt Preview */}
            {selectedCustomer && (
              <div className="sm:col-span-2 rounded-2xl border border-indigo-100 bg-gradient-to-r from-[#EEF0FF]/80 to-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">
                      Selected Customer
                    </p>

                    <p className="mt-0.5 text-sm sm:text-base font-extrabold text-[#20223A]">
                      {selectedCustomer.name}
                    </p>

                    <p className="mt-0.5 text-xs text-slate-500">
                      {selectedCustomer.phone || "No phone number"}
                      {customerDue > 0 && (
                        <span className="ml-2 font-bold text-rose-600">
                          · Current Due: {currency(customerDue)}
                        </span>
                      )}
                    </p>
                  </div>

                  {Number(form.amount) > 0 && (
                    <div className="rounded-xl border border-emerald-200/80 bg-emerald-50 px-3.5 py-2 text-right">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                        Receipt Amount
                      </p>
                      <p className="mt-0.5 text-lg font-extrabold text-emerald-700 tabular-nums">
                        {currency(form.amount)}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div data-aj-mobile-form-actions className="flex flex-col-reverse gap-2.5 border-t border-[#F1EFEA] bg-[#FAF9F5] px-5 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-7">
            <button
              type="button"
              onClick={() => navigate("/payments")}
              disabled={saving}
              className="h-11 rounded-xl border border-[#E6E4DD] bg-white px-5 text-xs sm:text-sm font-bold text-[#20223A] transition hover:bg-slate-100 disabled:opacity-50"
            >{amritStaticT("Cancel")}</button>

            <button
              type="submit"
              disabled={saving || loadingCustomers || customers.length === 0}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-95 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              <span>{saving ? amritStaticT("Saving Payment...") : amritStaticT("Save Payment")}</span>
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
