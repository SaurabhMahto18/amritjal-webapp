import { useLanguage as useAmritStaticLanguage } from "../../../../../i18n/LanguageProvider";
import { memo, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Info,
  Truck,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Package,
  Plus,
  Minus,
  ShieldCheck,
  Sparkles,
  RotateCcw,
} from "lucide-react";

function getToday() {
  const date = new Date();
  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
}

const SHIFTS = ["Morning", "Afternoon", "Evening"];

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const inputClass =
  "h-11 w-full min-w-0 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 text-xs sm:text-sm font-bold text-[#20223A] outline-none transition-all duration-200 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60";

function QuantityControl({ value, onChange, disabled = false }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const quantity = Number(value) || 0;

  function decrease() {
    onChange(String(Math.max(0, quantity - 1)));
  }

  function increase() {
    onChange(String(quantity + 1));
  }

  return (
    <div className="flex h-10 w-full max-w-[136px] items-center overflow-hidden rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] shadow-2xs">
      <button
        type="button"
        disabled={disabled || quantity <= 0}
        onClick={decrease}
        className="flex h-full w-9 shrink-0 items-center justify-center text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700 active:scale-90 disabled:cursor-not-allowed disabled:opacity-35"
        aria-label={amritStaticT("Decrease delivered quantity")}
      >
        <Minus size={14} strokeWidth={2.3} aria-hidden="true" />
      </button>

      <input
        type="number"
        min="0"
        step="1"
        inputMode="numeric"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="h-full min-w-0 flex-1 border-x border-[#E6E4DD] bg-white text-center text-xs sm:text-sm font-extrabold text-[#20223A] tabular-nums outline-none disabled:bg-slate-50"
        aria-label={amritStaticT("Delivered quantity")}
      />

      <button
        type="button"
        disabled={disabled}
        onClick={increase}
        className="flex h-full w-9 shrink-0 items-center justify-center text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700 active:scale-90 disabled:cursor-not-allowed disabled:opacity-35"
        aria-label={amritStaticT("Increase delivered quantity")}
      >
        <Plus size={14} strokeWidth={2.3} aria-hidden="true" />
      </button>
    </div>
  );
}

