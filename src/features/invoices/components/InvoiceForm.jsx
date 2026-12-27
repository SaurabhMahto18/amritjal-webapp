import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  IndianRupee,
  LoaderCircle,
  Package,
  Phone,
  ReceiptText,
  Save,
  Search,
  Tag,
  UserRound,
} from "lucide-react";

import {
  calculateItemsSubtotal,
  formatCurrency,
  toNumber,
  validateBillingPeriod,
} from "../utils/invoiceUtils";

// ========================================
// HELPERS
// ========================================

const formatLocalISO = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getToday = () => formatLocalISO(new Date());

const getDatePresets = () => {
  const now = new Date();
  const todayStr = formatLocalISO(now);

  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 6);

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

  return [
    { label: "Today", start: todayStr, end: todayStr },
    { label: "Last 7 Days", start: formatLocalISO(sevenDaysAgo), end: todayStr },
    { label: "This Month", start: formatLocalISO(monthStart), end: todayStr },
    {
      label: "Last Month",
      start: formatLocalISO(prevMonthStart),
      end: formatLocalISO(prevMonthEnd),
    },
  ];
};

const formatDisplayDate = (value) => {
  if (!value) return "—";
  const [year, month, day] = String(value).slice(0, 10).split("-");
  if (!year || !month || !day) return String(value);
  return `${day}/${month}/${year}`;
};

const initialForm = {
  customer_id: "",
  invoice_date: getToday(),
  period_start: "",
  period_end: "",
  discount_amount: "0",
  tax_amount: "0",
  notes: "",
};

const getId = (value) => String(value ?? "");

const getDeliveryAmount = (delivery) => {
  if (delivery.amount !== null && delivery.amount !== undefined) {
    return toNumber(delivery.amount);
  }

  return toNumber(delivery.jar_quantity) * toNumber(delivery.jar_rate);
};

// ========================================
// STYLES & SHARED COMPONENTS
// ========================================

const inputClass =
  "mt-1.5 block min-h-[44px] w-full min-w-0 rounded-xl border border-[#E6E3DC] bg-white px-3 text-sm font-medium text-[#20223A] outline-none transition placeholder:text-slate-400 hover:border-indigo-200 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 disabled:cursor-not-allowed disabled:bg-slate-100";

const labelClass =
  "block text-[11px] font-bold uppercase tracking-wide text-[#20223A]";

