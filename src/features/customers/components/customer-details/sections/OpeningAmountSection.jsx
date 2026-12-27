import { useLanguage as useAmritStaticLanguage } from "../../../../../i18n/LanguageProvider";
import { memo, useEffect, useState } from "react";
import {
  CalendarDays,
  Info,
  Wallet,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  IndianRupee,
  ArrowUpCircle,
  ArrowDownCircle,
  ShieldCheck,
  Sparkles,
  RotateCcw,
} from "lucide-react";

const inputClass =
  "h-11 sm:h-12 w-full min-w-0 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 text-xs sm:text-sm font-bold text-[#20223A] tabular-nums outline-none transition-all duration-200 placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60";

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonth(value) {
  if (!value) return "Not selected";
  const [year, month] = value.split("-").map(Number);
  if (!year || !month || month < 1 || month > 12) return "Invalid month";

  return new Date(year, month - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

function formatAmount(value) {
  return Math.abs(Number(value || 0)).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function AmountTypeOption({
  selected,
  disabled,
  onClick,
  icon: Icon,
  title,
  description,
  variant = "due",
}) {
  const styles =
    variant === "advance"
      ? {
          card: selected
            ? "border-emerald-500 bg-gradient-to-br from-emerald-50/90 to-white ring-2 ring-emerald-500/15 shadow-xs"
            : "border-[#E6E4DD] bg-[#FAF9F5] hover:border-emerald-200 hover:bg-white",
          icon: selected
            ? "bg-emerald-600 text-white shadow-2xs"
            : "bg-white text-emerald-700 ring-1 ring-[#ECEAE2]",
          radio: selected
            ? "border-emerald-600 bg-emerald-600"
            : "border-slate-300 bg-white",
        }
      : {
          card: selected
            ? "border-rose-500 bg-gradient-to-br from-rose-50/90 to-white ring-2 ring-rose-500/15 shadow-xs"
            : "border-[#E6E4DD] bg-[#FAF9F5] hover:border-rose-200 hover:bg-white",
          icon: selected
            ? "bg-rose-600 text-white shadow-2xs"
            : "bg-white text-rose-600 ring-1 ring-[#ECEAE2]",
          radio: selected
            ? "border-rose-600 bg-rose-600"
            : "border-slate-300 bg-white",
        };

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={selected}
      className={`group flex min-h-[74px] min-w-0 items-center gap-3 rounded-2xl border p-3 text-left transition-all duration-200 active:scale-[0.99] sm:p-4 disabled:cursor-not-allowed disabled:opacity-60 ${styles.card}`}
    >
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${styles.icon}`}
      >
        <Icon size={19} aria-hidden="true" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-xs sm:text-sm font-extrabold text-[#20223A]">
          {title}
        </span>
        <span className="mt-0.5 block text-[11px] leading-4 text-slate-500">
          {description}
        </span>
      </span>

      <span
        aria-hidden="true"
        className={`flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors ${styles.radio}`}
      >
        {selected && <span className="size-2 rounded-full bg-white" />}
      </span>
    </button>
  );
}

function OpeningAmountSection({
  customer,
  isArchived = false,
  onSave,
  saving = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const rawSavedBalance = Number(customer?.openingBalance ?? 0);
  const initialType = rawSavedBalance < 0 ? "advance" : "due";

  const [amountType, setAmountType] = useState(initialType);
  const [amount, setAmount] = useState(String(Math.abs(rawSavedBalance)));
  const [month, setMonth] = useState(getCurrentMonth());

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const currentMonth = getCurrentMonth();

  useEffect(() => {
    const saved = Number(customer?.openingBalance ?? 0);
    setAmountType(saved < 0 ? "advance" : "due");
    setAmount(String(Math.abs(saved)));
    setError("");
    setSuccess("");
  }, [customer?.id, customer?.openingBalance]);

  function handleAmountChange(event) {
    setAmount(event.target.value);
    setError("");
    setSuccess("");
  }

  function handleMonthChange(event) {
    setMonth(event.target.value);
    setError("");
    setSuccess("");
  }

  function handleReset() {
    const saved = Number(customer?.openingBalance ?? 0);
    setAmountType(saved < 0 ? "advance" : "due");
    setAmount(String(Math.abs(saved)));
    setMonth(getCurrentMonth());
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

    if (
      amount.trim() === "" ||
      !Number.isFinite(Number(amount)) ||
      Number(amount) < 0
    ) {
      setError("Please enter a valid non-negative opening amount.");
      return;
    }

    if (!month) {
      setError("Please select an applicable month.");
      return;
    }

    if (month > currentMonth) {
      setError("Future months cannot be selected.");
      return;
    }

    if (typeof onSave !== "function") {
      setError(
        "Opening amount saving is not connected to the customer service yet."
      );
      return;
    }

    try {
      await onSave({
        customerId: customer.id,
        amount: Number(amount),
        amountType,
        month,
      });

      setSuccess("Opening amount saved successfully.");
    } catch (err) {
      setError(err?.message || "Unable to save opening amount.");
    }
  }

  const numericEntered =
    amount.trim() !== "" && Number.isFinite(Number(amount))
      ? Math.max(0, Number(amount))
      : 0;

  const isDirty =
    numericEntered !== Math.abs(rawSavedBalance) || amountType !== initialType;

  return (
    <section
      aria-labelledby="opening-amount-title"
      className="w-full min-w-0 space-y-3.5 sm:space-y-5 font-sans text-[#20223A]"
    >
      {/* EXECUTIVE SAVED BALANCE HERO CARD */}
      <header className="relative overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#2E3154] bg-gradient-to-br from-[#20223A] via-[#282B4A] to-[#1A1C30] p-4 text-white shadow-[0_12px_32px_rgba(32,34,58,0.12)] sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-indigo-500/20 blur-2xl" />

        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
                <Sparkles size={10} aria-hidden="true" />
                Opening Ledger
              </span>

              {isArchived && (
                <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-200 ring-1 ring-amber-400/30">{amritStaticT("Archived")}</span>
              )}
            </div>

            <h2
              id="opening-amount-title"
              className="mt-1.5 text-base sm:text-xl font-extrabold tracking-tight text-white"
            >{amritStaticT("Opening Amount")}</h2>
            <p className="mt-0.5 text-[11px] sm:text-xs text-slate-300">
              Starting account balance carried forward before new deliveries.
            </p>
          </div>

          <div className="flex size-10 sm:size-11 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-indigo-200">
            <Wallet size={20} aria-hidden="true" />
          </div>
        </div>

        {/* Saved Balance Strip */}
        <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-black/20 px-3.5 py-3 sm:px-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Currently Saved Balance
            </p>
            <p className="mt-0.5 text-xl sm:text-2xl font-extrabold tracking-tight text-white tabular-nums">
              ₹{formatAmount(rawSavedBalance)}
            </p>
          </div>

          <span
            className={`rounded-full px-2.5 py-1 text-[10px] sm:text-xs font-extrabold ${
              rawSavedBalance < 0
                ? "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/30"
                : rawSavedBalance > 0
                  ? "bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/30"
                  : "bg-white/10 text-slate-200"
            }`}
          >
            {rawSavedBalance < 0
              ? "Advance Credit"
              : rawSavedBalance > 0
                ? "Customer Due"
                : "Zero Balance"}
          </span>
        </div>
      </header>

      {/* STEP 1: AMOUNT TYPE SELECTOR */}
      <div className="rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-5">
        <fieldset disabled={isArchived || saving}>
          <legend className="mb-3 flex items-center justify-between text-xs sm:text-sm font-extrabold text-[#20223A]">
            <span>01. Select Opening Balance Direction</span>
          </legend>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <AmountTypeOption
              variant="advance"
              selected={amountType === "advance"}
              disabled={isArchived || saving}
              onClick={() => {
                setAmountType("advance");
                setError("");
                setSuccess("");
              }}
              icon={ArrowUpCircle}
              title="Advance Amount"
              description="Credit balance already paid by customer"
            />

            <AmountTypeOption
              variant="due"
              selected={amountType === "due"}
              disabled={isArchived || saving}
              onClick={() => {
                setAmountType("due");
                setError("");
                setSuccess("");
              }}
              icon={ArrowDownCircle}
              title="Due Before Amrit Jal"
              description="Previous outstanding balance owed by customer"
            />
          </div>
        </fieldset>
      </div>

      {/* STEP 2: AMOUNT & MONTH FORM */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-5"
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#F1EFEA] pb-2.5">
          <h3 className="text-xs sm:text-sm font-extrabold text-[#20223A]">{amritStaticT("02. Enter Amount & Applicable Month")}</h3>

          {/* Live Preview Badge */}
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] sm:text-xs font-extrabold tabular-nums ${
              amountType === "advance"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            {amountType === "advance" ? "Advance: " : "Due: "}₹
            {formatAmount(numericEntered)}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Amount Input + Quick Chips */}
          <div className="min-w-0">
            <label
              htmlFor="opening-amount-input"
              className="mb-1.5 block text-[11px] sm:text-xs font-bold text-[#20223A]"
            >{amritStaticT("Amount (₹)") + " "}<span className="text-rose-500">*</span>
            </label>

            <div className="relative">
              <IndianRupee
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="opening-amount-input"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={amount}
                onChange={handleAmountChange}
                className={`${inputClass} pl-10`}
                placeholder="0.00"
                disabled={isArchived || saving}
                required
              />
            </div>

            {!isArchived && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[0, 500, 1000, 2000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setAmount(String(preset));
                      setError("");
                      setSuccess("");
                    }}
                    className="rounded-lg border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-1 text-[10px] sm:text-[11px] font-bold text-slate-600 tabular-nums transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 active:scale-95"
                  >
                    ₹{preset.toLocaleString("en-IN")}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Applicable Month */}
          <div className="min-w-0">
            <label
              htmlFor="opening-month-input"
              className="mb-1.5 block text-[11px] sm:text-xs font-bold text-[#20223A]"
            >{amritStaticT("Applicable Month") + " "}<span className="text-rose-500">*</span>
            </label>

            <div className="relative">
              <CalendarDays
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="opening-month-input"
                type="month"
                value={month}
                max={currentMonth}
                onChange={handleMonthChange}
                className={`${inputClass} pl-10`}
                disabled={isArchived || saving}
                required
              />
            </div>

            <p className="mt-1.5 text-[11px] text-slate-500">{amritStaticT("Selected:")}{" "}
              <strong className="font-bold text-[#20223A]">
                {formatMonth(month)}
              </strong>
            </p>
          </div>
        </div>

        {/* Feedback Alerts */}
        {error && (
          <div
            role="alert"
            aria-live="assertive"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/90 p-3 text-xs sm:text-sm font-medium text-rose-900"
          >
            <AlertCircle
              size={17}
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
            className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-3 text-xs sm:text-sm font-medium text-emerald-900"
          >
            <CheckCircle2
              size={17}
              className="mt-0.5 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <p className="min-w-0 leading-5">{success}</p>
          </div>
        )}

        {/* Submit & Reset Actions */}
        {!isArchived && (
          <div className="flex flex-col-reverse gap-2 border-t border-[#F1EFEA] pt-3.5 sm:flex-row sm:items-center sm:justify-between">
            {isDirty ? (
              <button
                type="button"
                onClick={handleReset}
                disabled={saving}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-4 text-xs font-bold text-slate-600 transition hover:bg-slate-100 hover:text-[#20223A] active:scale-95"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Reset Changes</span>
              </button>
            ) : (
              <span className="hidden text-[11px] text-slate-400 sm:inline">
                Saved balance matches current form values.
              </span>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-w-48"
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
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>{amritStaticT("Save Opening Amount")}</span>
                </>
              )}
            </button>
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
            Ledger Accounting Note
          </p>
          <p className="mt-0.5 text-[11px] leading-5 text-slate-600 sm:text-xs">
            Opening Amount is tracked separately from Security Deposit. Advance Amounts reduce future bills, while Dues are added to the customer's starting ledger balance.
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
            This customer is archived. Opening amount editing is disabled.
          </span>
        </div>
      )}
    </section>
  );
}

export default memo(OpeningAmountSection);
