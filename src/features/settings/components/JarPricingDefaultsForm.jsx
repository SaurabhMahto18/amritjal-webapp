import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useState } from "react";
import {
  Package,
  Save,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  RotateCcw,
  Calculator,
  AlertTriangle,
  Sparkles,
  FileCheck2,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";

const DEFAULT_RATES = {
  capsuleJarCharge: "200",
  thermalJarCharge: "600",
  dispenserJarCharge: "150",
  damagedJarPenalty: "250",
  lostCamperPenalty: "750",
  freeTrialJars: "0",
  depositRefundPolicy: "Refundable upon return of undamaged jars & cleared dues.",
  requireDepositOnSignup: true,
};

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

export default function JarPricingDefaultsForm() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [businessId, setBusinessId] = useState(null);
  const [existingAdditionalSettings, setExistingAdditionalSettings] = useState(
    {}
  );
  const [rates, setRates] = useState(DEFAULT_RATES);
  const [simQty, setSimQty] = useState({ capsule: 2, thermal: 0, dispenser: 1 });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  const loadRates = useCallback(async () => {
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
        .select(
          "capsule_jar_charge, thermal_jar_charge, dispenser_jar_charge, additional_settings"
        )
        .eq("business_id", business.id)
        .maybeSingle();

      if (settingsError) throw settingsError;

      const savedAdditional = settings?.additional_settings || {};
      const savedJarExtras = savedAdditional.jarPricingExtras || {};

      setExistingAdditionalSettings(savedAdditional);
      setRates({
        ...DEFAULT_RATES,
        ...savedJarExtras,
        capsuleJarCharge: String(settings?.capsule_jar_charge ?? 200),
        thermalJarCharge: String(settings?.thermal_jar_charge ?? 600),
        dispenserJarCharge: String(settings?.dispenser_jar_charge ?? 150),
      });
    } catch (err) {
      setStatus({
        type: "error",
        message: err.message || "Unable to load jar deposit defaults.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRates();
  }, [loadRates]);

  function handleNumericChange(key, value) {
    if (value === "" || /^\d{0,6}$/.test(value)) {
      setRates((prev) => ({ ...prev, [key]: value }));
      setStatus({ type: "", message: "" });
    }
  }

  async function handleSave(event) {
    event.preventDefault();
    if (!businessId) return;

    setSaving(true);
    setStatus({ type: "", message: "" });

    try {
      const mergedAdditional = {
        ...existingAdditionalSettings,
        jarPricingExtras: {
          damagedJarPenalty: String(Number(rates.damagedJarPenalty) || 0),
          lostCamperPenalty: String(Number(rates.lostCamperPenalty) || 0),
          freeTrialJars: String(Number(rates.freeTrialJars) || 0),
          depositRefundPolicy: rates.depositRefundPolicy.trim(),
          requireDepositOnSignup: Boolean(rates.requireDepositOnSignup),
        },
      };

      const payload = {
        business_id: businessId,
        capsule_jar_charge: Number(rates.capsuleJarCharge) || 0,
        thermal_jar_charge: Number(rates.thermalJarCharge) || 0,
        dispenser_jar_charge: Number(rates.dispenserJarCharge) || 0,
        additional_settings: mergedAdditional,
      };

      const { error } = await supabase
        .from("business_invoice_settings")
        .upsert(payload, { onConflict: "business_id" });

      if (error) throw error;

      setExistingAdditionalSettings(mergedAdditional);
      setStatus({
        type: "success",
        message: "Jar deposit & penalty rates saved successfully.",
      });
    } catch (err) {
      setStatus({
        type: "error",
        message: err.message || "Unable to save deposit rates.",
      });
    } finally {
      setSaving(false);
    }
  }

  const simulatedTotal =
    simQty.capsule * (Number(rates.capsuleJarCharge) || 0) +
    simQty.thermal * (Number(rates.thermalJarCharge) || 0) +
    simQty.dispenser * (Number(rates.dispenserJarCharge) || 0);

  if (loading) {
    return (
      <section className="flex min-h-64 items-center justify-center rounded-[22px] border border-[#E6E4DD] bg-white p-8">
        <LoaderCircle size={20} className="animate-spin text-[#4F46E5]" />
        <span className="ml-3 text-sm font-medium text-slate-500">{amritStaticT("Loading jar deposit settings...")}</span>
      </section>
    );
  }

  return (
    <form onSubmit={handleSave}>
      <section className="rounded-[22px] border border-[#E6E4DD] bg-white p-4 shadow-[0_6px_24px_rgba(32,34,58,0.04)] sm:p-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F1EFEA] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 ring-1 ring-amber-100">
              <Package size={21} />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-[#20223A] sm:text-lg">{amritStaticT("Jar & Deposit Defaults")}</h2>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                Configure refundable jar deposits, damage penalties, and onboarding rules.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRates(DEFAULT_RATES)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
          >
            <RotateCcw size={13} />{amritStaticT("Reset Standard")}</button>
        </div>

        {/* Info Banner */}
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-indigo-200/70 bg-indigo-50/50 p-3.5">
          <ShieldCheck size={19} className="mt-0.5 shrink-0 text-indigo-700" />
          <p className="text-xs leading-5 text-slate-600">
            These standard rates auto-populate when onboarding new residential or
            commercial customers and when issuing extra jars for events.
          </p>
        </div>

        {/* Section 1: Refundable Security Deposits */}
        <div className="mt-6">
          <h3 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("1. Refundable Security Deposit Rates (Per Unit)")}</h3>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            {[
              {
                key: "capsuleJarCharge",
                title: "20L Capsule Jar",
                subtitle: "Standard RO water jar",
                badge: "Most Common",
              },
              {
                key: "thermalJarCharge",
                title: "Thermal / Camper",
                subtitle: "Insulated chilled jar",
                badge: "Event / Commercial",
              },
              {
                key: "dispenserJarCharge",
                title: "Water Dispenser",
                subtitle: "Tabletop / stand unit",
                badge: "Accessory",
              },
            ].map((item) => (
              <div
                key={item.key}
                className="rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-4 transition hover:border-indigo-200 hover:bg-white"
              >
                <span className="inline-block rounded-md bg-white px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-indigo-700 ring-1 ring-indigo-100">
                  {item.badge}
                </span>
                <p className="mt-2 text-sm font-bold text-[#20223A]">
                  {item.title}
                </p>
                <p className="text-[11px] text-slate-500">{item.subtitle}</p>

                <div className="relative mt-3">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    ₹
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={rates[item.key]}
                    onChange={(e) => handleNumericChange(item.key, e.target.value)}
                    className="w-full rounded-xl border border-[#E6E4DD] bg-white py-2.5 pl-7 pr-3 text-sm font-extrabold text-[#20223A] tabular-nums outline-none transition focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-500/10"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 2: Damage / Lost Penalties & Trial Jars */}
        <div className="mt-6">
          <h3 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("2. Damage / Lost Penalties & Trial Policy")}</h3>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div className="rounded-2xl border border-rose-200/70 bg-rose-50/30 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-900">
                <AlertTriangle size={14} className="text-rose-600" />
                Damaged / Lost 20L Jar
              </div>
              <p className="mt-0.5 text-[10px] text-slate-500">
                Deduction if jar is broken or unreturned
              </p>
              <div className="relative mt-2.5">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  ₹
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={rates.damagedJarPenalty}
                  onChange={(e) =>
                    handleNumericChange("damagedJarPenalty", e.target.value)
                  }
                  className="w-full rounded-xl border border-[#E6E4DD] bg-white py-2 pl-7 pr-3 text-sm font-bold text-[#20223A] tabular-nums outline-none focus:border-[#4F46E5]"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-rose-200/70 bg-rose-50/30 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-900">
                <AlertTriangle size={14} className="text-rose-600" />
                Lost Thermal Camper
              </div>
              <p className="mt-0.5 text-[10px] text-slate-500">
                Penalty for missing event camper
              </p>
              <div className="relative mt-2.5">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  ₹
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={rates.lostCamperPenalty}
                  onChange={(e) =>
                    handleNumericChange("lostCamperPenalty", e.target.value)
                  }
                  className="w-full rounded-xl border border-[#E6E4DD] bg-white py-2 pl-7 pr-3 text-sm font-bold text-[#20223A] tabular-nums outline-none focus:border-[#4F46E5]"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/30 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                <Sparkles size={14} className="text-emerald-600" />
                Free Trial Jars
              </div>
              <p className="mt-0.5 text-[10px] text-slate-500">
                Complimentary jars for new signups
              </p>
              <div className="relative mt-2.5">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  value={rates.freeTrialJars}
                  onChange={(e) =>
                    handleNumericChange("freeTrialJars", e.target.value)
                  }
                  className="w-full rounded-xl border border-[#E6E4DD] bg-white px-3 py-2 text-sm font-bold text-[#20223A] tabular-nums outline-none focus:border-[#4F46E5]"
                />
              </div>
            </div>
          </div>

          {/* Deposit Requirement Toggle & Refund Note */}
          <div className="mt-4 space-y-3 rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#20223A] sm:text-sm">
                  Mandate Security Deposit on New Customer Signup
                </p>
                <p className="text-[11px] text-slate-500">
                  Prompt staff to collect jar security deposit when creating a new customer.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={rates.requireDepositOnSignup}
                onClick={() =>
                  setRates((prev) => ({
                    ...prev,
                    requireDepositOnSignup: !prev.requireDepositOnSignup,
                  }))
                }
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                  rates.requireDepositOnSignup ? "bg-[#25294D]" : "bg-slate-300"
                }`}
              >
                <span
                  className={`absolute top-0.5 size-5 rounded-full bg-white shadow-xs transition-all ${
                    rates.requireDepositOnSignup ? "left-[22px]" : "left-0.5"
                  }`}
                />
              </button>
            </div>

            <div className="border-t border-[#E6E4DD] pt-3">
              <label
                htmlFor="depositRefundPolicy"
                className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[#20223A]"
              >
                <FileCheck2 size={13} className="text-indigo-600" />{amritStaticT("Deposit Refund Policy Note (Shown on Receipts)")}</label>
              <input
                id="depositRefundPolicy"
                type="text"
                maxLength={200}
                value={rates.depositRefundPolicy}
                onChange={(e) =>
                  setRates((prev) => ({
                    ...prev,
                    depositRefundPolicy: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#E6E4DD] bg-white px-3.5 py-2 text-xs font-medium text-[#20223A] outline-none focus:border-[#4F46E5]"
              />
            </div>
          </div>
        </div>

        {/* Interactive New Customer Deposit Estimator */}
        <div className="mt-6 rounded-2xl border border-dashed border-[#DCD9D0] bg-[#FAF9F5] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <Calculator size={13} className="text-indigo-600" />
              New Customer Deposit Simulator
            </p>
            <span className="rounded-lg bg-[#25294D] px-3 py-1 text-xs font-extrabold text-white tabular-nums">
              Total Security Deposit: {currency(simulatedTotal)}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[
              { key: "capsule", label: "Capsule Jars" },
              { key: "thermal", label: "Thermal Jars" },
              { key: "dispenser", label: "Dispensers" },
            ].map((field) => (
              <div
                key={field.key}
                className="rounded-xl border border-[#ECEAE2] bg-white p-2.5"
              >
                <p className="text-[10px] font-semibold text-slate-500">
                  {field.label}
                </p>
                <div className="mt-1.5 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSimQty((q) => ({
                        ...q,
                        [field.key]: Math.max(0, q[field.key] - 1),
                      }))
                    }
                    className="flex size-6 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-[#20223A]"
                  >
                    −
                  </button>
                  <span className="w-5 text-xs font-extrabold text-[#20223A] tabular-nums">
                    {simQty[field.key]}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSimQty((q) => ({
                        ...q,
                        [field.key]: q[field.key] + 1,
                      }))
                    }
                    className="flex size-6 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-700"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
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
            {saving ? amritStaticT("Saving...") : amritStaticT("Save Deposit Defaults")}
          </button>
        </div>
      </section>
    </form>
  );
}
