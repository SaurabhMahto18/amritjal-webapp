import { useLanguage as useAmritStaticLanguage } from "../../../../../i18n/LanguageProvider";
import { memo, useEffect, useState } from "react";
import {
  CalendarDays,
  Info,
  Mail,
  Phone,
  ReceiptText,
  Save,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  ShieldCheck,
  FileText,
  Clock3,
  Sparkles,
} from "lucide-react";

const initialPreferences = {
  invoiceFrequency: "monthly",
  paymentTerms: "7",
  gstInvoice: false,
  billingEmail: "",
  billingPhone: "",
  invoiceNotes: "",
};

const inputClass =
  "h-11 w-full min-w-0 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 text-xs sm:text-sm font-bold text-[#20223A] outline-none transition-all duration-200 placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60";

function FrequencyCard({
  value,
  selected,
  onChange,
  disabled,
  title,
  description,
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      onClick={() => onChange(value)}
      className={`group flex min-h-[88px] min-w-0 flex-col justify-between rounded-2xl border p-3 text-left transition-all duration-200 active:scale-[0.98] sm:p-4 disabled:cursor-not-allowed disabled:opacity-60 ${
        selected
          ? "border-indigo-600 bg-gradient-to-br from-[#EEF0FF]/90 to-white ring-2 ring-indigo-500/15 shadow-xs"
          : "border-[#E6E4DD] bg-[#FAF9F5] hover:border-indigo-200 hover:bg-white"
      }`}
    >
      <div className="flex w-full items-center justify-between gap-2">
        <span
          className={`flex size-8 items-center justify-center rounded-xl transition-colors ${
            selected
              ? "bg-indigo-600 text-white shadow-2xs"
              : "bg-white text-slate-500 ring-1 ring-[#ECEAE2] group-hover:text-indigo-600"
          }`}
        >
          <CalendarDays size={15} aria-hidden="true" />
        </span>

        <span
          aria-hidden="true"
          className={`flex size-5 items-center justify-center rounded-full border transition-colors ${
            selected
              ? "border-indigo-600 bg-indigo-600"
              : "border-slate-300 bg-white"
          }`}
        >
          {selected && <span className="size-2 rounded-full bg-white" />}
        </span>
      </div>

      <span className="mt-2.5 block min-w-0">
        <span className="block text-xs sm:text-sm font-extrabold text-[#20223A]">
          {title}
        </span>
        <span className="mt-0.5 block text-[11px] leading-4 text-slate-500">
          {description}
        </span>
      </span>
    </button>
  );
}

