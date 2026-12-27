import { useLanguage as useAmritStaticLanguage } from "../../../../../i18n/LanguageProvider";
import { memo, useEffect, useState } from "react";
import {
  CalendarDays,
  Info,
  ShieldCheck,
  Wallet,
  IndianRupee,
  FileText,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  LockKeyhole,
  Save,
  Sparkles,
  RotateCcw,
} from "lucide-react";

import { supabase } from "../../../../../lib/supabase/client";

function getToday() {
  const date = new Date();
  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
}

function formatMoney(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function getCustomerDepositValue(customer) {
  const raw = customer?.securityDeposit ?? customer?.security_deposit ?? 0;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

async function updateCustomerSecurityDepositInDb({
  customerId,
  securityDeposit,
}) {
  const { data, error } = await supabase
    .from("customers")
    .update({
      security_deposit: securityDeposit,
    })
    .eq("id", customerId)
    .select("id, security_deposit")
    .single();

  if (error) throw error;
  return data;
}

const inputClass =
  "h-11 w-full min-w-0 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 text-xs sm:text-sm font-bold text-[#20223A] outline-none transition-all duration-200 placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60";

function SecurityDepositSection({
  customer,
  isArchived = false,
  onSave,
  saving = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const currentDeposit = getCustomerDepositValue(customer);

  const [amount, setAmount] = useState(String(currentDeposit));
  const [receivedDate, setReceivedDate] = useState(getToday);
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [localSaving, setLocalSaving] = useState(false);

  const isBusy = saving || localSaving;

  useEffect(() => {
    setAmount(String(getCustomerDepositValue(customer)));
    setError("");
    setSuccess("");
  }, [customer?.id, customer?.securityDeposit, customer?.security_deposit]);

  function clearMessages() {
    setError("");
    setSuccess("");
  }

  function handleAmountChange(event) {
    setAmount(event.target.value);
    clearMessages();
  }

  function handleDateChange(event) {
    setReceivedDate(event.target.value);
    clearMessages();
  }

  function handleDescriptionChange(event) {
    setDescription(event.target.value);
    clearMessages();
  }

  function handleReset() {
    setAmount(String(currentDeposit));
    setReceivedDate(getToday());
    setDescription("");
    clearMessages();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    clearMessages();

    if (isArchived) {
      setError("Archived customers cannot be updated.");
      return;
    }

    if (!customer?.id) {
      setError("Customer information is unavailable.");
      return;
    }

    const depositAmount = Number(amount);

    if (
      amount.trim() === "" ||
      !Number.isFinite(depositAmount) ||
      depositAmount < 0
    ) {
      setError("Please enter a valid non-negative deposit amount.");
      return;
    }

    if (!receivedDate || receivedDate > getToday()) {
      setError("Please select a valid deposit received date.");
      return;
    }

    const payload = {
      customerId: customer.id,
      securityDeposit: depositAmount,
      receivedDate,
      description: description.trim(),
    };

    try {
      setLocalSaving(true);

      if (typeof onSave === "function") {
        await onSave(payload);
      } else {
        const updated = await updateCustomerSecurityDepositInDb(payload);
        if (customer && typeof customer === "object") {
          customer.securityDeposit = Number(
            updated?.security_deposit ?? depositAmount
          );
          customer.security_deposit = Number(
            updated?.security_deposit ?? depositAmount
          );
        }
      }

      setAmount(String(depositAmount));
      setDescription("");
      setSuccess("Security deposit saved successfully.");
    } catch (err) {
      setError(err?.message || "Unable to save security deposit.");
    } finally {
      setLocalSaving(false);
    }
  }

  const parsedAmount =
    amount.trim() !== "" && Number.isFinite(Number(amount))
      ? Math.max(0, Number(amount))
      : 0;
  const delta = parsedAmount - currentDeposit;
  const hasChanged = Math.abs(delta) > 0.001;

  return (
    <section
      aria-labelledby="security-deposit-title"
      className="w-full min-w-0 space-y-3.5 sm:space-y-5 font-sans text-[#20223A]"
    >
      {/* EXECUTIVE DARK DEPOSIT VAULT HEADER */}
      <header className="relative overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#2E3154] bg-gradient-to-br from-[#20223A] via-[#282B4A] to-[#1A1C30] p-4 text-white shadow-[0_12px_32px_rgba(32,34,58,0.12)] sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-indigo-500/20 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 size-40 rounded-full bg-emerald-500/10 blur-2xl" />

        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
                <Sparkles size={10} aria-hidden="true" />
                Container Liability
              </span>

              {isArchived && (
                <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-200 ring-1 ring-amber-400/30">{amritStaticT("Archived")}</span>
              )}
            </div>

            <h2
              id="security-deposit-title"
              className="mt-1.5 text-base sm:text-xl font-extrabold tracking-tight text-white"
            >{amritStaticT("Security Deposit")}</h2>

            <p className="mt-0.5 text-[11px] sm:text-xs text-slate-300">
              Refundable container deposit held separately from billing dues.
            </p>
          </div>

          <div className="flex size-10 sm:size-11 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-indigo-200">
            <ShieldCheck size={20} aria-hidden="true" />
          </div>
        </div>

        {/* Vault Balance Strip */}
        <div className="relative mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/20 px-3.5 py-3 sm:px-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-emerald-300">
              <Wallet size={19} aria-hidden="true" />
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Held Security Deposit
                </p>
                <LockKeyhole
                  size={11}
                  className="text-indigo-300"
                  aria-hidden="true"
                />
              </div>

              <p className="mt-0.5 text-xl sm:text-2xl font-extrabold tracking-tight text-white tabular-nums">
                {formatMoney(currentDeposit)}
              </p>
            </div>
          </div>

          <span
            className={`rounded-full px-2.5 py-1 text-[10px] sm:text-xs font-extrabold ${
              currentDeposit > 0
                ? "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/30"
                : "bg-white/10 text-slate-300"
            }`}
          >
            {currentDeposit > 0 ? "Refundable Deposit" : "No Deposit Held"}
          </span>
        </div>
      </header>

      {/* DEPOSIT ENTRY FORM */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:space-y-5 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] pb-2.5">
          <div>
            <h3 className="text-xs sm:text-sm font-extrabold text-[#20223A]">{amritStaticT("Update Deposit Record")}</h3>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Enter the total deposit amount held and receipt date.
            </p>
          </div>

          {hasChanged && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] sm:text-xs font-extrabold tabular-nums ${
                delta > 0
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              {delta > 0
                ? `+${formatMoney(delta)} increase`
                : `−${formatMoney(Math.abs(delta))} reduction`}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Amount + Quick Presets */}
          <div className="min-w-0">
            <label
              htmlFor="security-deposit-amount"
              className="mb-1.5 block text-[11px] sm:text-xs font-bold text-[#20223A]"
            >{amritStaticT("Security Deposit Amount (₹)")}<span className="ml-1 text-rose-500">*</span>
            </label>

            <div className="relative">
              <IndianRupee
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="security-deposit-amount"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={amount}
                onChange={handleAmountChange}
                className={`${inputClass} pl-10 tabular-nums`}
                placeholder="0.00"
                disabled={isArchived || isBusy}
                required
              />
            </div>

            {!isArchived && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[0, 200, 500, 1000, 2000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setAmount(String(preset));
                      clearMessages();
                    }}
                    className="rounded-lg border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-1 text-[10px] sm:text-[11px] font-bold text-slate-600 tabular-nums transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 active:scale-95"
                  >
                    ₹{preset.toLocaleString("en-IN")}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Date */}
          <div className="min-w-0">
            <label
              htmlFor="security-deposit-date"
              className="mb-1.5 block text-[11px] sm:text-xs font-bold text-[#20223A]"
            >{amritStaticT("Deposit Received Date")}<span className="ml-1 text-rose-500">*</span>
            </label>

            <div className="relative">
              <CalendarDays
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="security-deposit-date"
                type="date"
                value={receivedDate}
                max={getToday()}
                onChange={handleDateChange}
                className={`${inputClass} pl-10`}
                disabled={isArchived || isBusy}
                required
              />
            </div>

            <p className="mt-1.5 text-[11px] text-slate-500">
              Date when the deposit was collected from the customer.
            </p>
          </div>
        </div>

        {/* Description */}
        <label className="block min-w-0">
          <span className="mb-1.5 flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#20223A]">
            <FileText
              size={14}
              className="text-indigo-600"
              aria-hidden="true"
            />
            <span>Description / Receipt Remarks</span>
            <span className="font-normal text-slate-400">{amritStaticT("(Optional)")}</span>
          </span>

          <textarea
            rows={3}
            value={description}
            onChange={handleDescriptionChange}
            placeholder="Enter deposit receipt number, jar count covered, or refund terms..."
            className="min-h-24 w-full resize-y rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 py-2.5 text-xs sm:text-sm text-[#20223A] outline-none transition-all placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isArchived || isBusy}
          />
        </label>

        {/* Messages */}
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

        {/* Save & Reset Actions */}
        {!isArchived && (
          <div className="sticky bottom-2 z-20 rounded-2xl border border-[#E6E4DD] bg-white/95 p-3 shadow-lg backdrop-blur-xs sm:static sm:flex sm:items-center sm:justify-between sm:border-0 sm:border-t sm:border-[#F1EFEA] sm:bg-transparent sm:p-0 sm:pt-4 sm:shadow-none">
            {hasChanged ? (
              <button
                type="button"
                onClick={handleReset}
                disabled={isBusy}
                className="mb-2 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-4 text-xs font-bold text-slate-600 transition hover:bg-slate-100 hover:text-[#20223A] sm:mb-0 sm:w-auto"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>{amritStaticT("Reset")}</span>
              </button>
            ) : (
              <span className="hidden text-[11px] text-slate-400 sm:inline">
                Deposit liability is tracked separately from dues.
              </span>
            )}

            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-w-56"
            >
              {isBusy ? (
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
                  <Save size={16} aria-hidden="true" />
                  <span>{amritStaticT("Save Security Deposit")}</span>
                </>
              )}
            </button>
          </div>
        )}
      </form>

      {/* ACCOUNTING INFORMATION */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-100 bg-gradient-to-r from-[#EEF0FF]/70 to-white p-3.5 sm:p-4">
        <Info
          size={17}
          className="mt-0.5 shrink-0 text-indigo-700"
          aria-hidden="true"
        />

        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-extrabold text-[#20223A]">
            Separate Accounting Treatment
          </p>
          <p className="mt-0.5 text-[11px] leading-5 text-slate-600 sm:text-xs">
            Security Deposit is held as a refundable liability against jars or dispensers. It does not offset Opening Balance, pending dues, or invoice totals unless explicitly adjusted.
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
            This customer is archived. Security deposit editing is disabled.
          </span>
        </div>
      )}
    </section>
  );
}

export default memo(SecurityDepositSection);