function ProductCard({ item, quantity, onQuantityChange, disabled }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const price = Number(item.unitPrice || 0);
  const selectedQuantity = Math.max(0, Number(quantity) || 0);
  const isSelected = selectedQuantity > 0;
  const lineTotal = price * selectedQuantity;

  return (
    <article
      className={`min-w-0 rounded-2xl border p-3.5 transition-all duration-200 sm:p-4 ${
        isSelected
          ? "border-indigo-300 bg-gradient-to-br from-[#EEF0FF]/70 via-white to-white shadow-xs"
          : "border-[#E6E4DD] bg-white hover:border-indigo-200/70"
      }`}
    >
      <div className="flex min-w-0 items-start gap-3">
        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
            isSelected
              ? "bg-indigo-600 text-white shadow-2xs"
              : "border border-[#ECEAE2] bg-[#FAF9F5] text-indigo-700"
          }`}
        >
          <Package size={18} aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1">
          <h4 className="break-words text-xs sm:text-sm font-extrabold text-[#20223A]">
            {item.productName || "Unnamed Product"}
          </h4>

          <p className="mt-0.5 text-[11px] font-medium text-slate-500 tabular-nums">{amritStaticT("Rate:") + " "}<strong className="font-bold text-[#20223A]">{money(price)}</strong> / unit
          </p>
        </div>

        {isSelected ? (
          <span className="shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-800 tabular-nums">
            {money(lineTotal)}
          </span>
        ) : (
          <span className="shrink-0 rounded-full border border-[#ECEAE2] bg-[#FAF9F5] px-2 py-0.5 text-[10px] font-semibold text-slate-400">
            0 units
          </span>
        )}
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#F1EFEA] pt-3">
        <div>
          <p className="text-[11px] font-bold text-[#20223A]">
            Delivered Quantity
          </p>
          {!disabled && (
            <div className="mt-1.5 flex items-center gap-1">
              {[1, 5, 10].map((inc) => (
                <button
                  key={inc}
                  type="button"
                  onClick={() =>
                    onQuantityChange(String(selectedQuantity + inc))
                  }
                  className="rounded-md border border-[#ECEAE2] bg-[#FAF9F5] px-1.5 py-0.5 text-[10px] font-bold text-slate-600 tabular-nums transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 active:scale-95"
                >
                  +{inc}
                </button>
              ))}
              {isSelected && (
                <button
                  type="button"
                  onClick={() => onQuantityChange("0")}
                  className="rounded-md px-1.5 py-0.5 text-[10px] font-bold text-rose-600 hover:bg-rose-50"
                >{amritStaticT("Clear")}</button>
              )}
            </div>
          )}
        </div>

        <QuantityControl
          value={quantity}
          onChange={onQuantityChange}
          disabled={disabled}
        />
      </div>
    </article>
  );
}

function OpeningDeliverySection({
  customer,
  assignments = [],
  isArchived = false,
  onSave,
  saving = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [deliveryDate, setDeliveryDate] = useState(getToday);
  const [shift, setShift] = useState("Morning");
  const [quantities, setQuantities] = useState({});
  const [showOtherProducts, setShowOtherProducts] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const currentDate = getToday();

  useEffect(() => {
    setQuantities({});
    setError("");
    setSuccess("");
  }, [customer?.id]);

  const activeAssignments = useMemo(
    () => assignments.filter((item) => item.isActive !== false),
    [assignments]
  );

  const { totalQuantity, selectedProductsCount, estimatedValue } = useMemo(() => {
    let qty = 0;
    let count = 0;
    let value = 0;

    for (const item of activeAssignments) {
      const q = Math.max(0, Number(quantities[item.productId]) || 0);
      if (q > 0) {
        qty += q;
        count += 1;
        value += q * Number(item.unitPrice || 0);
      }
    }

    return {
      totalQuantity: qty,
      selectedProductsCount: count,
      estimatedValue: value,
    };
  }, [activeAssignments, quantities]);

  function updateQuantity(productId, value) {
    setQuantities((previous) => ({
      ...previous,
      [productId]: value,
    }));

    setError("");
    setSuccess("");
  }

  function handleDateChange(event) {
    setDeliveryDate(event.target.value);
    setError("");
    setSuccess("");
  }

  function handleShiftChange(value) {
    setShift(value);
    setError("");
    setSuccess("");
  }

  function resetAllQuantities() {
    setQuantities({});
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (isArchived) {
      setError("Archived customers cannot be updated.");
      return;
    }

    if (!customer?.id) {
      setError("Customer information is unavailable.");
      return;
    }

    if (!deliveryDate || deliveryDate > currentDate) {
      setError("Please select a valid past or current delivery date.");
      return;
    }

    if (!SHIFTS.includes(shift)) {
      setError("Please select a valid delivery shift.");
      return;
    }

    for (const item of activeAssignments) {
      const value = quantities[item.productId] ?? "0";

      if (
        value === "" ||
        !Number.isInteger(Number(value)) ||
        Number(value) < 0
      ) {
        setError(
          `Please enter a valid whole quantity for ${item.productName}.`
        );
        return;
      }
    }

    if (typeof onSave !== "function") {
      setError(
        "Opening delivery saving is not connected to the delivery service yet."
      );
      return;
    }

    const products = activeAssignments
      .filter((item) => Number(quantities[item.productId] || 0) > 0)
      .map((item) => ({
        productId: item.productId,
        productName: item.productName,
        quantity: Number(quantities[item.productId]),
      }));

    if (products.length === 0) {
      setError("Enter a delivered quantity for at least one product.");
      return;
    }

    try {
      await onSave({
        customerId: customer.id,
        deliveryDate,
        shift,
        products,
      });

      setSuccess("Opening delivery saved successfully.");
      setQuantities({});
    } catch (err) {
      setError(err?.message || "Unable to save opening delivery.");
    }
  }

  return (
    <section
      aria-labelledby="opening-delivery-title"
      className="w-full min-w-0 space-y-3.5 sm:space-y-5 font-sans text-[#20223A]"
    >
      {/* EXECUTIVE DARK HERO HEADER */}
      <header className="relative overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#2E3154] bg-gradient-to-br from-[#20223A] via-[#282B4A] to-[#1A1C30] p-4 text-white shadow-[0_12px_32px_rgba(32,34,58,0.12)] sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-indigo-500/20 blur-2xl" />

        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
                <Sparkles size={10} aria-hidden="true" />
                Container Carry-Forward
              </span>

              {isArchived && (
                <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-200 ring-1 ring-amber-400/30">{amritStaticT("Archived")}</span>
              )}
            </div>

            <h2
              id="opening-delivery-title"
              className="mt-1.5 text-base sm:text-xl font-extrabold tracking-tight text-white"
            >{amritStaticT("Opening Delivery")}</h2>
            <p className="mt-0.5 text-[11px] sm:text-xs text-slate-300">
              Record previously delivered jars or products to track empty returns.
            </p>
          </div>

          <div className="flex size-10 sm:size-11 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-indigo-200">
            <Truck size={20} aria-hidden="true" />
          </div>
        </div>

        {/* Live Summary Strip */}
        {activeAssignments.length > 0 && (
          <div className="relative mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-black/20 p-2.5 sm:p-3">
            <div className="min-w-0 px-1">
              <p className="truncate text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Products")}</p>
              <p className="mt-0.5 text-sm sm:text-lg font-extrabold text-white tabular-nums">
                {selectedProductsCount}{" "}
                <span className="text-[11px] font-medium text-slate-400">
                  / {activeAssignments.length}
                </span>
              </p>
            </div>

            <div className="min-w-0 border-x border-white/10 px-2">
              <p className="truncate text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Total Units
              </p>
              <p className="mt-0.5 text-sm sm:text-lg font-extrabold text-indigo-200 tabular-nums">
                {totalQuantity}
              </p>
            </div>

            <div className="min-w-0 px-1">
              <p className="truncate text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Est. Value
              </p>
              <p className="mt-0.5 truncate text-sm sm:text-lg font-extrabold text-emerald-300 tabular-nums">
                {money(estimatedValue)}
              </p>
            </div>
          </div>
        )}
      </header>

      <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-5">
        {/* STEP 1: DELIVERY SCHEDULE */}
        <section className="rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-5">
          <div className="mb-3.5 flex items-center gap-2 border-b border-[#F1EFEA] pb-2.5">
            <CalendarDays
              size={17}
              className="text-indigo-600"
              aria-hidden="true"
            />
            <h3 className="text-xs sm:text-sm font-extrabold text-[#20223A]">{amritStaticT("01. Delivery Date & Shift")}</h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Date */}
            <label className="block min-w-0">
              <span className="mb-1.5 block text-[11px] sm:text-xs font-bold text-[#20223A]">
                Select Date <span className="text-rose-500">*</span>
              </span>

              <input
                type="date"
                value={deliveryDate}
                max={currentDate}
                onChange={handleDateChange}
                className={inputClass}
                disabled={isArchived || saving}
                required
              />

              <p className="mt-1 text-[11px] text-slate-500">
                Only past or current dates are allowed.
              </p>
            </label>

            {/* Shift */}
            <fieldset disabled={isArchived || saving} className="min-w-0">
              <legend className="mb-1.5 block text-[11px] sm:text-xs font-bold text-[#20223A]">{amritStaticT("Select Shift") + " "}<span className="text-rose-500">*</span>
              </legend>

              <div className="grid grid-cols-3 gap-2">
                {SHIFTS.map((item) => {
                  const selected = shift === item;

                  return (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleShiftChange(item)}
                      className={`flex h-11 items-center justify-center rounded-xl border px-2 text-xs sm:text-sm font-bold transition-all duration-200 active:scale-95 ${
                        selected
                          ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                          : "border-[#E6E4DD] bg-[#FAF9F5] text-slate-600 hover:border-indigo-200 hover:bg-white hover:text-[#20223A]"
                      } disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>
        </section>

        {/* STEP 2: ASSIGNED PRODUCTS */}
        <section className="rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-5">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] pb-2.5">
            <div className="flex items-center gap-2">
              <Package
                size={17}
                className="text-indigo-600"
                aria-hidden="true"
              />
              <h3 className="text-xs sm:text-sm font-extrabold text-[#20223A]">{amritStaticT("02. Assigned Products")}</h3>
            </div>

            <div className="flex items-center gap-2">
              {totalQuantity > 0 && !isArchived && (
                <button
                  type="button"
                  onClick={resetAllQuantities}
                  disabled={saving}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E6E4DD] bg-[#FAF9F5] px-2.5 py-1 text-[11px] font-bold text-slate-600 transition hover:bg-slate-100 hover:text-[#20223A]"
                >
                  <RotateCcw size={12} aria-hidden="true" />
                  <span>{amritStaticT("Reset")}</span>
                </button>
              )}

              {activeAssignments.length > 0 && (
                <span className="rounded-full border border-indigo-200/70 bg-indigo-50 px-2.5 py-0.5 text-[10px] sm:text-xs font-extrabold text-indigo-800">
                  {selectedProductsCount}{" " + amritStaticT("Selected")}</span>
              )}
            </div>
          </div>

          {activeAssignments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E6E4DD] bg-[#FAF9F5] px-4 py-10 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
                <Truck size={24} aria-hidden="true" />
              </div>

              <p className="mt-3.5 text-sm font-extrabold text-[#20223A]">
                No Assigned Products
              </p>

              <p className="mx-auto mt-1 max-w-xs text-xs leading-5 text-slate-500">
                Assign products in Customer Products before entering opening delivery quantities.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
              {activeAssignments.map((item) => (
                <ProductCard
                  key={item.id || item.productId}
                  item={item}
                  quantity={quantities[item.productId] ?? "0"}
                  onQuantityChange={(value) =>
                    updateQuantity(item.productId, value)
                  }
                  disabled={isArchived || saving}
                />
              ))}
            </div>
          )}
        </section>

        {/* OTHER PRODUCTS ACCORDION */}
        <section className="overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white shadow-2xs">
          <button
            type="button"
            onClick={() => setShowOtherProducts((value) => !value)}
            aria-expanded={showOtherProducts}
            className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs sm:text-sm font-bold text-[#20223A] transition hover:bg-[#FAF9F5]"
          >
            <span className="flex min-w-0 items-center gap-2">
              <Package
                size={16}
                className="shrink-0 text-slate-500"
                aria-hidden="true"
              />
              <span>Other Catalog Products</span>
            </span>

            {showOtherProducts ? (
              <ChevronUp size={17} className="shrink-0 text-slate-400" />
            ) : (
              <ChevronDown size={17} className="shrink-0 text-slate-400" />
            )}
          </button>

          {showOtherProducts && (
            <div className="border-t border-[#F1EFEA] bg-[#FAF9F5] p-3.5 sm:p-4">
              <p className="text-[11px] sm:text-xs leading-5 text-slate-500">
                Only products assigned to this customer are listed above. Assign additional catalog items under Customer Product first.
              </p>
            </div>
          )}
        </section>

        {/* FEEDBACK MESSAGES */}
        {error && (
          <div
            role="alert"
            aria-live="assertive"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/90 p-3.5 text-xs sm:text-sm font-medium text-rose-900"
          >
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0 text-rose-600"
              aria-hidden="true"
            />
            <p className="min-w-0 leading-5">{error}</p>
          </div>
        )}

        {success && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-3.5 text-xs sm:text-sm font-medium text-emerald-900"
          >
            <CheckCircle2
              size={18}
              className="mt-0.5 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <p className="min-w-0 leading-5">{success}</p>
          </div>
        )}

        {/* SAVE ACTION BAR (Sticky on mobile, inline on desktop) */}
        {!isArchived && (
          <div className="sticky bottom-2 z-20 rounded-2xl border border-[#E6E4DD] bg-white/95 p-3 shadow-lg backdrop-blur-xs sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
            <div className="flex items-center justify-between gap-3">
              <div className="sm:hidden">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Selected")}</p>
                <p className="text-xs font-extrabold text-[#20223A] tabular-nums">
                  {totalQuantity} units ({money(estimatedValue)})
                </p>
              </div>

              <button
                type="submit"
                disabled={saving || activeAssignments.length === 0}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:min-w-56"
              >
                {saving ? (
                  <>
                    <LoaderCircle
                      size={16}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                    <span>{amritStaticT("Saving...")}</span>
                  </>
                ) : (
                  <>
                    <Truck size={16} aria-hidden="true" />
                    <span>{amritStaticT("Save Opening Delivery")}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </form>

      {/* ACCOUNTING NOTE */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-100 bg-gradient-to-r from-[#EEF0FF]/70 to-white p-3.5 sm:p-4">
        <Info
          size={17}
          className="mt-0.5 shrink-0 text-indigo-700"
          aria-hidden="true"
        />

        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-extrabold text-[#20223A]">
            Important Information
          </p>
          <p className="mt-0.5 text-[11px] leading-5 text-slate-600 sm:text-xs">
            Opening delivery records represent historical deliveries carried forward to track empty jar returns. They are stored separately from daily billing deliveries to prevent duplicate charges.
          </p>
        </div>
      </div>

      {isArchived && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/90 p-3 text-xs leading-5 text-amber-900">
          <ShieldCheck
            size={17}
            className="mt-0.5 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <span>
            This customer is archived. Opening delivery editing is disabled.
          </span>
        </div>
      )}
    </section>
  );
}

export default memo(OpeningDeliverySection);
