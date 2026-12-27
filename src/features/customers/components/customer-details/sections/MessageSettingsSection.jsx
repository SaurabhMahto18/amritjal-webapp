import { useLanguage as useAmritStaticLanguage } from "../../../../../i18n/LanguageProvider";
import { memo, useEffect, useState } from "react";
import {
  Bell,
  Info,
  MessageCircle,
  MessageSquare,
  Phone,
  ReceiptText,
  Save,
  Truck,
  Wallet,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  ShieldCheck,
  Send,
  Sparkles,
  Copy,
} from "lucide-react";

const DEFAULT_SETTINGS = {
  mobile: "",
  smsEnabled: true,
  whatsappEnabled: true,
  deliveryNotification: true,
  paymentReminder: true,
  invoiceNotification: true,
  promotionalMessages: false,
};

function ChannelCard({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
  disabled,
  variant = "indigo",
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const active = checked;

  const palette =
    variant === "emerald"
      ? {
          card: active
            ? "border-emerald-500 bg-gradient-to-br from-emerald-50/90 to-white ring-2 ring-emerald-500/15 shadow-xs"
            : "border-[#E6E4DD] bg-[#FAF9F5] hover:border-emerald-200 hover:bg-white",
          icon: active
            ? "bg-emerald-600 text-white shadow-2xs"
            : "bg-white text-emerald-700 ring-1 ring-[#ECEAE2]",
          track: active ? "bg-emerald-600" : "bg-slate-300",
        }
      : {
          card: active
            ? "border-indigo-500 bg-gradient-to-br from-[#EEF0FF]/90 to-white ring-2 ring-indigo-500/15 shadow-xs"
            : "border-[#E6E4DD] bg-[#FAF9F5] hover:border-indigo-200 hover:bg-white",
          icon: active
            ? "bg-indigo-600 text-white shadow-2xs"
            : "bg-white text-indigo-700 ring-1 ring-[#ECEAE2]",
          track: active ? "bg-indigo-600" : "bg-slate-300",
        };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      aria-label={title}
      disabled={disabled}
      onClick={() => onChange(!active)}
      className={`group flex min-h-[104px] min-w-0 flex-col justify-between rounded-2xl border p-3.5 text-left transition-all duration-200 active:scale-[0.98] sm:p-4 disabled:cursor-not-allowed disabled:opacity-60 ${palette.card}`}
    >
      <div className="flex w-full items-start justify-between gap-2">
        <div
          className={`flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${palette.icon}`}
        >
          <Icon size={18} aria-hidden="true" />
        </div>

        <span
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ${palette.track}`}
        >
          <span
            className={`size-4 rounded-full bg-white shadow-xs transition-transform duration-200 ${
              active ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </span>
      </div>

      <div className="mt-3 min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="text-xs sm:text-sm font-extrabold text-[#20223A]">
            {title}
          </p>
          <span
            className={`rounded px-1.5 py-0.2 text-[9px] font-extrabold uppercase tracking-wider ${
              active
                ? "bg-white/80 text-[#20223A]"
                : "bg-slate-200/70 text-slate-500"
            }`}
          >
            {active ? "On" : amritStaticT("Off")}
          </span>
        </div>
        <p className="mt-0.5 text-[11px] leading-4 text-slate-500">
          {description}
        </p>
      </div>
    </button>
  );
}

function PreferenceCard({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
  disabled,
  promotional = false,
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={title}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`group flex w-full min-w-0 items-center gap-3 rounded-2xl border p-3 text-left transition-all duration-200 active:scale-[0.99] sm:p-3.5 disabled:cursor-not-allowed disabled:opacity-60 ${
        checked
          ? "border-indigo-200/90 bg-gradient-to-r from-[#EEF0FF]/70 via-white to-white shadow-2xs"
          : "border-[#ECEAE2] bg-[#FAF9F5] hover:border-slate-300 hover:bg-white"
      }`}
    >
      <div
        className={`flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
          checked
            ? "bg-indigo-600 text-white shadow-2xs"
            : "bg-white text-slate-500 ring-1 ring-[#ECEAE2]"
        }`}
      >
        <Icon size={17} aria-hidden="true" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="text-xs sm:text-sm font-extrabold text-[#20223A]">
            {title}
          </p>
          {promotional && (
            <span className="rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.2 text-[9px] font-extrabold uppercase tracking-wider text-amber-800">
              Consent
            </span>
          )}
        </div>
        <p className="mt-0.5 text-[11px] leading-4 text-slate-500">
          {description}
        </p>
      </div>

      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ${
          checked ? "bg-[#20223A]" : "bg-slate-300"
        }`}
      >
        <span
          className={`size-4 rounded-full bg-white shadow-xs transition-transform duration-200 ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </span>
    </button>
  );
}

function MessageSettingsSection({
  customer,
  isArchived = false,
  settings,
  onSave,
  saving = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [form, setForm] = useState(DEFAULT_SETTINGS);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    setForm({
      ...DEFAULT_SETTINGS,
      ...(settings || {}),
      mobile:
        settings?.mobile ??
        customer?.billingPhone ??
        customer?.phone ??
        "",
    });

    setError("");
    setSuccess("");
  }, [customer?.id, customer?.phone, customer?.billingPhone, settings]);

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");
    setSuccess("");
  }

  function setAllTransactional(enabled) {
    setForm((previous) => ({
      ...previous,
      deliveryNotification: enabled,
      paymentReminder: enabled,
      invoiceNotification: enabled,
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

    const mobile = String(form.mobile || "").replace(/\D/g, "");

    if (
      (form.smsEnabled || form.whatsappEnabled) &&
      !/^[6-9]\d{9}$/.test(mobile)
    ) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (typeof onSave !== "function") {
      setError("Message preferences are not connected to the database yet.");
      return;
    }

    try {
      await onSave({
        customerId: customer.id,
        ...form,
        mobile,
      });

      setSuccess("Message settings saved successfully.");
    } catch (err) {
      setError(err?.message || "Unable to save message settings.");
    }
  }

  const activeChannels = [form.smsEnabled, form.whatsappEnabled].filter(
    Boolean
  ).length;

  const activePreferences = [
    form.deliveryNotification,
    form.paymentReminder,
    form.invoiceNotification,
    form.promotionalMessages,
  ].filter(Boolean).length;

  const cleanPrimaryPhone = String(customer?.phone || "")
    .replace(/\D/g, "")
    .slice(-10);
  const cleanBillingPhone = String(customer?.billingPhone || "")
    .replace(/\D/g, "")
    .slice(-10);

  return (
    <section
      aria-labelledby="message-settings-title"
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
                Messaging & Alerts
              </span>

              {isArchived && (
                <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-200 ring-1 ring-amber-400/30">{amritStaticT("Archived")}</span>
              )}
            </div>

            <h2
              id="message-settings-title"
              className="mt-1.5 text-base sm:text-xl font-extrabold tracking-tight text-white"
            >{amritStaticT("Communication Settings")}</h2>
            <p className="mt-0.5 text-[11px] sm:text-xs text-slate-300">
              Control delivery updates, payment reminders & channel routing.
            </p>
          </div>

          <div className="flex size-10 sm:size-11 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-indigo-200">
            <Bell size={20} aria-hidden="true" />
          </div>
        </div>

        {/* Live Status Strip */}
        <div className="relative mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-black/20 p-2.5 sm:p-3">
          <div className="min-w-0 px-1">
            <p className="truncate text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Channels
            </p>
            <p className="mt-0.5 text-sm sm:text-base font-extrabold text-white tabular-nums">
              {activeChannels}{" "}
              <span className="text-[11px] font-medium text-slate-400">
                / 2 active
              </span>
            </p>
          </div>

          <div className="min-w-0 border-x border-white/10 px-2">
            <p className="truncate text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Alert Types
            </p>
            <p className="mt-0.5 text-sm sm:text-base font-extrabold text-indigo-200 tabular-nums">
              {activePreferences}{" "}
              <span className="text-[11px] font-medium text-slate-400">
                / 4 on
              </span>
            </p>
          </div>

          <div className="min-w-0 px-1">
            <p className="truncate text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Status")}</p>
            <p
              className={`mt-0.5 truncate text-xs sm:text-sm font-extrabold ${
                activeChannels > 0 ? "text-emerald-300" : "text-amber-300"
              }`}
            >
              {activeChannels > 0 ? "Connected" : "Muted"}
            </p>
          </div>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-5">
        {/* 01 · NOTIFICATION NUMBER */}
        <section className="rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] pb-2.5">
            <div className="flex items-center gap-2">
              <Phone
                size={16}
                className="text-indigo-600"
                aria-hidden="true"
              />
              <h3 className="text-xs sm:text-sm font-extrabold text-[#20223A]">{amritStaticT("01. Notification Mobile Number")}</h3>
            </div>

            {/* Quick Number Sync Chips */}
            {!isArchived && (cleanPrimaryPhone || cleanBillingPhone) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {cleanPrimaryPhone && form.mobile !== cleanPrimaryPhone && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => updateField("mobile", cleanPrimaryPhone)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#ECEAE2] bg-[#FAF9F5] px-2 py-1 text-[10px] font-bold text-indigo-700 transition hover:border-indigo-200 hover:bg-indigo-50"
                  >
                    <Copy size={10} aria-hidden="true" />
                    <span>Use Primary</span>
                  </button>
                )}

                {cleanBillingPhone &&
                  cleanBillingPhone !== cleanPrimaryPhone &&
                  form.mobile !== cleanBillingPhone && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => updateField("mobile", cleanBillingPhone)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#ECEAE2] bg-[#FAF9F5] px-2 py-1 text-[10px] font-bold text-indigo-700 transition hover:border-indigo-200 hover:bg-indigo-50"
                    >
                      <Copy size={10} aria-hidden="true" />
                      <span>Use Billing</span>
                    </button>
                  )}
              </div>
            )}
          </div>

          <label htmlFor="notification-mobile" className="sr-only">{amritStaticT("Notification Mobile Number")}</label>

          <div className="flex min-w-0 items-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] transition-all focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-500/10">
            <span className="flex h-11 shrink-0 items-center gap-1.5 border-r border-[#E6E4DD] px-3 text-xs sm:text-sm font-extrabold text-[#20223A]">
              <Phone
                size={14}
                className="text-indigo-600"
                aria-hidden="true"
              />
              <span>+91</span>
            </span>

            <input
              id="notification-mobile"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              maxLength={10}
              value={form.mobile}
              onChange={(event) =>
                updateField(
                  "mobile",
                  event.target.value.replace(/\D/g, "").slice(0, 10)
                )
              }
              placeholder={amritStaticT("10-digit mobile number")}
              className="h-11 min-w-0 flex-1 bg-transparent px-3 text-xs sm:text-sm font-bold text-[#20223A] tabular-nums outline-none placeholder:font-normal placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isArchived || saving}
            />
          </div>

          <p className="mt-1.5 text-[11px] text-slate-500">
            Alerts and automated receipts will be delivered to this number.
          </p>
        </section>

        {/* 02 · COMMUNICATION CHANNELS */}
        <section className="rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-5">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] pb-2.5">
            <div>
              <h3 className="text-xs sm:text-sm font-extrabold text-[#20223A]">{amritStaticT("02. Communication Channels")}</h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Choose preferred messaging channels for this customer.
              </p>
            </div>

            <span className="rounded-full border border-indigo-200/70 bg-indigo-50 px-2.5 py-0.5 text-[10px] sm:text-xs font-extrabold text-indigo-800">
              {activeChannels}/2 Active
            </span>
          </div>

          <fieldset
            disabled={isArchived || saving}
            className="grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-2 sm:gap-3"
          >
            <ChannelCard
              icon={MessageSquare}
              title="SMS Alerts"
              description="Direct carrier text notifications"
              checked={form.smsEnabled}
              onChange={(value) => updateField("smsEnabled", value)}
              disabled={isArchived || saving}
              variant="indigo"
            />

            <ChannelCard
              icon={MessageCircle}
              title="WhatsApp"
              description="Rich receipts & delivery alerts"
              checked={form.whatsappEnabled}
              onChange={(value) => updateField("whatsappEnabled", value)}
              disabled={isArchived || saving}
              variant="emerald"
            />
          </fieldset>
        </section>

        {/* 03 · NOTIFICATION PREFERENCES */}
        <section className="rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-5">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] pb-2.5">
            <div>
              <h3 className="text-xs sm:text-sm font-extrabold text-[#20223A]">{amritStaticT("03. Notification Preferences")}</h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Select which events trigger customer messages.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {!isArchived && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    setAllTransactional(
                      !(
                        form.deliveryNotification &&
                        form.paymentReminder &&
                        form.invoiceNotification
                      )
                    )
                  }
                  className="rounded-lg border border-[#E6E4DD] bg-[#FAF9F5] px-2.5 py-1 text-[10px] sm:text-[11px] font-bold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  {form.deliveryNotification &&
                  form.paymentReminder &&
                  form.invoiceNotification
                    ? amritStaticT("Mute Alerts")
                    : amritStaticT("Enable All Alerts")}
                </button>
              )}

              <span className="rounded-full border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-0.5 text-[10px] sm:text-xs font-bold text-slate-600">
                {activePreferences}/4 On
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <PreferenceCard
              icon={Truck}
              title="Delivery Updates"
              description="Notify after each delivery is recorded."
              checked={form.deliveryNotification}
              onChange={(value) =>
                updateField("deliveryNotification", value)
              }
              disabled={isArchived || saving}
            />

            <PreferenceCard
              icon={Wallet}
              title="Payment Reminders"
              description="Send reminders for pending dues."
              checked={form.paymentReminder}
              onChange={(value) => updateField("paymentReminder", value)}
              disabled={isArchived || saving}
            />

            <PreferenceCard
              icon={ReceiptText}
              title="Invoice Notifications"
              description="Notify when a new invoice is generated."
              checked={form.invoiceNotification}
              onChange={(value) =>
                updateField("invoiceNotification", value)
              }
              disabled={isArchived || saving}
            />

            <PreferenceCard
              icon={Send}
              title="Promotional Messages"
              description="Optional offers & service announcements."
              checked={form.promotionalMessages}
              onChange={(value) =>
                updateField("promotionalMessages", value)
              }
              disabled={isArchived || saving}
              promotional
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
                  <span>{amritStaticT("Save Message Settings")}</span>
                </>
              )}
            </button>
          </div>
        )}
      </form>

      {/* CONSENT & COMPLIANCE NOTE */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-100 bg-gradient-to-r from-[#EEF0FF]/70 to-white p-3.5 sm:p-4">
        <Info
          size={17}
          className="mt-0.5 shrink-0 text-indigo-700"
          aria-hidden="true"
        />

        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-extrabold text-[#20223A]">
            Communication & Customer Consent
          </p>
          <p className="mt-0.5 text-[11px] leading-5 text-slate-600 sm:text-xs">
            These preferences control automated SMS and WhatsApp notifications for this customer. Promotional messages should only be enabled when explicit customer consent has been obtained.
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
            This customer is archived. Communication settings cannot be edited.
          </span>
        </div>
      )}
    </section>
  );
}

export default memo(MessageSettingsSection);
