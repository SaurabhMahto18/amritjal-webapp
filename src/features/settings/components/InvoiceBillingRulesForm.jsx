import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FileSpreadsheet,
  Save,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  Hash,
  CalendarClock,
  Receipt,
  RefreshCw,
  Calculator,
  Scale,
  Percent,
  CalendarCheck2,
  QrCode,
  Landmark,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";

const DEFAULT_BILLING_RULES = {
  invoicePrefix: "AJ-2026-",
  nextInvoiceNumber: "1",
  billingCycleDay: 1,
  defaultDueDays: 7,
  defaultGstPercent: 0,
  lateFeeAmount: "0",
  autoCarryForwardDue: true,
  showJarBalanceOnInvoice: true,
  roundOffInvoiceTotal: true,
  showUpiQrOnInvoice: true,
  showBankDetailsOnInvoice: true,
};

const DUE_DAY_PRESETS = [
  { label: "Due on Receipt", days: 0 },
  { label: "7 Days", days: 7 },
  { label: "15 Days", days: 15 },
  { label: "30 Days", days: 30 },
];

const GST_PRESETS = [0, 5, 12, 18];

const INPUT_CLASS =
  "w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 py-2.5 text-sm font-semibold text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-indigo-500/10";

function RuleToggle({ icon: Icon, title, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3.5 border-b border-[#F1EFEA] px-4 py-3.5 last:border-b-0">
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
          <Icon size={16} />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#20223A] sm:text-sm">{title}</p>
          <p className="mt-0.5 text-[11px] leading-4 text-slate-500">
            {description}
          </p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
          checked ? "bg-[#25294D]" : "bg-slate-300"
        }`}
      >
        <span
          className={`absolute top-0.5 size-5 rounded-full bg-white shadow-xs transition-all duration-200 ${
            checked ? "left-[22px]" : "left-0.5"
          }`}
        />
      </button>
    </div>
  );
}

export default function InvoiceBillingRulesForm() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [businessId, setBusinessId] = useState(null);
  const [existingAdditionalSettings, setExistingAdditionalSettings] = useState(
    {}
  );
  const [rules, setRules] = useState(DEFAULT_BILLING_RULES);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  const loadRules = useCallback(async () => {
    setLoading(true);
    setStatus({ type: "", message: "" });

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) throw new Error("Please sign in to continue.");

      const { data: business, error: bizError } = await supabase
        .from("businesses")
        .select("id")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (bizError) throw bizError;
      if (!business) throw new Error("Create your Agency Profile first.");

      setBusinessId(business.id);

      const { data: settings, error: settingsError } = await supabase
        .from("business_invoice_settings")
        .select("additional_settings")
        .eq("business_id", business.id)
        .maybeSingle();

      if (settingsError) throw settingsError;

      const savedAdditional = settings?.additional_settings || {};
      setExistingAdditionalSettings(savedAdditional);

      setRules({
        ...DEFAULT_BILLING_RULES,
        ...(savedAdditional.billingRules || {}),
      });
    } catch (err) {
      setStatus({
        type: "error",
        message: err.message || "Unable to load invoice & billing rules.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  function updateRule(key, value) {
    setRules((prev) => ({ ...prev, [key]: value }));
    setStatus({ type: "", message: "" });
  }

  async function handleSave(event) {
    event.preventDefault();
    if (!businessId) return;

    setSaving(true);
    setStatus({ type: "", message: "" });

    try {
      const sanitizedRules = {
        ...rules,
        invoicePrefix: rules.invoicePrefix.trim().toUpperCase() || "INV-",
        nextInvoiceNumber: String(
          Math.max(1, Number(rules.nextInvoiceNumber) || 1)
        ),
        billingCycleDay: Math.min(
          28,
          Math.max(1, Number(rules.billingCycleDay) || 1)
        ),
        defaultDueDays: Math.max(0, Number(rules.defaultDueDays) || 0),
        defaultGstPercent: Math.min(
          28,
          Math.max(0, Number(rules.defaultGstPercent) || 0)
        ),
        lateFeeAmount: String(Math.max(0, Number(rules.lateFeeAmount) || 0)),
      };

      const mergedAdditionalSettings = {
        ...existingAdditionalSettings,
        billingRules: sanitizedRules,
      };

      const { error } = await supabase
        .from("business_invoice_settings")
        .upsert(
          {
            business_id: businessId,
            additional_settings: mergedAdditionalSettings,
          },
          { onConflict: "business_id" }
        );

      if (error) throw error;

      setExistingAdditionalSettings(mergedAdditionalSettings);
      setRules(sanitizedRules);
      setStatus({
        type: "success",
        message: "Invoice & billing rules saved successfully.",
      });
    } catch (err) {
      setStatus({
        type: "error",
        message: err.message || "Unable to save billing rules.",
      });
    } finally {
      setSaving(false);
    }
  }

  const previewInvoiceNumber = useMemo(() => {
    const prefix = rules.invoicePrefix.trim().toUpperCase() || "INV-";
    const seq = String(
      Math.max(1, Number(rules.nextInvoiceNumber) || 1)
    ).padStart(4, "0");
    return `${prefix}${seq}`;
  }, [rules.invoicePrefix, rules.nextInvoiceNumber]);

  const previewDueDate = useMemo(() => {
    const date = new Date();
    date.setDate(date.getDate() + (Number(rules.defaultDueDays) || 0));
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(date);
  }, [rules.defaultDueDays]);

  if (loading) {
    return (
      <section className="flex min-h-64 items-center justify-center rounded-[22px] border border-[#E6E4DD] bg-white p-8">
        <LoaderCircle size={20} className="animate-spin text-[#4F46E5]" />
        <span className="ml-3 text-sm font-medium text-slate-500">{amritStaticT("Loading billing rules...")}</span>
      </section>
    );
  }

  return (
    <form onSubmit={handleSave}>
      <section className="rounded-[22px] border border-[#E6E4DD] bg-white p-4 shadow-[0_6px_24px_rgba(32,34,58,0.04)] sm:p-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F1EFEA] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
              <FileSpreadsheet size={21} />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-[#20223A] sm:text-lg">{amritStaticT("Invoice & Billing Rules")}</h2>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                Configure invoice numbering, monthly cycle date, GST defaults & payment display.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadRules}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
          >
            <RefreshCw size={13} />{amritStaticT("Reload")}</button>
        </div>

        {/* 1. Numbering & Monthly Billing Cycle */}
        <div className="mt-6">
          <h3 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("1. Invoice Numbering & Billing Cycle")}</h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="invoicePrefix"
                className="mb-1.5 block text-xs font-bold text-[#20223A]"
              >{amritStaticT("Invoice Prefix")}</label>
              <div className="relative">
                <Hash
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="invoicePrefix"
                  type="text"
                  maxLength={16}
                  value={rules.invoicePrefix}
                  onChange={(e) =>
                    updateRule("invoicePrefix", e.target.value.toUpperCase())
                  }
                  placeholder="AJ-2026-"
                  className={`${INPUT_CLASS} pl-9 font-mono uppercase`}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="nextInvoiceNumber"
                className="mb-1.5 block text-xs font-bold text-[#20223A]"
              >{amritStaticT("Next Sequence No.")}</label>
              <input
                id="nextInvoiceNumber"
                type="text"
                inputMode="numeric"
                maxLength={8}
                value={rules.nextInvoiceNumber}
                onChange={(e) =>
                  updateRule(
                    "nextInvoiceNumber",
                    e.target.value.replace(/\D/g, "")
                  )
                }
                placeholder="1"
                className={`${INPUT_CLASS} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label
                htmlFor="billingCycleDay"
                className="mb-1.5 block text-xs font-bold text-[#20223A]"
              >{amritStaticT("Monthly Billing Day (1–28)")}</label>
              <div className="relative">
                <CalendarCheck2
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="billingCycleDay"
                  type="number"
                  min={1}
                  max={28}
                  value={rules.billingCycleDay}
                  onChange={(e) =>
                    updateRule("billingCycleDay", Number(e.target.value))
                  }
                  className={`${INPUT_CLASS} pl-10 tabular-nums`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 2. Payment Due Terms, GST & Late Fee */}
        <div className="mt-6">
          <h3 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("2. Payment Due Terms, Tax & Overdue Fee")}</h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {/* Due Days */}
            <div className="sm:col-span-2">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="defaultDueDays"
                  className="text-xs font-bold text-[#20223A]"
                >{amritStaticT("Payment Due Window (Days)")}</label>

                <div className="flex flex-wrap gap-1">
                  {DUE_DAY_PRESETS.map((preset) => (
                    <button
                      key={preset.days}
                      type="button"
                      onClick={() => updateRule("defaultDueDays", preset.days)}
                      className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold transition ${
                        Number(rules.defaultDueDays) === preset.days
                          ? "border-[#25294D] bg-[#25294D] text-white"
                          : "border-[#E6E4DD] bg-[#FAF9F5] text-slate-600 hover:border-indigo-200"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <CalendarClock
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="defaultDueDays"
                  type="number"
                  min={0}
                  max={180}
                  value={rules.defaultDueDays}
                  onChange={(e) =>
                    updateRule("defaultDueDays", Number(e.target.value))
                  }
                  className={`${INPUT_CLASS} pl-10 tabular-nums`}
                />
              </div>
            </div>

            {/* Late Fee */}
            <div>
              <label
                htmlFor="lateFeeAmount"
                className="mb-1.5 block text-xs font-bold text-[#20223A]"
              >{amritStaticT("Overdue Late Fee (₹)")}</label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  ₹
                </span>
                <input
                  id="lateFeeAmount"
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  value={rules.lateFeeAmount}
                  onChange={(e) =>
                    updateRule("lateFeeAmount", e.target.value.replace(/\D/g, ""))
                  }
                  placeholder="0"
                  className={`${INPUT_CLASS} pl-8 tabular-nums`}
                />
              </div>
            </div>

            {/* Default GST Rate */}
            <div className="sm:col-span-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-xl bg-white text-indigo-700 ring-1 ring-indigo-100">
                    <Percent size={15} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#20223A]">
                      Default GST Rate on Water Products
                    </p>
                    <p className="text-[11px] text-slate-500">
                      0% for exempt packaged drinking water or select applicable slab
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {GST_PRESETS.map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => updateRule("defaultGstPercent", rate)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold tabular-nums transition ${
                        Number(rules.defaultGstPercent) === rate
                          ? "border-[#25294D] bg-[#25294D] text-white"
                          : "border-[#E6E4DD] bg-white text-slate-700 hover:border-indigo-300"
                      }`}
                    >
                      {rate}%
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live Invoice Stamp Preview */}
        <div className="mt-5 rounded-2xl border border-dashed border-[#DCD9D0] bg-[#FAF9F5] p-3.5">
          <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <Receipt size={12} className="text-indigo-600" />
            Live Invoice Stamp Preview
          </p>
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#ECEAE2] bg-white p-3.5 sm:grid-cols-4">
            <div>
              <span className="text-[10px] font-medium text-slate-400">
                Sample Bill No.
              </span>
              <p className="font-mono text-xs font-extrabold text-[#20223A] sm:text-sm">
                {previewInvoiceNumber}
              </p>
            </div>
            <div>
              <span className="text-[10px] font-medium text-slate-400">
                Monthly Cycle
              </span>
              <p className="text-xs font-bold text-[#20223A]">
                {rules.billingCycleDay}
                {rules.billingCycleDay === 1
                  ? "st"
                  : rules.billingCycleDay === 2
                    ? "nd"
                    : rules.billingCycleDay === 3
                      ? "rd"
                      : "th"}{" "}
                of every month
              </p>
            </div>
            <div>
              <span className="text-[10px] font-medium text-slate-400">
                Tax Slab
              </span>
              <p className="text-xs font-bold text-indigo-700">
                {Number(rules.defaultGstPercent) === 0
                  ? "0% (Tax Exempt)"
                  : `${rules.defaultGstPercent}% GST`}
              </p>
            </div>
            <div className="sm:text-right">
              <span className="text-[10px] font-medium text-slate-400">
                Due Date (Today)
              </span>
              <p className="text-xs font-bold text-emerald-700">
                {previewDueDate}
              </p>
            </div>
          </div>
        </div>

        {/* 3. Automation & Invoice Display Toggles */}
        <div className="mt-6">
          <h3 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("3. Ledger & Invoice Print Controls")}</h3>
          <div className="overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white">
            <RuleToggle
              icon={Calculator}
              title="Auto-Carry Forward Previous Balance"
              description="Include unpaid customer dues from prior billing cycles in new monthly invoices."
              checked={rules.autoCarryForwardDue}
              onChange={(val) => updateRule("autoCarryForwardDue", val)}
            />
            <RuleToggle
              icon={FileSpreadsheet}
              title="Display Jar Balance Summary on Bill"
              description="Print delivered, returned, and pending jar counts on customer invoices."
              checked={rules.showJarBalanceOnInvoice}
              onChange={(val) => updateRule("showJarBalanceOnInvoice", val)}
            />
            <RuleToggle
              icon={QrCode}
              title="Print UPI QR Code on Invoice"
              description="Show your saved UPI QR code on PDF and thermal bills for instant payment."
              checked={rules.showUpiQrOnInvoice}
              onChange={(val) => updateRule("showUpiQrOnInvoice", val)}
            />
            <RuleToggle
              icon={Landmark}
              title="Print Bank Account Details on Invoice"
              description="Display your registered bank name, account number, and IFSC code."
              checked={rules.showBankDetailsOnInvoice}
              onChange={(val) => updateRule("showBankDetailsOnInvoice", val)}
            />
            <RuleToggle
              icon={Scale}
              title="Round Off Invoice Total"
              description="Automatically round net payable amounts to the nearest whole Rupee."
              checked={rules.roundOffInvoiceTotal}
              onChange={(val) => updateRule("roundOffInvoiceTotal", val)}
            />
          </div>
        </div>

        {/* Status Message */}
        {status.message && (
          <div
            className={`mt-5 flex items-start gap-2 rounded-xl border p-3.5 text-xs font-medium ${
              status.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            {status.type === "success" ? (
              <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
            ) : (
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
            )}
            <span>{status.message}</span>
          </div>
        )}

        {/* Save Button */}
        <div className="mt-6 flex justify-end border-t border-[#F1EFEA] pt-5">
          <button
            type="submit"
            disabled={saving || !businessId}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25294D] px-6 py-3 text-xs font-bold text-white shadow-[0_8px_18px_rgba(37,41,77,0.2)] transition hover:bg-indigo-700 disabled:opacity-60 sm:w-auto"
          >
            {saving ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            {saving ? amritStaticT("Saving...") : amritStaticT("Save Billing Rules")}
          </button>
        </div>
      </section>
    </form>
  );
}
