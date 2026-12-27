import { useLanguage as useAmritStaticLanguage } from "../../../../../i18n/LanguageProvider";
import { memo, useEffect, useId, useState } from "react";
import {
  AlertTriangle,
  Ban,
  Info,
  Save,
  ShieldCheck,
  IndianRupee,
  CheckCircle2,
  LoaderCircle,
  Sparkles,
} from "lucide-react";

const DEFAULT_SETTINGS = {
  warningEnabled: false,
  deliveryBlocked: false,
  dueLimit: "",
  warningMessage: "",
  blockReason: "",
};

const inputClass =
  "h-11 w-full min-w-0 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 text-xs sm:text-sm font-bold text-[#20223A] outline-none transition-all duration-200 placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60";

function ToggleRow({
  title,
  description,
  checked,
  onChange,
  disabled,
  icon: Icon,
  variant = "amber",
}) {
  const palette =
    variant === "rose"
      ? {
          icon: checked
            ? "bg-rose-600 text-white shadow-2xs"
            : "bg-[#FAF9F5] text-slate-500 ring-1 ring-[#ECEAE2]",
          track: checked ? "bg-rose-600" : "bg-slate-300",
          ring: "focus:ring-rose-500/20",
        }
      : {
          icon: checked
            ? "bg-amber-600 text-white shadow-2xs"
            : "bg-[#FAF9F5] text-slate-500 ring-1 ring-[#ECEAE2]",
          track: checked ? "bg-amber-600" : "bg-slate-300",
          ring: "focus:ring-amber-500/20",
        };

  return (
    <div className="flex items-center justify-between gap-3 py-3.5 sm:py-4">
      <div className="flex min-w-0 items-start gap-3">
        <div
          className={`flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-xl transition-colors ${palette.icon}`}
        >
          <Icon size={18} aria-hidden="true" />
        </div>

        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-extrabold text-[#20223A]">
            {title}
          </p>
          <p className="mt-0.5 text-[11px] leading-4 text-slate-500 sm:text-xs">
            {description}
          </p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors focus:outline-none focus:ring-4 ${palette.ring} ${palette.track} disabled:cursor-not-allowed disabled:opacity-50`}
      >
        <span
          className={`absolute top-1 size-4 rounded-full bg-white shadow-xs transition-all ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}

function CustomerRestrictionsSection({
  customer,
  isArchived = false,
  settings,
  onSave,
  saving = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const idPrefix = useId();

  const [form, setForm] = useState(DEFAULT_SETTINGS);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const settingsKey = JSON.stringify(settings ?? {});

  useEffect(() => {
    let source = {};

    try {
      source = JSON.parse(settingsKey) || {};
    } catch {
      source = {};
    }

    setForm({
      ...DEFAULT_SETTINGS,
      ...source,
      warningEnabled: Boolean(source.warningEnabled),
      deliveryBlocked: Boolean(source.deliveryBlocked),
      dueLimit:
        source.dueLimit === null || source.dueLimit === undefined
          ? ""
          : String(source.dueLimit),
      warningMessage: String(source.warningMessage ?? ""),
      blockReason: String(source.blockReason ?? ""),
    });

    setError("");
    setSuccess("");
  }, [customer?.id, settingsKey]);

  const fieldDisabled = isArchived || saving;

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

    const dueLimit = String(form.dueLimit ?? "").trim();

    if (
      dueLimit !== "" &&
      (!Number.isFinite(Number(dueLimit)) || Number(dueLimit) < 0)
    ) {
      setError("Please enter a valid non-negative due limit.");
      return;
    }

    if (form.warningEnabled && !form.warningMessage.trim()) {
      setError("Please enter a warning message.");
      return;
    }

    if (form.deliveryBlocked && !form.blockReason.trim()) {
      setError("Please enter a reason for blocking delivery.");
      return;
    }

    if (typeof onSave !== "function") {
      setError("Restriction settings are not connected to the database yet.");
      return;
    }

    try {
      await onSave({
        customerId: customer.id,
        ...form,
        dueLimit: dueLimit === "" ? null : Number(dueLimit),
      });

      setSuccess("Customer restrictions saved successfully.");
    } catch (err) {
      setError(err?.message || "Unable to save customer restrictions.");
    }
  }

  const standingLabel = form.deliveryBlocked
    ? "Delivery Blocked"
    : form.warningEnabled
      ? "Warning Active"
      : "Good Standing";

  const dueLimitDisplay =
    String(form.dueLimit ?? "").trim() !== "" &&
    Number.isFinite(Number(form.dueLimit))
      ? `₹${Number(form.dueLimit).toLocaleString("en-IN")}`
      : "No Limit";

  return (
    <section
      aria-labelledby={`${idPrefix}-title`}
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
                Account Controls
              </span>

              {isArchived && (
                <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-200 ring-1 ring-amber-400/30">{amritStaticT("Archived")}</span>
              )}
            </div>

            <h2
              id={`${idPrefix}-title`}
              className="mt-1.5 text-base sm:text-xl font-extrabold tracking-tight text-white"
            >{amritStaticT("Customer Warn / Block")}</h2>

            <p className="mt-0.5 text-[11px] sm:text-xs text-slate-300">
              Configure overdue payment alerts, credit thresholds & delivery blocks.
            </p>
          </div>

          <div className="flex size-10 sm:size-11 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-indigo-200">
            <ShieldCheck size={20} aria-hidden="true" />
          </div>
        </div>

        {/* Live Account Standing Strip */}
        <div className="relative mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-black/20 p-2.5 sm:p-3">
          <div className="min-w-0 px-1">
            <p className="truncate text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Account Status
            </p>
            <p
              className={`mt-0.5 truncate text-xs sm:text-sm font-extrabold ${
                form.deliveryBlocked
                  ? "text-rose-300"
                  : form.warningEnabled
                    ? "text-amber-300"
                    : "text-emerald-300"
              }`}
            >
              {standingLabel}
            </p>
          </div>

          <div className="min-w-0 border-l border-white/10 px-2.5">
            <p className="truncate text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Warning Threshold
            </p>
            <p className="mt-0.5 truncate text-xs sm:text-sm font-extrabold text-indigo-200 tabular-nums">
              {dueLimitDisplay}
            </p>
          </div>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-5">
        {/* 01 · PAYMENT WARNING */}
        <section
          className={`rounded-[20px] sm:rounded-[24px] border px-4 shadow-[0_8px_28px_rgba(32,34,58,0.04)] transition-colors sm:px-5 ${
            form.warningEnabled
              ? "border-amber-300 bg-gradient-to-b from-amber-50/40 to-white"
              : "border-[#E6E4DD] bg-white"
          }`}
        >
          <div className="flex items-center gap-2 border-b border-[#F1EFEA] py-3">
            <AlertTriangle
              size={16}
              className="text-amber-600"
              aria-hidden="true"
            />
            <h3 className="text-xs sm:text-sm font-extrabold text-[#20223A]">{amritStaticT("01. Payment Warning")}</h3>
          </div>

          <ToggleRow
            variant="amber"
            icon={AlertTriangle}
            title="Enable Customer Warning"
            description="Display a warning banner when pending dues reach the configured threshold."
            checked={form.warningEnabled}
            onChange={(value) => updateField("warningEnabled", value)}
            disabled={fieldDisabled}
          />

          {form.warningEnabled && (
            <div className="border-t border-amber-200/60 py-4">
              <label
                htmlFor={`${idPrefix}-warning-message`}
                className="mb-1.5 block text-[11px] sm:text-xs font-bold text-[#20223A]"
              >{amritStaticT("Warning Message")}<span className="ml-1 text-rose-500">*</span>
              </label>

              <textarea
                id={`${idPrefix}-warning-message`}
                value={form.warningMessage}
                onChange={(event) =>
                  updateField("warningMessage", event.target.value)
                }
                placeholder="Example: Please clear your pending payment before next delivery."
                rows={3}
                maxLength={500}
                className="w-full resize-y rounded-xl border border-[#E6E4DD] bg-white px-3.5 py-2.5 text-xs sm:text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 disabled:opacity-60"
                disabled={fieldDisabled}
                required
              />

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                {!fieldDisabled && (
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "Please clear your pending payment.",
                      "Due limit reached — kindly settle balance.",
                    ].map((tpl) => (
                      <button
                        key={tpl}
                        type="button"
                        onClick={() => updateField("warningMessage", tpl)}
                        className="rounded-lg border border-amber-200/80 bg-amber-50/70 px-2 py-0.5 text-[10px] font-bold text-amber-900 transition hover:bg-amber-100"
                      >
                        + {tpl}
                      </button>
                    ))}
                  </div>
                )}

                <p className="ml-auto text-[11px] font-medium text-slate-400 tabular-nums">
                  {form.warningMessage.length}/500
                </p>
              </div>
            </div>
          )}
        </section>

        {/* 02 · OUTSTANDING DUE LIMIT */}
        <section className="rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-5">
          <div className="flex items-start gap-3 border-b border-[#F1EFEA] pb-3">
            <div className="flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
              <IndianRupee size={18} aria-hidden="true" />
            </div>

            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-extrabold text-[#20223A]">{amritStaticT("02. Outstanding Due Limit")}</h3>
              <p className="mt-0.5 text-[11px] leading-4 text-slate-500">
                Set the unpaid balance threshold that triggers a customer warning.
              </p>
            </div>
          </div>

          <label className="mt-3.5 block">
            <span className="mb-1.5 block text-[11px] sm:text-xs font-bold text-[#20223A]">
              Due Limit (₹)
            </span>

            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={form.dueLimit}
              onChange={(event) => updateField("dueLimit", event.target.value)}
              placeholder={amritStaticT("Leave blank for no limit")}
              className={`${inputClass} tabular-nums`}
              disabled={fieldDisabled}
            />
          </label>

          {!fieldDisabled && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {[500, 1000, 2500, 5000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateField("dueLimit", String(preset))}
                  className="rounded-lg border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-1 text-[10px] sm:text-[11px] font-bold text-slate-600 tabular-nums transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 active:scale-95"
                >
                  ₹{preset.toLocaleString("en-IN")}
                </button>
              ))}
              {String(form.dueLimit ?? "").trim() !== "" && (
                <button
                  type="button"
                  onClick={() => updateField("dueLimit", "")}
                  className="rounded-lg px-2 py-1 text-[10px] sm:text-[11px] font-bold text-rose-600 hover:bg-rose-50"
                >{amritStaticT("Clear Limit")}</button>
              )}
            </div>
          )}
        </section>

        {/* 03 · DELIVERY RESTRICTION */}
        <section
          className={`rounded-[20px] sm:rounded-[24px] border px-4 shadow-[0_8px_28px_rgba(32,34,58,0.04)] transition-colors sm:px-5 ${
            form.deliveryBlocked
              ? "border-rose-300 bg-gradient-to-b from-rose-50/40 to-white"
              : "border-[#E6E4DD] bg-white"
          }`}
        >
          <div className="flex items-center gap-2 border-b border-[#F1EFEA] py-3">
            <Ban size={16} className="text-rose-600" aria-hidden="true" />
            <h3 className="text-xs sm:text-sm font-extrabold text-[#20223A]">{amritStaticT("03. Delivery Restriction")}</h3>
          </div>

          <ToggleRow
            variant="rose"
            icon={Ban}
            title="Block Customer Delivery"
            description="Prevent new deliveries from being scheduled or dispatched to this customer."
            checked={form.deliveryBlocked}
            onChange={(value) => updateField("deliveryBlocked", value)}
            disabled={fieldDisabled}
          />

          {form.deliveryBlocked && (
            <div className="border-t border-rose-200/60 py-4">
              <label
                htmlFor={`${idPrefix}-block-reason`}
                className="mb-1.5 block text-[11px] sm:text-xs font-bold text-[#20223A]"
              >{amritStaticT("Block Reason")}<span className="ml-1 text-rose-500">*</span>
              </label>

              <textarea
                id={`${idPrefix}-block-reason`}
                value={form.blockReason}
                onChange={(event) =>
                  updateField("blockReason", event.target.value)
                }
                placeholder="Enter reason for blocking delivery..."
                rows={3}
                maxLength={500}
                className="w-full resize-y rounded-xl border border-[#E6E4DD] bg-white px-3.5 py-2.5 text-xs sm:text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 disabled:opacity-60"
                disabled={fieldDisabled}
                required
              />

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                {!fieldDisabled && (
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "Overdue balance unpaid",
                      "Unreturned empty jars",
                      "Customer requested pause",
                    ].map((reason) => (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => updateField("blockReason", reason)}
                        className="rounded-lg border border-rose-200/80 bg-rose-50/70 px-2 py-0.5 text-[10px] font-bold text-rose-800 transition hover:bg-rose-100"
                      >
                        + {reason}
                      </button>
                    ))}
                  </div>
                )}

                <p className="ml-auto text-[11px] font-medium text-slate-400 tabular-nums">
                  {form.blockReason.length}/500
                </p>
              </div>
            </div>
          )}
        </section>

        {/* ERROR */}
        {error && (
          <div
            role="alert"
            aria-live="assertive"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/90 p-3.5 text-xs sm:text-sm font-medium text-rose-900"
          >
            <AlertTriangle
              size={18}
              className="mt-0.5 shrink-0 text-rose-600"
              aria-hidden="true"
            />
            <p className="leading-5">{error}</p>
          </div>
        )}

        {/* SUCCESS */}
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
            <p className="leading-5">{success}</p>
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
                  <span>{amritStaticT("Save Restrictions")}</span>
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
            Warning and delivery block flags control operational alerts only. They do not alter the customer's opening balance, security deposit, or ledger entries.
          </p>
        </div>
      </div>

      {/* ARCHIVED NOTICE */}
      {isArchived && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/90 p-3 text-xs leading-5 text-amber-900">
          <ShieldCheck
            size={17}
            className="mt-0.5 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <span>
            This customer is archived. Restriction settings cannot be edited.
          </span>
        </div>
      )}
    </section>
  );
}

export default memo(CustomerRestrictionsSection);