function ContactField({
  label,
  name,
  value,
  onChange,
  placeholder,
  icon: Icon,
  type = "text",
  inputMode,
  autoComplete,
  disabled,
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-[11px] sm:text-xs font-bold text-[#20223A]">
        {label}
      </span>

      <div className="relative">
        <Icon
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />

        <input
          id={name}
          name={name}
          type={type}
          inputMode={inputMode}
          value={value ?? ""}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          className={`${inputClass} pl-10`}
        />
      </div>
    </label>
  );
}

function InvoicePreferenceSection({
  customer,
  isArchived = false,
  preferences,
  onSave,
  saving = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [form, setForm] = useState(() => ({
    ...initialPreferences,
    ...(preferences || {}),
    billingEmail: preferences?.billingEmail ?? customer?.email ?? "",
    billingPhone:
      preferences?.billingPhone ??
      customer?.billingPhone ??
      customer?.phone ??
      "",
  }));

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    setForm({
      ...initialPreferences,
      ...(preferences || {}),
      billingEmail: preferences?.billingEmail ?? customer?.email ?? "",
      billingPhone:
        preferences?.billingPhone ??
        customer?.billingPhone ??
        customer?.phone ??
        "",
    });

    setError("");
    setSuccess("");
  }, [
    customer?.id,
    customer?.email,
    customer?.phone,
    customer?.billingPhone,
    preferences,
  ]);

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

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

    if (!["daily", "weekly", "monthly"].includes(form.invoiceFrequency)) {
      setError("Please select a valid invoice frequency.");
      return;
    }

    const paymentTerms = Number(form.paymentTerms);

    if (
      String(form.paymentTerms).trim() === "" ||
      !Number.isInteger(paymentTerms) ||
      paymentTerms < 0 ||
      paymentTerms > 365
    ) {
      setError("Payment terms must be between 0 and 365 days.");
      return;
    }

    const billingEmail = String(form.billingEmail || "").trim();

    if (
      billingEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(billingEmail)
    ) {
      setError("Please enter a valid billing email address.");
      return;
    }

    if (typeof onSave !== "function") {
      setError("Invoice preferences are not connected to the database yet.");
      return;
    }

    try {
      await onSave({
        customerId: customer.id,
        ...form,
        billingEmail,
        paymentTerms,
      });

      setSuccess("Invoice preferences saved successfully.");
    } catch (err) {
      setError(err?.message || "Unable to save invoice preferences.");
    }
  }

  const frequencyOptions = [
    {
      value: "daily",
      title: "Daily",
      description: "Generated every day",
    },
    {
      value: "weekly",
      title: "Weekly",
      description: "Generated once a week",
    },
    {
      value: "monthly",
      title: "Monthly",
      description: "Generated once a month",
    },
  ];

  const termsCount = Math.max(0, Number(form.paymentTerms) || 0);

  return (
    <section
      aria-labelledby="invoice-preference-title"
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
                Billing Configuration
              </span>

              {isArchived && (
                <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-200 ring-1 ring-amber-400/30">{amritStaticT("Archived")}</span>
              )}
            </div>

            <h2
              id="invoice-preference-title"
              className="mt-1.5 text-base sm:text-xl font-extrabold tracking-tight text-white"
            >{amritStaticT("Invoice Preferences")}</h2>

            <p className="mt-0.5 text-[11px] sm:text-xs text-slate-300">
              Set billing cycle, due window, GST mode & recipient contacts.
            </p>
          </div>

          <div className="flex size-10 sm:size-11 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-indigo-200">
            <ReceiptText size={20} aria-hidden="true" />
          </div>
        </div>

        {/* Live Billing Snapshot Strip */}
        <div className="relative mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-black/20 p-2.5 sm:p-3">
          <div className="min-w-0 px-1">
            <p className="truncate text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Cycle")}</p>
            <p className="mt-0.5 truncate text-xs sm:text-sm font-extrabold capitalize text-white">
              {form.invoiceFrequency}
            </p>
          </div>

          <div className="min-w-0 border-x border-white/10 px-2">
            <p className="truncate text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Due Terms
            </p>
            <p className="mt-0.5 truncate text-xs sm:text-sm font-extrabold text-indigo-200 tabular-nums">
              {termsCount === 0 ? "Immediate" : `Net ${termsCount}d`}
            </p>
          </div>

          <div className="min-w-0 px-1">
            <p className="truncate text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Tax Format
            </p>
            <p
              className={`mt-0.5 truncate text-xs sm:text-sm font-extrabold ${
                form.gstInvoice ? "text-amber-300" : "text-emerald-300"
              }`}
            >
              {form.gstInvoice ? "GST Invoice" : amritStaticT("Standard")}
            </p>
          </div>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-5">
        {/* 01 · INVOICE GENERATION FREQUENCY */}
        <section className="rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-5">
          <div className="mb-3.5 border-b border-[#F1EFEA] pb-2.5">
            <h3 className="text-xs sm:text-sm font-extrabold text-[#20223A]">{amritStaticT("01. Invoice Generation Frequency")}</h3>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Choose how frequently statements are generated for this customer.
            </p>
          </div>

          <fieldset
            disabled={isArchived || saving}
            className="grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-3 sm:gap-3"
          >
            <legend className="sr-only">{amritStaticT("Invoice Generation Frequency")}</legend>

            {frequencyOptions.map((option) => (
              <FrequencyCard
                key={option.value}
                {...option}
                selected={form.invoiceFrequency === option.value}
                onChange={(value) => updateField("invoiceFrequency", value)}
                disabled={isArchived || saving}
              />
            ))}
          </fieldset>
        </section>

        {/* 02 · PAYMENT TERMS & GST PREFERENCE */}
        <div className="grid grid-cols-1 gap-3.5 sm:gap-5 lg:grid-cols-2">
          {/* Payment Terms */}
          <section className="rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-5">
            <div className="mb-3 flex items-center gap-2 border-b border-[#F1EFEA] pb-2.5">
              <Clock3
                size={16}
                className="text-indigo-600"
                aria-hidden="true"
              />
              <h3 className="text-xs sm:text-sm font-extrabold text-[#20223A]">{amritStaticT("02. Payment Terms")}</h3>
            </div>

            <label htmlFor="payment-terms" className="block">
              <span className="mb-1.5 block text-[11px] sm:text-xs font-bold text-[#20223A]">
                Payment Due Period (Days)
              </span>

              <div className="relative">
                <CalendarDays
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="payment-terms"
                  name="paymentTerms"
                  type="number"
                  min="0"
                  max="365"
                  step="1"
                  inputMode="numeric"
                  value={form.paymentTerms}
                  onChange={(event) =>
                    updateField("paymentTerms", event.target.value)
                  }
                  className={`${inputClass} pl-10 tabular-nums`}
                  disabled={isArchived || saving}
                />
              </div>
            </label>

            {!isArchived && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[
                  { label: "Immediate (0d)", value: "0" },
                  { label: "7 Days", value: "7" },
                  { label: "15 Days", value: "15" },
                  { label: "30 Days", value: "30" },
                ].map((preset) => {
                  const active = String(form.paymentTerms) === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      disabled={saving}
                      onClick={() => updateField("paymentTerms", preset.value)}
                      className={`rounded-lg border px-2.5 py-1 text-[10px] sm:text-[11px] font-bold transition active:scale-95 ${
                        active
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-[#ECEAE2] bg-[#FAF9F5] text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            )}

            <p className="mt-2 text-[11px] leading-4 text-slate-500">
              Enter 0 for payment due immediately, or up to 365 days.
            </p>
          </section>

          {/* GST Preference */}
          <section className="flex flex-col justify-between rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-5">
            <div>
              <div className="mb-3 flex items-center gap-2 border-b border-[#F1EFEA] pb-2.5">
                <ReceiptText
                  size={16}
                  className="text-indigo-600"
                  aria-hidden="true"
                />
                <h3 className="text-xs sm:text-sm font-extrabold text-[#20223A]">{amritStaticT("03. GST Tax Preference")}</h3>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={Boolean(form.gstInvoice)}
                aria-label={amritStaticT("Enable GST Invoice")}
                disabled={isArchived || saving}
                onClick={() =>
                  updateField("gstInvoice", !Boolean(form.gstInvoice))
                }
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 ${
                  form.gstInvoice
                    ? "border-amber-400 bg-gradient-to-r from-amber-50/90 to-white ring-2 ring-amber-500/15"
                    : "border-[#ECEAE2] bg-[#FAF9F5] hover:bg-white"
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold text-[#20223A]">{amritStaticT("Enable GST Invoice")}</p>
                  <p className="mt-0.5 text-[11px] leading-4 text-slate-500">
                    Include GST tax breakdown on generated invoices.
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    form.gstInvoice ? "bg-amber-600" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`size-4 rounded-full bg-white shadow-xs transition-transform ${
                      form.gstInvoice ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </span>
              </button>
            </div>

            {form.gstInvoice ? (
              <div className="mt-3 rounded-xl border border-amber-200/80 bg-amber-50/80 p-3">
                <p className="text-[11px] leading-4 text-amber-950">
                  GST invoice preference is active. Ensure valid business and customer GSTIN details are configured for tax compliance.
                </p>
              </div>
            ) : (
              <p className="mt-3 text-[11px] text-slate-400">
                Standard non-GST receipt format is currently selected.
              </p>
            )}
          </section>
        </div>

        {/* 04 · BILLING CONTACT DETAILS */}
        <section className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]">
          <div className="flex items-center gap-3 border-b border-[#F1EFEA] bg-[#FAF9F5]/70 px-4 py-3 sm:px-5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
              <Phone size={17} aria-hidden="true" />
            </div>

            <div>
              <h3 className="text-xs sm:text-sm font-extrabold text-[#20223A]">{amritStaticT("04. Billing Contact Details")}</h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Recipient email and phone for digital invoices.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 p-3.5 sm:grid-cols-2 sm:gap-4 sm:p-5">
            <ContactField
              label="Billing Email"
              name="billing-email"
              value={form.billingEmail}
              onChange={(event) =>
                updateField("billingEmail", event.target.value)
              }
              placeholder="billing@example.com"
              icon={Mail}
              type="email"
              autoComplete="email"
              disabled={isArchived || saving}
            />

            <ContactField
              label="Billing Mobile Number"
              name="billing-phone"
              value={form.billingPhone}
              onChange={(event) =>
                updateField("billingPhone", event.target.value)
              }
              placeholder="10-digit billing mobile"
              icon={Phone}
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              disabled={isArchived || saving}
            />
          </div>
        </section>

        {/* 05 · INVOICE NOTES */}
        <section className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]">
          <div className="flex items-center gap-3 border-b border-[#F1EFEA] bg-[#FAF9F5]/70 px-4 py-3 sm:px-5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
              <FileText size={17} aria-hidden="true" />
            </div>

            <div>
              <h3 className="text-xs sm:text-sm font-extrabold text-[#20223A]">{amritStaticT("05. Invoice Footer Notes")}</h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Optional payment instructions or PO references printed on bills.
              </p>
            </div>
          </div>

          <div className="p-3.5 sm:p-5">
            <label htmlFor="invoice-notes" className="sr-only">{amritStaticT("Invoice Notes")}</label>

            <textarea
              id="invoice-notes"
              name="invoiceNotes"
              rows={3}
              value={form.invoiceNotes}
              onChange={(event) =>
                updateField("invoiceNotes", event.target.value)
              }
              className="min-h-24 w-full resize-y rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 py-2.5 text-xs sm:text-sm text-[#20223A] outline-none transition-all placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60"
              placeholder="Additional invoice instructions, PO number, or payment notes..."
              disabled={isArchived || saving}
            />
          </div>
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

        {/* SAVE ACTION BAR */}
        {!isArchived && (
          <div className="sticky bottom-2 z-20 rounded-2xl border border-[#E6E4DD] bg-white/95 p-3 shadow-lg backdrop-blur-xs sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-w-56"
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
                  <Save size={16} aria-hidden="true" />
                  <span>{amritStaticT("Save Invoice Preference")}</span>
                </>
              )}
            </button>
          </div>
        )}
      </form>

      {/* WORKFLOW INFORMATION */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-100 bg-gradient-to-r from-[#EEF0FF]/70 to-white p-3.5 sm:p-4">
        <Info
          size={17}
          className="mt-0.5 shrink-0 text-indigo-700"
          aria-hidden="true"
        />

        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-extrabold text-[#20223A]">
            Billing Workflow Information
          </p>
          <p className="mt-0.5 text-[11px] leading-5 text-slate-600 sm:text-xs">
            These preferences configure how statements are scheduled and formatted for this customer. Invoice generation and delivery follow your connected billing workflow.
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
            This customer is archived. Invoice preferences cannot be edited.
          </span>
        </div>
      )}
    </section>
  );
}

export default memo(InvoicePreferenceSection);
