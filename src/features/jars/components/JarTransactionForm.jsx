import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CalendarDays,
  FileText,
  LoaderCircle,
  Minus,
  Package,
  PackagePlus,
  Plus,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Truck,
  X,
} from "lucide-react";

const OPTIONS = [
  {
    value: "opening",
    label: "Opening Stock",
    shortLabel: "Opening",
    description: "Set initial warehouse stock",
    icon: PackagePlus,
    impact: "in",
  },
  {
    value: "loaded",
    label: "Load to Driver",
    shortLabel: "Load Driver",
    description: "Transfer jars to an employee",
    icon: Truck,
    impact: "out",
  },
  {
    value: "unloaded",
    label: "Unload Stock",
    shortLabel: "Unload",
    description: "Return jars to warehouse",
    icon: RotateCcw,
    impact: "in",
  },
  {
    value: "delivered",
    label: "Customer Delivery",
    shortLabel: "Delivery",
    description: "Record jars given to customer",
    icon: Truck,
    impact: "out",
  },
  {
    value: "returned",
    label: "Customer Return",
    shortLabel: "Return",
    description: "Record jars returned by customer",
    icon: RotateCcw,
    impact: "in",
  },
  {
    value: "damaged",
    label: "Damaged",
    shortLabel: "Damaged",
    description: "Remove damaged jars from stock",
    icon: AlertTriangle,
    impact: "out",
  },
  {
    value: "lost",
    label: "Lost",
    shortLabel: "Lost",
    description: "Record missing jars",
    icon: Package,
    impact: "out",
  },
  {
    value: "adjustment",
    label: "Stock Adjustment",
    shortLabel: "Adjust",
    description: "Correct physical stock count",
    icon: SlidersHorizontal,
    impact: "adjust",
  },
];

const QUICK_QTY = [1, 5, 10, 20, 50];

const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};

const INITIAL = {
  type: "opening",
  productId: "",
  customerId: "",
  employeeId: "",
  quantity: "1",
  adjustmentDirection: "increase",
  transactionDate: today(),
  notes: "",
};