function SectionHeading({ icon: Icon, step, title, description }) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <div className="flex size-9.5 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5] ring-1 ring-indigo-100">
        <Icon size={18} strokeWidth={2} />
      </div>

      <div className="min-w-0 pt-0.5">
        {step && (
          <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#4F46E5]">
            {step}
          </span>
        )}
        <h2 className="text-sm font-extrabold leading-5 text-[#20223A] sm:text-base">
          {title}
        </h2>

        {description && (
          <p className="mt-0.5 text-[11px] leading-4 text-slate-500 sm:text-xs">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

function FormSection({ children, className = "" }) {
  return (
    <section
      className={`min-w-0 rounded-2xl border border-[#E6E3DC] bg-white p-3.5 shadow-2xs sm:p-6 ${className}`}
    >
      {children}
    </section>
  );
}

// ========================================
// INVOICE FORM COMPONENT
// ========================================

export default function InvoiceForm({
  customers = [],
  deliveries = [],
  settings = {},
  initialValues = {},
  loading = false,
  submitLabel = "Create Invoice",
  onSubmit,
  onCancel,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [form, setForm] = useState(() => ({
    ...initialForm,
    ...initialValues,
  }));

  const [customerQuery, setCustomerQuery] = useState("");
  const [error, setError] = useState("");

  const datePresets = useMemo(() => getDatePresets(), []);

  useEffect(() => {
    setForm({
      ...initialForm,
      ...initialValues,
    });
  }, [initialValues]);

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    if (error) setError("");
  };

  // Filter customers by search term while always keeping selected customer visible
  const visibleCustomers = useMemo(() => {
    const term = customerQuery.trim().toLowerCase();
    if (!term) return customers;

    return customers.filter((c) => {
      if (getId(c.id) === getId(form.customer_id)) return true;
      return (
        String(c.name || "").toLowerCase().includes(term) ||
        String(c.code || "").toLowerCase().includes(term) ||
        String(c.phone || "").includes(term)
      );
    });
  }, [customers, customerQuery, form.customer_id]);

  const filteredDeliveries = useMemo(() => {
    if (!form.customer_id) return [];

    return deliveries.filter((delivery) => {
      if (getId(delivery.customer_id) !== getId(form.customer_id)) {
        return false;
      }

      if (form.period_start && delivery.delivery_date < form.period_start) {
        return false;
      }

      if (form.period_end && delivery.delivery_date > form.period_end) {
        return false;
      }

      return true;
    });
  }, [deliveries, form.customer_id, form.period_start, form.period_end]);

  const subtotal = useMemo(
    () =>
      calculateItemsSubtotal(
        filteredDeliveries.map((delivery) => ({
          amount: getDeliveryAmount(delivery),
        }))
      ),
    [filteredDeliveries]
  );

  const totalJars = useMemo(
    () =>
      filteredDeliveries.reduce(
        (sum, delivery) => sum + toNumber(delivery.jar_quantity),
        0
      ),
    [filteredDeliveries]
  );

  const discountAmount = Math.max(0, toNumber(form.discount_amount));
  const taxAmount = Math.max(0, toNumber(form.tax_amount));
  const totalAmount = Math.max(0, subtotal - discountAmount + taxAmount);

  const selectedCustomer = useMemo(
    () =>
      customers.find(
        (customer) => getId(customer.id) === getId(form.customer_id)
      ) || null,
    [customers, form.customer_id]
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!form.customer_id) {
      setError("Please select a customer.");
      return;
    }

    if (!form.invoice_date) {
      setError("Please select an invoice date.");
      return;
    }

    const periodValidation = validateBillingPeriod(
      form.period_start,
      form.period_end
    );

    if (!periodValidation.valid) {
      setError(periodValidation.message);
      return;
    }

    const discountInput = Number(form.discount_amount);
    const taxInput = Number(form.tax_amount);

    if (
      form.discount_amount === "" ||
      !Number.isFinite(discountInput) ||
      discountInput < 0
    ) {
      setError("Discount must be a valid non-negative amount.");
      return;
    }

    if (
      form.tax_amount === "" ||
      !Number.isFinite(taxInput) ||
      taxInput < 0
    ) {
      setError("Tax must be a valid non-negative amount.");
      return;
    }

    if (discountAmount > subtotal) {
      setError("Discount cannot be greater than the delivery subtotal.");
      return;
    }

    if (filteredDeliveries.length === 0) {
      setError(
        "No deliveries were found for this customer and billing period."
      );
      return;
    }

    if (typeof onSubmit !== "function") {
      setError("Invoice submit handler is not configured.");
      return;
    }

    try {
      await onSubmit({
        customer_id: form.customer_id,
        invoice_date: form.invoice_date,
        period_start: form.period_start,
        period_end: form.period_end,
        discount_amount: discountAmount,
        tax_amount: taxAmount,
        notes: form.notes.trim(),
        subtotal,
        total_amount: totalAmount,
        delivery_ids: filteredDeliveries.map((delivery) => delivery.id),
      });
    } catch (submitError) {
      setError(
        submitError?.message ||
          "Unable to save the invoice. Please try again."
      );
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto w-full max-w-[1200px] space-y-3.5 px-2.5 pt-3 pb-24 text-[#20223A] sm:space-y-5 sm:p-6"
    >
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-700 sm:text-sm"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <p className="leading-5">{error}</p>
        </div>
      )}

      {/* STEP 1 — CUSTOMER & BILLING PERIOD */}
      <FormSection>
        <SectionHeading
          icon={CalendarDays}
          step="Step 01"
          title={amritStaticT("Customer & Billing Period")}
          description={amritStaticT("Select the customer and define the invoice billing dates.")}
        />

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
          {/* Quick Customer Filter */}
          <div>
            <label className={labelClass}>{amritStaticT("Search Customer")}</label>
            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-[calc(50%+3px)] -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={customerQuery}
                onChange={(e) => setCustomerQuery(e.target.value)}
                disabled={loading}
                placeholder={amritStaticT("Search by name, code, or phone...")}
                className={`${inputClass} pl-9`}
              />
            </div>
          </div>

          {/* Customer Dropdown */}
          <div>
            <label className={labelClass}>{amritStaticT("Customer") + " "}<span className="text-rose-600">*</span>
            </label>

            <select
              className={inputClass}
              value={form.customer_id}
              onChange={(event) =>
                updateField("customer_id", event.target.value)
              }
              disabled={loading}
              required
            >
              <option value="">
                {visibleCustomers.length
                  ? `Select customer (${visibleCustomers.length})...`
                  : amritStaticT("No matching customers")}
              </option>

              {visibleCustomers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                  {customer.code ? ` (${customer.code})` : ""}
                  {customer.phone ? ` · ${customer.phone}` : ""}
                </option>
              ))}
            </select>
          </div>

          {selectedCustomer && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200/80 bg-[#FAF9F5] px-3.5 py-2.5 sm:col-span-2">
              <div className="flex items-center gap-2.5">
                <div className="flex size-8.5 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
                  <UserRound size={15} />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-[#20223A] sm:text-sm">
                    {selectedCustomer.name}
                  </p>
                  <p className="flex items-center gap-1 text-[11px] text-slate-500">
                    <Phone size={10} />
                    <span>
                      {selectedCustomer.phone || "No phone number available"}
                    </span>
                  </p>
                </div>
              </div>

              {selectedCustomer.code && (
                <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-[#4F46E5] ring-1 ring-indigo-200/70">
                  {selectedCustomer.code}
                </span>
              )}
            </div>
          )}

          {/* Quick Billing Period Chips */}
          <div className="sm:col-span-2">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Quick period:
              </span>
              {datePresets.map((preset) => {
                const active =
                  form.period_start === preset.start &&
                  form.period_end === preset.end;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      updateField("period_start", preset.start);
                      updateField("period_end", preset.end);
                    }}
                    className={`min-h-7.5 shrink-0 rounded-full border px-3 text-[11px] font-bold transition touch-manipulation ${
                      active
                        ? "border-[#4F46E5] bg-[#4F46E5] text-white"
                        : "border-[#E6E3DC] bg-[#FAF9F5] text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5]"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:col-span-2 sm:grid-cols-3 sm:gap-4">
            <div>
              <label className={labelClass}>{amritStaticT("Invoice Date") + " "}<span className="text-rose-600">*</span>
              </label>

              <input
                type="date"
                className={inputClass}
                value={form.invoice_date}
                onChange={(event) =>
                  updateField("invoice_date", event.target.value)
                }
                disabled={loading}
                required
              />
            </div>

            <div>
              <label className={labelClass}>{amritStaticT("Period Start") + " "}<span className="text-rose-600">*</span>
              </label>

              <input
                type="date"
                className={inputClass}
                value={form.period_start}
                onChange={(event) =>
                  updateField("period_start", event.target.value)
                }
                max={form.period_end || undefined}
                disabled={loading}
                required
              />
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label className={labelClass}>{amritStaticT("Period End") + " "}<span className="text-rose-600">*</span>
              </label>

              <input
                type="date"
                className={inputClass}
                value={form.period_end}
                onChange={(event) =>
                  updateField("period_end", event.target.value)
                }
                min={form.period_start || undefined}
                disabled={loading}
                required
              />
            </div>
          </div>
        </div>
      </FormSection>

      {/* STEP 2 — DELIVERY DETAILS */}
      <FormSection>
        <SectionHeading
          icon={Package}
          step="Step 02"
          title={amritStaticT("Delivery Details")}
          description={amritStaticT("Deliveries matching the selected customer and billing period.")}
        />

        {!form.customer_id ? (
          <div className="rounded-2xl border border-dashed border-[#E6E3DC] bg-[#FAF9F5] px-4 py-8 text-center">
            <UserRound className="mx-auto mb-2 text-[#4F46E5]" size={26} />
            <p className="text-xs font-extrabold text-[#20223A] sm:text-sm">{amritStaticT("Select a customer first")}</p>
            <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">
              Customer delivery records will appear here.
            </p>
          </div>
        ) : filteredDeliveries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-amber-200 bg-amber-50/60 px-4 py-8 text-center">
            <CalendarDays className="mx-auto mb-2 text-amber-600" size={26} />
            <p className="text-xs font-extrabold text-[#20223A] sm:text-sm">
              No deliveries found
            </p>
            <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">
              Try changing the customer or billing period.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Delivery Cards */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:hidden">
              {filteredDeliveries.map((delivery) => (
                <div
                  key={delivery.id}
                  className="rounded-xl border border-[#E6E3DC] bg-[#FAF9F5]/70 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#20223A]">
                      {formatDisplayDate(delivery.delivery_date)}
                    </span>
                    <span className="text-xs font-extrabold tabular-nums text-[#4F46E5]">
                      {formatCurrency(getDeliveryAmount(delivery))}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-[11px] text-slate-500">
                    <span>
                      Jars:{" "}
                      <strong className="text-[#20223A]">
                        {toNumber(delivery.jar_quantity)}
                      </strong>
                    </span>
                    <span>{amritStaticT("Rate:") + " "}{formatCurrency(delivery.jar_rate)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Delivery Table */}
            <div className="hidden overflow-hidden rounded-xl border border-[#E6E3DC] md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E6E3DC] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3.5">{amritStaticT("Delivery Date")}</th>
                      <th className="px-4 py-3.5 text-right">{amritStaticT("Quantity")}</th>
                      <th className="px-4 py-3.5 text-right">{amritStaticT("Rate")}</th>
                      <th className="px-4 py-3.5 text-right">{amritStaticT("Amount")}</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#E6E3DC]/70">
                    {filteredDeliveries.map((delivery) => (
                      <tr
                        key={delivery.id}
                        className="transition hover:bg-[#FAF9F5]/80"
                      >
                        <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-[#20223A]">
                          {formatDisplayDate(delivery.delivery_date)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold tabular-nums text-slate-700">
                          {toNumber(delivery.jar_quantity)}
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums text-slate-600">
                          {formatCurrency(delivery.jar_rate)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right font-extrabold tabular-nums text-[#20223A]">
                          {formatCurrency(getDeliveryAmount(delivery))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-3.5 py-2.5 text-xs">
              <span className="font-semibold text-slate-600">
                {filteredDeliveries.length} record(s) ·{" "}
                <strong className="text-[#4F46E5]">{totalJars}{" " + amritStaticT("jars")}</strong>
              </span>
              <span className="font-extrabold tabular-nums text-[#20223A]">
                Subtotal: {formatCurrency(subtotal)}
              </span>
            </div>
          </>
        )}
      </FormSection>

      {/* STEP 3 — ADJUSTMENTS & NOTES */}
      <FormSection>
        <SectionHeading
          icon={Tag}
          step="Step 03"
          title={amritStaticT("Adjustments & Notes")}
          description={amritStaticT("Apply invoice discount, tax and optional remarks.")}
        />

        <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
          <div>
            <label className={labelClass}>{amritStaticT("Discount (₹)")}</label>
            <div className="relative">
              <IndianRupee
                size={14}
                className="pointer-events-none absolute left-3 top-[calc(50%+3px)] -translate-y-1/2 text-[#4F46E5]"
              />
              <input
                type="number"
                min="0"
                max={subtotal}
                step="0.01"
                inputMode="decimal"
                className={`${inputClass} pl-8 font-bold tabular-nums`}
                value={form.discount_amount}
                onChange={(event) =>
                  updateField("discount_amount", event.target.value)
                }
                disabled={loading}
                placeholder="0.00"
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>{amritStaticT("Tax (₹)")}</label>
            <div className="relative">
              <IndianRupee
                size={14}
                className="pointer-events-none absolute left-3 top-[calc(50%+3px)] -translate-y-1/2 text-slate-400"
              />
              <input
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                className={`${inputClass} pl-8 font-bold tabular-nums`}
                value={form.tax_amount}
                onChange={(event) =>
                  updateField("tax_amount", event.target.value)
                }
                disabled={loading}
                placeholder="0.00"
              />
            </div>
          </div>
        </div>

        <div className="mt-3.5">
          <label className={labelClass}>{amritStaticT("Invoice Notes")}</label>
          <textarea
            rows={2}
            maxLength={2000}
            className="mt-1.5 block w-full resize-y rounded-xl border border-[#E6E3DC] bg-white px-3.5 py-2.5 text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 disabled:bg-slate-100"
            value={form.notes}
            onChange={(event) => updateField("notes", event.target.value)}
            placeholder="Add any additional information..."
            disabled={loading}
          />
          <p className="mt-1 text-right text-[10px] font-medium text-slate-400">
            {form.notes.length}/2000
          </p>
        </div>
      </FormSection>

      {/* STEP 4 — EXECUTIVE INVOICE SUMMARY */}
      <section className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs">
        <div className="flex items-center gap-3 border-b border-[#E6E3DC] bg-[#FAF9F5] px-4 py-3.5 sm:px-6">
          <div className="flex size-9.5 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5] ring-1 ring-indigo-100">
            <ReceiptText size={18} />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-[#20223A] sm:text-base">{amritStaticT("Invoice Summary")}</h2>
            <p className="text-[11px] text-slate-500">
              Review the calculated invoice amount before saving.
            </p>
          </div>
        </div>

        <div className="space-y-2.5 p-4 text-xs sm:p-6 sm:text-sm">
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-600">
              Deliveries ({filteredDeliveries.length} records · {totalJars} jars)
            </span>
            <span className="font-bold tabular-nums text-[#20223A]">
              {formatCurrency(subtotal)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 text-emerald-700">
            <span>{amritStaticT("Discount")}</span>
            <span className="font-bold tabular-nums">
              − {formatCurrency(discountAmount)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-600">{amritStaticT("Tax")}</span>
            <span className="font-bold tabular-nums text-[#20223A]">
              + {formatCurrency(taxAmount)}
            </span>
          </div>

          <div className="mt-2 flex items-center justify-between gap-3 rounded-2xl bg-[#20223A] px-4 py-3.5 text-white">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-200">
              Total Invoice Amount
            </span>
            <span className="text-xl font-extrabold tabular-nums text-emerald-400 sm:text-2xl">
              {formatCurrency(totalAmount)}
            </span>
          </div>

          <p className="pt-1 text-[11px] leading-5 text-slate-500">
            Previous outstanding, if any, will be calculated during invoice
            generation.
          </p>
        </div>
      </section>

      {/* ACTIONS (STICKY ON MOBILE, INLINE ON DESKTOP) */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-[#E6E3DC] bg-white/95 p-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(32,34,58,0.08)] backdrop-blur-md sm:static sm:justify-end sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white px-5 text-xs font-semibold text-[#20223A] transition hover:bg-[#FAF9F5] disabled:cursor-not-allowed disabled:opacity-60 touch-manipulation sm:flex-none sm:text-sm"
          >{amritStaticT("Cancel")}</button>
        )}

        <button
          type="submit"
          disabled={loading || filteredDeliveries.length === 0}
          className="inline-flex min-h-11 flex-[1.6] items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-6 text-xs font-bold text-white shadow-sm transition hover:bg-[#4338CA] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 touch-manipulation sm:flex-none sm:text-sm"
        >
          {loading ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <Save size={16} />
          )}
          <span>{loading ? amritStaticT("Saving...") : submitLabel}</span>
        </button>
      </div>
    </form>
  );
}
