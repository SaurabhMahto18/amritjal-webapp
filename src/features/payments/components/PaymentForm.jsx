import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useMemo, useState } from "react";
import {
  Banknote,
  Building2,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  Hash,
  IndianRupee,
  LoaderCircle,
  MoreHorizontal,
  Save,
  Smartphone,
  UserCheck,
  UserRound,
  Wallet,
} from "lucide-react";

const PAYMENT_METHODS = [
  { value: "cash", label: "Cash", icon: Banknote },
  { value: "upi", label: "UPI", icon: Smartphone },
  { value: "bank_transfer", label: "Bank Transfer", icon: Building2 },
  { value: "card", label: "Card", icon: CreditCard },
  { value: "cheque", label: "Cheque", icon: FileCheck2 },
  { value: "wallet", label: "Wallet", icon: Wallet },
  { value: "other", label: "Other", icon: MoreHorizontal },
];

const QUICK_AMOUNTS = [100, 200, 500, 1000, 2000];

const getToday = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

/**
 * Reusable payment form.
 *
 * Props:
 * customers: [{ id, name, phone, dueAmount? }]
 * employees: [{ id, name, phone }]
 * initialValues: optional initial payment values
 * onSubmit: async function receiving
 * {
 *   customerId,
 *   employeeId,
 *   amount,
 *   date,
 *   method,
 *   referenceNo,
 *   notes
 * }
 * onCancel: optional cancel callback
 */