export default function JarTransactionForm({
  products = [],
  customers = [],
  employees = [],
  onSubmit,
  onCancel,
  submitting = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [form, setForm] = useState(INITIAL);
  const [error, setError] = useState("");

  useEffect(() => {
    setForm((current) => ({
      ...INITIAL,
      productId: products[0]?.id || current.productId || "",
    }));
    setError("");
  }, [products]);

  const needsCustomer = ["delivered", "returned", "damaged", "lost"].includes(
    form.type
  );
  const needsEmployee = ["loaded", "unloaded"].includes(form.type);

  const selectedOption = useMemo(
    () => OPTIONS.find((option) => option.value === form.type) || OPTIONS[0],
    [form.type]
  );

  const selectedProduct = useMemo(
    () => products.find((p) => String(p.id) === String(form.productId)),
    [products, form.productId]
  );

  const selectedCustomer = useMemo(
    () => customers.find((c) => String(c.id) === String(form.customerId)),
    [customers, form.customerId]
  );

  const selectedEmployee = useMemo(
    () => employees.find((e) => String(e.id) === String(form.employeeId)),
    [employees, form.employeeId]
  );

  const update = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError("");
  };

  const stepQuantity = (delta) => {
    const current = Math.max(0, Math.floor(Number(form.quantity) || 0));
    const next = Math.max(1, current + delta);
    update("quantity", String(next));
  };

  const isIncrease =
    selectedOption.impact === "in" ||
    (selectedOption.impact === "adjust" &&
      form.adjustmentDirection === "increase");

  async function submit(event) {
    event.preventDefault();
    setError("");

    const quantity = Number(form.quantity);
    if (!form.productId) return setError("Select a jar product.");
    if (!Number.isFinite(quantity) || quantity <= 0)
      return setError("Enter a quantity greater than zero.");
    if (needsCustomer && !form.customerId)
      return setError("Select a customer.");
    if (needsEmployee && !form.employeeId)
      return setError("Select an employee.");
    if (typeof onSubmit !== "function")
      return setError("Transaction submission is not configured.");

    try {
      await onSubmit({
        ...form,
        quantity,
        customerId: form.customerId || null,
        employeeId: form.employeeId || null,
        adjustmentDirection:
          form.type === "adjustment" ? form.adjustmentDirection : null,
        notes: form.notes.trim(),
      });
      setForm({ ...INITIAL, productId: products[0]?.id || "" });
    } catch (err) {
      setError(err?.message || "Unable to save transaction.");
    }
  }

  const inputClass =
    "min-h-[44px] w-full rounded-xl border border-[#E6E3DC] bg-white px-3 text-sm font-medium text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 disabled:cursor-not-allowed disabled:bg-slate-100";

  const labelClass =
    "mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#20223A]";

  const submitDisabled =
    submitting ||
    !products.length ||
    (needsCustomer && !customers.length) ||
    (needsEmployee && !employees.length);

  return (
    <form
      onSubmit={submit}
      className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-sm"
    >
      {/* Compact Executive Header */}
      <div className="flex items-center justify-between gap-2.5 bg-[#20223A] px-3.5 py-3 text-white sm:px-6 sm:py-4">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#4F46E5] text-white">
            <PackagePlus size={18} />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold tracking-tight sm:text-base">{amritStaticT("Record Jar Movement")}</h2>
            <p className="truncate text-[11px] text-indigo-200 sm:text-xs">
              {selectedOption.description}
            </p>
          </div>
        </div>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            aria-label={amritStaticT("Close form")}
            className="flex size-9 shrink-0 items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50 touch-manipulation"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Form Body */}
      <div className="space-y-4 p-3.5 sm:space-y-5 sm:p-6">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700 sm:text-sm"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. Movement Type (Swipeable Pills on Mobile, 4-Col Grid on Desktop) */}
        <fieldset disabled={submitting} className="min-w-0 space-y-2">
          <div className="flex items-center justify-between">
            <legend className={`${labelClass} mb-0`}>{amritStaticT("1. Movement Type")}</legend>
            <span className="text-[10px] font-medium text-slate-400 sm:hidden">
              Swipe →
            </span>
          </div>

          <div
            className="-mx-3.5 flex gap-2 overflow-x-auto px-3.5 pb-1 overscroll-x-contain touch-pan-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-2.5 sm:overflow-visible sm:px-0 sm:pb-0"
            style={{ WebkitOverflowScrolling: "touch" }}
          >
            {OPTIONS.map((option) => {
              const Icon = option.icon;
              const active = form.type === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => update("type", option.value)}
                  aria-pressed={active}
                  className={`flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-left transition touch-manipulation sm:min-h-0 sm:flex-col sm:items-stretch sm:justify-between sm:p-3 ${
                    active
                      ? "border-[#4F46E5] bg-indigo-50/80 ring-2 ring-indigo-100"
                      : "border-[#E6E3DC] bg-[#FAF9F5]/70 hover:border-indigo-200 hover:bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex size-7 shrink-0 items-center justify-center rounded-lg ${
                        active
                          ? "bg-[#4F46E5] text-white"
                          : "bg-white text-slate-500 ring-1 ring-[#E6E3DC]"
                      }`}
                    >
                      <Icon size={14} />
                    </span>

                    <span
                      className={`hidden rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase sm:inline-block ${
                        option.impact === "in"
                          ? "bg-emerald-50 text-emerald-700"
                          : option.impact === "out"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-violet-50 text-violet-700"
                      }`}
                    >
                      {option.impact === "in"
                        ? "+ Stock"
                        : option.impact === "out"
                        ? "− Stock"
                        : "Adjust"}
                    </span>
                  </div>

                  <div className="sm:mt-2">
                    <span
                      className={`block whitespace-nowrap text-xs font-bold sm:whitespace-normal sm:text-sm ${
                        active ? "text-[#4F46E5]" : "text-[#20223A]"
                      }`}
                    >
                      <span className="sm:hidden">{option.shortLabel}</span>
                      <span className="hidden sm:inline">{amritStaticT(option.label)}</span>
                    </span>
                    <span className="mt-0.5 hidden text-[11px] text-slate-500 sm:block">
                      {option.description}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* 2. Product, Quantity & Party Details */}
        <div className="rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/60 p-3 sm:p-4">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-wide text-[#20223A]">
            2. Movement Details
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            {/* Jar Product */}
            <div>
              <label htmlFor="jar-product-select" className={labelClass}>{amritStaticT("Jar Product") + " "}<span className="text-rose-600">*</span>
              </label>
              <select
                id="jar-product-select"
                required
                value={form.productId}
                onChange={(e) => update("productId", e.target.value)}
                disabled={submitting}
                className={inputClass}
              >
                <option value="">{amritStaticT("Select product")}</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Quantity with 44px Touch Steppers & Quick Chips */}
            <div>
              <label htmlFor="jar-qty-input" className={labelClass}>{amritStaticT("Quantity (Jars)") + " "}<span className="text-rose-600">*</span>
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => stepQuantity(-1)}
                  aria-label={amritStaticT("Decrease quantity")}
                  className="flex size-[44px] shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white text-[#20223A] transition hover:bg-indigo-50 hover:text-[#4F46E5] active:scale-95 disabled:opacity-50 touch-manipulation"
                >
                  <Minus size={16} />
                </button>
                <input
                  id="jar-qty-input"
                  type="number"
                  min="0.001"
                  step="any"
                  inputMode="decimal"
                  required
                  value={form.quantity}
                  onChange={(e) => update("quantity", e.target.value)}
                  disabled={submitting}
                  className={`${inputClass} text-center text-base font-extrabold tabular-nums`}
                />
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => stepQuantity(1)}
                  aria-label={amritStaticT("Increase quantity")}
                  className="flex size-[44px] shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white text-[#20223A] transition hover:bg-indigo-50 hover:text-[#4F46E5] active:scale-95 disabled:opacity-50 touch-manipulation"
                >
                  <Plus size={16} />
                </button>
              </div>

              {/* Quick Qty Chips */}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_QTY.map((preset) => {
                  const isSelected = Number(form.quantity) === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      disabled={submitting}
                      onClick={() => update("quantity", String(preset))}
                      className={`min-h-8 rounded-lg border px-2.5 py-1 text-xs font-bold transition touch-manipulation ${
                        isSelected
                          ? "border-[#4F46E5] bg-[#4F46E5] text-white"
                          : "border-[#E6E3DC] bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5]"
                      } disabled:opacity-50`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Customer (Conditional) */}
            {needsCustomer && (
              <div>
                <label htmlFor="jar-customer-select" className={labelClass}>{amritStaticT("Customer") + " "}<span className="text-rose-600">*</span>
                </label>
                <select
                  id="jar-customer-select"
                  required
                  value={form.customerId}
                  onChange={(e) => update("customerId", e.target.value)}
                  disabled={submitting}
                  className={inputClass}
                >
                  <option value="">{amritStaticT("Select customer")}</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                      {customer.phone ? ` · ${customer.phone}` : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Employee (Conditional) */}
            {needsEmployee && (
              <div>
                <label htmlFor="jar-employee-select" className={labelClass}>{amritStaticT("Employee / Driver") + " "}<span className="text-rose-600">*</span>
                </label>
                <select
                  id="jar-employee-select"
                  required
                  value={form.employeeId}
                  onChange={(e) => update("employeeId", e.target.value)}
                  disabled={submitting}
                  className={inputClass}
                >
                  <option value="">Select employee</option>
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Adjustment Direction (Conditional) */}
            {form.type === "adjustment" && (
              <div>
                <label htmlFor="jar-adj-direction" className={labelClass}>{amritStaticT("Adjustment Direction") + " "}<span className="text-rose-600">*</span>
                </label>
                <select
                  id="jar-adj-direction"
                  value={form.adjustmentDirection}
                  onChange={(e) =>
                    update("adjustmentDirection", e.target.value)
                  }
                  disabled={submitting}
                  className={inputClass}
                >
                  <option value="increase">Increase available stock (+)</option>
                  <option value="decrease">Decrease available stock (−)</option>
                </select>
              </div>
            )}

            {/* Transaction Date */}
            <div>
              <label htmlFor="jar-tx-date" className={labelClass}>{amritStaticT("Transaction Date") + " "}<span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <CalendarDays
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#4F46E5]"
                />
                <input
                  id="jar-tx-date"
                  type="date"
                  required
                  value={form.transactionDate}
                  onChange={(e) => update("transactionDate", e.target.value)}
                  disabled={submitting}
                  className={`${inputClass} pl-9`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div>
          <label htmlFor="jar-tx-notes" className={labelClass}>
            <span className="inline-flex items-center gap-1.5">
              <FileText size={13} className="text-[#4F46E5]" />{amritStaticT("Notes")}{" "}
              <span className="font-normal lowercase text-slate-400">{amritStaticT("(optional)")}</span>
            </span>
          </label>
          <textarea
            id="jar-tx-notes"
            rows={2}
            maxLength={1000}
            value={form.notes}
            onChange={(e) => update("notes", e.target.value)}
            disabled={submitting}
            placeholder="Add remark, vehicle number, or reason..."
            className="w-full resize-y rounded-xl border border-[#E6E3DC] bg-white px-3.5 py-2.5 text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50"
          />
        </div>

        {/* Live Movement Summary Banner */}
        {selectedProduct && Number(form.quantity) > 0 && (
          <div className="flex items-center justify-between gap-2.5 rounded-2xl bg-[#20223A] px-3.5 py-3 text-white sm:px-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                {selectedOption.label}
              </p>
              <p className="truncate text-xs font-bold sm:text-sm">
                {selectedProduct.name}
                {needsCustomer && selectedCustomer
                  ? ` · ${selectedCustomer.name}`
                  : needsEmployee && selectedEmployee
                  ? ` · ${selectedEmployee.name}`
                  : " · Warehouse"}
              </p>
            </div>

            <span
              className={`shrink-0 rounded-xl px-3 py-1 text-xs font-extrabold tabular-nums sm:text-sm ${
                isIncrease
                  ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30"
                  : "bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/30"
              }`}
            >
              {isIncrease ? "+" : "−"}
              {form.quantity}{" " + amritStaticT("Jars")}</span>
          </div>
        )}
      </div>

      {/* Sticky Bottom Actions (Stays inside card, never overlaps sidebar) */}
      <div className="sticky bottom-0 z-20 flex gap-2 border-t border-[#E6E3DC] bg-[#FAF9F5]/95 px-3.5 py-3 backdrop-blur-xs sm:justify-end sm:px-6 sm:py-3.5">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="min-h-[44px] flex-1 rounded-xl border border-[#E6E3DC] bg-white px-4 text-xs font-semibold text-[#20223A] transition hover:bg-slate-50 disabled:opacity-50 touch-manipulation sm:flex-none sm:text-sm"
          >{amritStaticT("Cancel")}</button>
        )}

        <button
          type="submit"
          disabled={submitDisabled}
          className="inline-flex min-h-[44px] flex-[1.6] items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-6 text-xs font-bold text-white shadow-sm transition hover:bg-[#4338CA] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 touch-manipulation sm:flex-none sm:text-sm"
        >
          {submitting ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <Save size={16} />
          )}
          <span>{submitting ? amritStaticT("Saving...") : amritStaticT("Save Movement")}</span>
        </button>
      </div>
    </form>
  );
}
