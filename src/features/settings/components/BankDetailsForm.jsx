import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useState } from "react";
import {
  Landmark,
  Save,
  Eye,
  EyeOff,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Copy,
  Check,
  FileText,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";

const INITIAL_FORM = {
  accountHolder: "",
  bankName: "",
  accountNumber: "",
  confirmAccountNumber: "",
  ifsc: "",
  branch: "",
  accountType: "Current",
};

const INPUT_CLASS =
  "w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 py-3 text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-indigo-500/10";

function FormField({ label, required = false, badge = null, children }) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="block text-xs font-bold text-[#20223A] sm:text-sm">
          {label}
          {required && <span className="ml-1 text-rose-500">*</span>}
        </span>
        {badge}
      </div>
      {children}
    </label>
  );
}

function maskAccountNumber(num) {
  const clean = String(num || "").trim();
  if (!clean) return "•••• •••• ••••";
  if (clean.length <= 4) return clean;
  return `${"•".repeat(Math.max(4, clean.length - 4))} ${clean.slice(-4)}`;
}

export default function BankDetailsForm() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [form, setForm] = useState(INITIAL_FORM);
  const [businessId, setBusinessId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showAccountNumber, setShowAccountNumber] = useState(false);
  const [showConfirmNumber, setShowConfirmNumber] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");

  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({
    type: "",
    message: "",
  });

  // Load existing bank details
  useEffect(() => {
    let cancelled = false;

    async function loadBankDetails() {
      setLoading(true);

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) {
          throw new Error("Please sign in to continue.");
        }

        const { data: business, error: businessError } = await supabase
          .from("businesses")
          .select("id")
          .eq("owner_id", user.id)
          .maybeSingle();

        if (businessError) throw businessError;

        if (!business) {
          if (!cancelled) {
            setBusinessId(null);
            setStatus({
              type: "info",
              message:
                "Create your Agency Profile first. Bank details need a business record.",
            });
          }
          return;
        }

        const { data: settings, error: settingsError } = await supabase
          .from("business_invoice_settings")
          .select(
            "id, bank_account_name, bank_name, bank_account_number, bank_ifsc"
          )
          .eq("business_id", business.id)
          .maybeSingle();

        if (settingsError) throw settingsError;
        if (cancelled) return;

        setBusinessId(business.id);

        setForm({
          ...INITIAL_FORM,
          accountHolder: settings?.bank_account_name ?? "",
          bankName: settings?.bank_name ?? "",
          accountNumber: settings?.bank_account_number ?? "",
          confirmAccountNumber: settings?.bank_account_number ?? "",
          ifsc: settings?.bank_ifsc ?? "",
        });
      } catch (error) {
        if (!cancelled) {
          setStatus({
            type: "error",
            message: error.message || "Unable to load bank details.",
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadBankDetails();

    return () => {
      cancelled = true;
    };
  }, []);

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setErrors((current) => ({
      ...current,
      [field]: "",
    }));

    setStatus({
      type: "",
      message: "",
    });
  }

  async function handleCopyText(key, text) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(""), 2000);
    } catch (err) {
      console.error("Copy failed:", err);
    }
  }

  function validate() {
    const nextErrors = {};

    if (!form.accountHolder.trim()) {
      nextErrors.accountHolder = "Account holder name is required.";
    }

    if (!form.bankName.trim()) {
      nextErrors.bankName = "Bank name is required.";
    }

    const accountNumber = form.accountNumber.trim();
    const confirmation = form.confirmAccountNumber.trim();

    if (!/^[0-9]{6,30}$/.test(accountNumber)) {
      nextErrors.accountNumber =
        "Enter an account number containing 6–30 digits.";
    }

    if (accountNumber !== confirmation) {
      nextErrors.confirmAccountNumber = "Account numbers do not match.";
    }

    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/i.test(form.ifsc.trim())) {
      nextErrors.ifsc = "Enter a valid 11-character IFSC code.";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  }

  async function handleSave(event) {
    event.preventDefault();

    if (!validate()) {
      setStatus({
        type: "error",
        message: "Please correct the highlighted fields.",
      });
      return;
    }

    setSaving(true);
    setStatus({
      type: "",
      message: "",
    });

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        throw new Error("Your session has expired. Sign in again.");
      }

      const { data: business, error: businessError } = await supabase
        .from("businesses")
        .select("id")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (businessError) throw businessError;

      if (!business) {
        throw new Error("Please create your Agency Profile first.");
      }

      const currentBusinessId = business.id;

      const payload = {
        business_id: currentBusinessId,
        bank_account_name: form.accountHolder.trim(),
        bank_name: form.bankName.trim(),
        bank_account_number: form.accountNumber.trim(),
        bank_ifsc: form.ifsc.trim().toUpperCase(),
      };

      const { data: existing, error: readError } = await supabase
        .from("business_invoice_settings")
        .select("id")
        .eq("business_id", currentBusinessId)
        .maybeSingle();

      if (readError) throw readError;

      if (existing) {
        const { error } = await supabase
          .from("business_invoice_settings")
          .update({
            bank_account_name: payload.bank_account_name,
            bank_name: payload.bank_name,
            bank_account_number: payload.bank_account_number,
            bank_ifsc: payload.bank_ifsc,
          })
          .eq("business_id", currentBusinessId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("business_invoice_settings")
          .insert({
            ...payload,
            capsule_jar_charge: 200,
            thermal_jar_charge: 600,
            dispenser_jar_charge: 150,
          });

        if (error) throw error;
      }

      setBusinessId(currentBusinessId);

      setForm((current) => ({
        ...current,
        ifsc: current.ifsc.trim().toUpperCase(),
      }));

      setStatus({
        type: "success",
        message: "Bank details saved successfully.",
      });
    } catch (error) {
      setStatus({
        type: "error",
        message: error.message || "Unable to save bank details.",
      });
    } finally {
      setSaving(false);
    }
  }

  const numbersMatch =
    form.accountNumber.trim().length >= 6 &&
    form.accountNumber.trim() === form.confirmAccountNumber.trim();

  const hasAnyBankDetails =
    form.accountHolder.trim() ||
    form.bankName.trim() ||
    form.accountNumber.trim() ||
    form.ifsc.trim();

  const formattedShareDetails = [
    form.accountHolder && `Account Name: ${form.accountHolder.trim()}`,
    form.bankName && `Bank: ${form.bankName.trim()}`,
    form.accountNumber && `A/C No: ${form.accountNumber.trim()}`,
    form.ifsc && `IFSC: ${form.ifsc.trim().toUpperCase()}`,
  ]
    .filter(Boolean)
    .join("\n");

  if (loading) {
    return (
      <section className="flex min-h-64 items-center justify-center rounded-[22px] border border-[#E6E4DD] bg-white p-8">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
          <LoaderCircle size={20} className="animate-spin text-[#4F46E5]" />{amritStaticT("Loading bank details...")}</div>
      </section>
    );
  }

  return (
    <form onSubmit={handleSave}>
      <section className="rounded-[22px] border border-[#E6E4DD] bg-white p-4 shadow-[0_6px_24px_rgba(32,34,58,0.04)] sm:p-6">
        {/* Heading */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F1EFEA] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
              <Landmark size={21} />
            </div>

            <div>
              <h2 className="text-base font-bold tracking-tight text-[#20223A] sm:text-lg">{amritStaticT("Bank Details")}</h2>

              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                Manage the bank information displayed on customer invoices.
              </p>
            </div>
          </div>

          {hasAnyBankDetails && (
            <button
              type="button"
              onClick={() => handleCopyText("all", formattedShareDetails)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 py-2 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
            >
              {copiedKey === "all" ? (
                <>
                  <Check size={14} className="text-emerald-600" />{amritStaticT("Details Copied")}</>
              ) : (
                <>
                  <Copy size={14} />{amritStaticT("Copy Bank Details")}</>
              )}
            </button>
          )}
        </div>

        {/* Security Notice */}
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-indigo-200/70 bg-indigo-50/50 p-3.5">
          <ShieldCheck
            size={19}
            className="mt-0.5 shrink-0 text-indigo-700"
          />

          <div>
            <p className="text-xs font-bold text-[#20223A] sm:text-sm">
              Business payment information
            </p>

            <p className="mt-0.5 text-[11px] leading-5 text-slate-600 sm:text-xs">
              Verify your account number and IFSC carefully before saving. These
              details appear on generated invoices for NEFT/IMPS transfers.
            </p>
          </div>
        </div>

        {/* Bank Fields */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
          {/* Account Holder */}
          <FormField label={amritStaticT("Account holder name")} required>
            <input
              value={form.accountHolder}
              onChange={(event) =>
                updateField("accountHolder", event.target.value)
              }
              placeholder={amritStaticT("Name registered with the bank")}
              className={INPUT_CLASS}
              autoComplete="off"
            />

            {errors.accountHolder && (
              <p className="text-xs font-medium text-rose-600">
                {errors.accountHolder}
              </p>
            )}
          </FormField>

          {/* Bank Name */}
          <FormField label={amritStaticT("Bank name")} required>
            <input
              value={form.bankName}
              onChange={(event) => updateField("bankName", event.target.value)}
              placeholder={amritStaticT("e.g. State Bank of India, HDFC Bank")}
              className={INPUT_CLASS}
              autoComplete="off"
            />

            {errors.bankName && (
              <p className="text-xs font-medium text-rose-600">
                {errors.bankName}
              </p>
            )}
          </FormField>

          {/* Account Number */}
          <FormField
            label={amritStaticT("Account number")}
            required
            badge={
              form.accountNumber && (
                <button
                  type="button"
                  onClick={() => handleCopyText("acc", form.accountNumber)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline"
                >
                  {copiedKey === "acc" ? (
                    <>
                      <Check size={12} />{" " + amritStaticT("Copied")}</>
                  ) : (
                    <>
                      <Copy size={12} />{" " + amritStaticT("Copy")}</>
                  )}
                </button>
              )
            }
          >
            <div className="relative">
              <input
                type={showAccountNumber ? "text" : "password"}
                inputMode="numeric"
                value={form.accountNumber}
                onChange={(event) =>
                  updateField(
                    "accountNumber",
                    event.target.value.replace(/\D/g, "")
                  )
                }
                placeholder={amritStaticT("Enter 6–30 digit account number")}
                className={`${INPUT_CLASS} pr-12 font-mono`}
                autoComplete="off"
              />

              <button
                type="button"
                onClick={() => setShowAccountNumber((value) => !value)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-[#20223A]"
                aria-label={
                  showAccountNumber
                    ? amritStaticT("Hide account number")
                    : amritStaticT("Show account number")
                }
              >
                {showAccountNumber ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>

            {errors.accountNumber && (
              <p className="text-xs font-medium text-rose-600">
                {errors.accountNumber}
              </p>
            )}
          </FormField>

          {/* Confirm Account Number */}
          <FormField
            label={amritStaticT("Confirm account number")}
            required
            badge={
              numbersMatch && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                  <CheckCircle2 size={12} /> Matched
                </span>
              )
            }
          >
            <div className="relative">
              <input
                type={showConfirmNumber ? "text" : "password"}
                inputMode="numeric"
                value={form.confirmAccountNumber}
                onChange={(event) =>
                  updateField(
                    "confirmAccountNumber",
                    event.target.value.replace(/\D/g, "")
                  )
                }
                placeholder={amritStaticT("Re-enter account number")}
                className={`${INPUT_CLASS} pr-12 font-mono`}
                autoComplete="off"
              />

              <button
                type="button"
                onClick={() => setShowConfirmNumber((value) => !value)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-[#20223A]"
                aria-label={
                  showConfirmNumber
                    ? amritStaticT("Hide confirmation")
                    : amritStaticT("Show confirmation")
                }
              >
                {showConfirmNumber ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>

            {errors.confirmAccountNumber && (
              <p className="text-xs font-medium text-rose-600">
                {errors.confirmAccountNumber}
              </p>
            )}
          </FormField>

          {/* IFSC */}
          <FormField
            label={amritStaticT("IFSC code")}
            required
            badge={
              form.ifsc && (
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText("ifsc", form.ifsc.trim().toUpperCase())
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline"
                >
                  {copiedKey === "ifsc" ? (
                    <>
                      <Check size={12} />{" " + amritStaticT("Copied")}</>
                  ) : (
                    <>
                      <Copy size={12} />{" " + amritStaticT("Copy")}</>
                  )}
                </button>
              )
            }
          >
            <input
              value={form.ifsc}
              onChange={(event) =>
                updateField("ifsc", event.target.value.toUpperCase())
              }
              placeholder="e.g. SBIN0001234"
              maxLength={11}
              className={`${INPUT_CLASS} font-mono uppercase tracking-wider`}
              autoComplete="off"
            />

            {errors.ifsc && (
              <p className="text-xs font-medium text-rose-600">{errors.ifsc}</p>
            )}
          </FormField>
        </div>

        {/* Live Invoice Bank Card Preview */}
        {hasAnyBankDetails && (
          <div className="mt-6 rounded-2xl border border-dashed border-[#DCD9D0] bg-[#FAF9F5] p-3.5">
            <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <FileText size={12} className="text-indigo-600" />
              Invoice Bank Block Preview
            </p>
            <div className="rounded-xl border border-[#ECEAE2] bg-white p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <span className="font-bold text-[#20223A]">
                  {form.bankName || "Bank Name"}
                </span>
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-800">
                  {form.ifsc || "IFSC0000000"}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                <div>
                  <span className="text-[10px] text-slate-400">A/C Holder: </span>
                  <span className="font-semibold text-slate-700">
                    {form.accountHolder || "—"}
                  </span>
                </div>
                <div className="sm:text-right">
                  <span className="text-[10px] text-slate-400">A/C No: </span>
                  <span className="font-mono font-bold text-[#20223A]">
                    {showAccountNumber
                      ? form.accountNumber || "—"
                      : maskAccountNumber(form.accountNumber)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Status */}
        {status.message && (
          <div
            role="status"
            className={`mt-5 flex items-start gap-2.5 rounded-xl border p-3.5 text-xs font-medium ${
              status.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : status.type === "error"
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-indigo-200 bg-indigo-50 text-indigo-800"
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
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25294D] px-6 py-3 text-xs font-bold text-white shadow-[0_8px_18px_rgba(37,41,77,0.2)] transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {saving ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}

            {saving ? amritStaticT("Saving...") : amritStaticT("Save Bank Details")}
          </button>
        </div>
      </section>
    </form>
  );
}