export default function PaymentForm({
  customers = [],
  employees = [],
  initialValues = {},
  onSubmit,
  onCancel,
  submitLabel = "Save Payment",
  submitting = false,
  error = "",
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [form, setForm] = useState({
    customerId: initialValues.customerId || "",
    employeeId: initialValues.employeeId || "",
    amount:
      initialValues.amount !== undefined
        ? String(initialValues.amount)
        : "",
    date: initialValues.date || getToday(),
    method: initialValues.method || "cash",
    referenceNo: initialValues.referenceNo || "",
    notes: initialValues.notes || "",
  });

  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    setForm({
      customerId: initialValues.customerId || "",
      employeeId: initialValues.employeeId || "",
      amount:
        initialValues.amount !== undefined
          ? String(initialValues.amount)
          : "",
      date: initialValues.date || getToday(),
      method: initialValues.method || "cash",
      referenceNo: initialValues.referenceNo || "",
      notes: initialValues.notes || "",
    });
  }, [
    initialValues.customerId,
    initialValues.employeeId,
    initialValues.amount,
    initialValues.date,
    initialValues.method,
    initialValues.referenceNo,
    initialValues.notes,
  ]);

  const selectedCustomer = useMemo(
    () => customers.find((customer) => customer.id === form.customerId),
    [customers, form.customerId]
  );

  const selectedEmployee = useMemo(
    () => employees.find((employee) => employee.id === form.employeeId),
    [employees, form.employeeId]
  );

  const selectedMethodObj = useMemo(
    () => PAYMENT_METHODS.find((m) => m.value === form.method),
    [form.method]
  );

  const customerDue = Number(
    selectedCustomer?.dueAmount ?? selectedCustomer?.totalDue ?? 0
  );

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setFieldErrors((current) => ({
      ...current,
      [field]: "",
    }));
  };

  const validate = () => {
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
      errors.amount = "Amount must be greater than zero.";
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) {
      errors.date = "Please select a valid payment date.";
    } else {
      const parsed = new Date(`${form.date}T00:00:00`);

      if (
        Number.isNaN(parsed.getTime()) ||
        parsed.toISOString().slice(0, 10) !== form.date
      ) {
        errors.date = "Please select a valid payment date.";
      } else if (form.date > getToday()) {
        errors.date = "Payment date cannot be in the future.";
      }
    }

    if (!PAYMENT_METHODS.some((item) => item.value === form.method)) {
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

    if (submitting || !validate()) return;
    if (typeof onSubmit !== "function") return;

    await onSubmit({
      customerId: form.customerId,
      employeeId: form.employeeId || null,
      amount: Number(form.amount),
      date: form.date,
      method: form.method,
      referenceNo: form.referenceNo.trim(),
      notes: form.notes.trim(),
    });
  };

  const inputClass =
    "h-11 w-full rounded-xl border border-[#E6E3DC] bg-white px-3.5 text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 disabled:cursor-not-allowed disabled:bg-slate-50";

  const labelClass = "mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#20223A]";

  const showError = (message) =>
    message ? (
      <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
        {message}
      </p>
    ) : null;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700 sm:text-sm"
        >
          {error}
        </div>
      )}

      {/* Section 1: Customer & Receiver */}
      <section className="space-y-4 rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/60 p-4 sm:p-5">
        <div className="flex items-center justify-between border-b border-[#E6E3DC] pb-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#20223A]">{amritStaticT("1. Payer & Collector")}</h3>
          <span className="text-[11px] font-medium text-slate-400">
            Required fields marked *
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Customer */}
          <div>
            <label htmlFor="payment-customer" className={labelClass}>{amritStaticT("Customer") + " "}<span className="text-red-600">*</span>
            </label>

            <div className="relative">
              <UserRound
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <select
                id="payment-customer"
                value={form.customerId}
                onChange={(event) =>
                  updateField("customerId", event.target.value)
                }
                aria-invalid={Boolean(fieldErrors.customerId)}
                className={`${inputClass} pl-10`}
                disabled={submitting}
              >
                <option value="">{amritStaticT("Select a customer")}</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                    {customer.phone ? ` — ${customer.phone}` : ""}
                  </option>
                ))}
              </select>
            </div>

            {showError(fieldErrors.customerId)}

            {customers.length === 0 && (
              <p className="mt-1.5 text-xs text-amber-700">
                No customers are available. Add an active customer first.
              </p>
            )}
          </div>

          {/* Received By */}
          <div>
            <label htmlFor="payment-employee" className={labelClass}>{amritStaticT("Received By")}{" "}
              <span className="font-normal lowercase text-slate-400">{amritStaticT("(optional)")}</span>
            </label>

            <div className="relative">
              <UserCheck
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <select
                id="payment-employee"
                value={form.employeeId}
                onChange={(event) =>
                  updateField("employeeId", event.target.value)
                }
                className={`${inputClass} pl-10`}
                disabled={submitting}
              >
                <option value="">Direct / Admin</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.name}
                    {employee.phone ? ` — ${employee.phone}` : ""}
                  </option>
                ))}
              </select>
            </div>

            {employees.length === 0 && (
              <p className="mt-1.5 text-xs text-slate-500">
                No active employees available.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Section 2: Amount, Date & Mode */}
      <section className="space-y-4 rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/60 p-4 sm:p-5">
        <div className="flex items-center justify-between border-b border-[#E6E3DC] pb-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#20223A]">{amritStaticT("2. Amount & Payment Mode")}</h3>
          {form.amount !== "" && Number(form.amount) > 0 && (
            <span className="rounded-lg bg-emerald-50 px-2.5 py-0.5 text-xs font-bold tabular-nums text-emerald-700 ring-1 ring-emerald-200/70">
              {formatCurrency(form.amount)}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Amount */}
          <div>
            <label htmlFor="payment-amount" className={labelClass}>{amritStaticT("Amount (₹)") + " "}<span className="text-red-600">*</span>
            </label>

            <div className="relative">
              <IndianRupee
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="payment-amount"
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={(event) => updateField("amount", event.target.value)}
                placeholder="0.00"
                aria-invalid={Boolean(fieldErrors.amount)}
                className={`${inputClass} pl-10 font-bold tabular-nums`}
                disabled={submitting}
              />
            </div>

            {showError(fieldErrors.amount)}

            {/* Quick Amount Presets */}
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {customerDue > 0 && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => updateField("amount", String(customerDue))}
                  className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                >{amritStaticT("Due: ₹")}{customerDue}
                </button>
              )}
              {QUICK_AMOUNTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={submitting}
                  onClick={() => updateField("amount", String(preset))}
                  className="rounded-lg border border-[#E6E3DC] bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5] disabled:opacity-50"
                >
                  +₹{preset}
                </button>
              ))}
            </div>
          </div>

          {/* Date */}
          <div>
            <label htmlFor="payment-date" className={labelClass}>{amritStaticT("Payment Date") + " "}<span className="text-red-600">*</span>
            </label>

            <div className="relative">
              <CalendarDays
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="payment-date"
                type="date"
                max={getToday()}
                value={form.date}
                onChange={(event) => updateField("date", event.target.value)}
                aria-invalid={Boolean(fieldErrors.date)}
                className={`${inputClass} pl-10`}
                disabled={submitting}
              />
            </div>

            {showError(fieldErrors.date)}
          </div>
        </div>

        {/* Payment Mode */}
        <fieldset>
          <legend className={labelClass}>{amritStaticT("Payment Mode") + " "}<span className="text-red-600">*</span>
          </legend>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {PAYMENT_METHODS.map((method) => {
              const selected = form.method === method.value;
              const Icon = method.icon;

              return (
                <button
                  key={method.value}
                  type="button"
                  aria-pressed={selected}
                  disabled={submitting}
                  onClick={() => updateField("method", method.value)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition disabled:opacity-50 sm:text-sm ${
                    selected
                      ? "border-[#4F46E5] bg-indigo-50/80 text-[#4F46E5] ring-2 ring-indigo-100"
                      : "border-[#E6E3DC] bg-white text-[#20223A] hover:bg-[#FAF9F5]"
                  }`}
                >
                  {selected ? (
                    <CheckCircle2 size={16} className="shrink-0 text-[#4F46E5]" />
                  ) : (
                    <Icon size={16} className="shrink-0 text-slate-400" />
                  )}
                  <span className="truncate">{amritStaticT(method.label)}</span>
                </button>
              );
            })}
          </div>

          {showError(fieldErrors.method)}
        </fieldset>
      </section>

      {/* Section 3: Reference & Notes */}
      <section className="space-y-4 rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/60 p-4 sm:p-5">
        <div className="border-b border-[#E6E3DC] pb-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#20223A]">{amritStaticT("3. Additional Details")}</h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Reference No */}
          <div>
            <label htmlFor="payment-reference" className={labelClass}>{amritStaticT("Reference / UTR No.")}{" "}
              <span className="font-normal lowercase text-slate-400">{amritStaticT("(optional)")}</span>
            </label>

            <div className="relative">
              <Hash
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="payment-reference"
                type="text"
                maxLength={120}
                value={form.referenceNo}
                onChange={(event) =>
                  updateField("referenceNo", event.target.value)
                }
                placeholder={amritStaticT("UPI ID, cheque no., etc.")}
                aria-invalid={Boolean(fieldErrors.referenceNo)}
                className={`${inputClass} pl-10`}
                disabled={submitting}
              />
            </div>

            {showError(fieldErrors.referenceNo)}
          </div>

          {/* Notes */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="payment-notes" className={`${labelClass} mb-0`}>{amritStaticT("Notes")}{" "}
                <span className="font-normal lowercase text-slate-400">{amritStaticT("(optional)")}</span>
              </label>
              <span className="text-[11px] text-slate-400">
                {form.notes.length}/500
              </span>
            </div>

            <textarea
              id="payment-notes"
              rows={2}
              maxLength={500}
              value={form.notes}
              onChange={(event) => updateField("notes", event.target.value)}
              placeholder="Remark or billing note..."
              aria-invalid={Boolean(fieldErrors.notes)}
              className="w-full resize-y rounded-xl border border-[#E6E3DC] bg-white px-3.5 py-2.5 text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 disabled:cursor-not-allowed disabled:bg-slate-50"
              disabled={submitting}
            />

            {showError(fieldErrors.notes)}
          </div>
        </div>
      </section>

      {/* Live Payment Summary Card */}
      {selectedCustomer && (
        <div className="rounded-2xl border border-[#20223A]/15 bg-[#20223A] p-4 text-white shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-200">{amritStaticT("Payment Summary")}</p>
            <span className="rounded-lg bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-indigo-100">
              {selectedMethodObj?.label || "Cash"}
            </span>
          </div>

          <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <p className="truncate text-base font-bold text-white">
                {selectedCustomer.name}
              </p>
              <p className="mt-0.5 text-xs text-slate-300">
                {selectedCustomer.phone || "No phone number"}
                {selectedEmployee ? ` • Collected by ${selectedEmployee.name}` : ""}
              </p>
            </div>

            <div className="flex items-center gap-2 border-t border-white/10 pt-2.5 sm:border-t-0 sm:pt-0">
              <Wallet size={18} className="text-emerald-400" />
              <strong className="text-xl font-extrabold tabular-nums text-emerald-400 sm:text-2xl">
                {formatCurrency(form.amount)}
              </strong>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-col-reverse gap-3 border-t border-[#E6E3DC] pt-4 sm:flex-row sm:justify-end">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="rounded-xl border border-[#E6E3DC] bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-[#FAF9F5] disabled:opacity-50"
          >{amritStaticT("Cancel")}</button>
        )}

        <button
          type="submit"
          disabled={submitting || customers.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4338CA] focus:outline-none focus:ring-4 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <LoaderCircle size={17} className="animate-spin" />
          ) : (
            <Save size={17} />
          )}
          {submitting ? amritStaticT("Saving...") : submitLabel}
        </button>
      </div>
    </form>
  );
}
