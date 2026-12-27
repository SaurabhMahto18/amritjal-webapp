import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Settings2,
  Building2,
  Receipt,
  CalendarClock,
  Bell,
  ShieldCheck,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Globe,
  Mail,
  Phone,
  Link2,
  IndianRupee,
  Clock3,
  Wrench,
  UserPlus,
  ChevronRight,
  Info,
  RotateCcw,
  Sparkles,
  FileText,
  Percent,
} from "lucide-react";

import {
  getPlatformConfiguration,
  savePlatformSetting,
} from "../services/adminConfigurationService";

const SECTIONS = [
  {
    id: "general",
    label: "General",
    shortLabel: "General",
    description: "Platform identity, brand & contact details",
    icon: Building2,
  },
  {
    id: "billing",
    label: "Billing & Tax",
    shortLabel: "Billing",
    description: "Currency, GST rate & invoice defaults",
    icon: Receipt,
  },
  {
    id: "subscriptions",
    label: "Subscriptions",
    shortLabel: "Plans & Trials",
    description: "Trial window, billing cycle & reminders",
    icon: CalendarClock,
  },
  {
    id: "notifications",
    label: "Notifications",
    shortLabel: "Alerts",
    description: "Platform event alert preferences",
    icon: Bell,
  },
  {
    id: "platform",
    label: "Platform Controls",
    shortLabel: "Controls",
    description: "Maintenance mode & business signups",
    icon: ShieldCheck,
  },
];

const DEFAULTS = {
  general: {
    platform_name: "Amrit Jal",
    support_email: "",
    support_phone: "",
    website_url: "",
    timezone: "Asia/Kolkata",
  },
  billing: {
    currency: "INR",
    currency_symbol: "₹",
    gst_enabled: false,
    gst_rate: 18,
    invoice_prefix: "AJ",
    invoice_footer: "Thank you for choosing Amrit Jal.",
  },
  subscriptions: {
    default_trial_days: 14,
    default_billing_cycle: "monthly",
    auto_renewal_enabled: false,
    expiry_reminder_days: [7, 3, 1],
  },
  notifications: {
    payment_notifications: true,
    renewal_notifications: true,
    expiry_notifications: true,
    support_notifications: true,
  },
  platform: {
    maintenance_mode: false,
    maintenance_message:
      "We are performing scheduled maintenance. Please try again later.",
    new_business_registration: true,
  },
};

// ======================================
// REUSABLE COMPACT FORM PRIMITIVES
// ======================================

function Field({ label, hint, icon: Icon, children }) {
  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
        {Icon && <Icon size={13} className="text-indigo-600" />}
        <span>{label}</span>
      </label>
      {children}
      {hint && (
        <p className="text-[11px] leading-relaxed text-slate-400">{hint}</p>
      )}
    </div>
  );
}

function TextInput({ value, onChange, placeholder, type = "text" }) {
  return (
    <input
      type={type}
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="w-full rounded-xl border border-slate-200/90 bg-[#faf8f5] px-3.5 py-2.5 text-xs font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:ring-3 focus:ring-indigo-600/15 sm:text-sm"
    />
  );
}

function SelectInput({ value, onChange, children }) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="w-full rounded-xl border border-slate-200/90 bg-[#faf8f5] px-3.5 py-2.5 text-xs font-medium text-slate-900 outline-none transition focus:border-indigo-600 focus:bg-white focus:ring-3 focus:ring-indigo-600/15 sm:text-sm"
    >
      {children}
    </select>
  );
}

function Toggle({ checked, onChange, disabled = false, danger = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus:outline-none focus:ring-3 focus:ring-indigo-600/20 ${
        checked
          ? danger
            ? "bg-rose-600"
            : "bg-indigo-600"
          : "bg-slate-300"
      } disabled:cursor-not-allowed disabled:opacity-50`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-out ${
          checked ? "translate-x-[22px]" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

function ToggleRow({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
  danger = false,
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition-colors sm:p-3.5 ${
        checked
          ? danger
            ? "border-rose-200 bg-rose-50/50"
            : "border-indigo-200/80 bg-indigo-50/40"
          : "border-slate-200/75 bg-[#faf8f5]"
      }`}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        {Icon && (
          <div
            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
              checked
                ? danger
                  ? "bg-rose-600 text-white"
                  : "bg-indigo-600 text-white"
                : "bg-white text-slate-500 ring-1 ring-slate-200/80"
            }`}
          >
            <Icon size={15} />
          </div>
        )}

        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-900 sm:text-sm">{title}</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 sm:text-xs">
            {description}
          </p>
        </div>
      </div>

      <Toggle checked={checked} onChange={onChange} danger={danger} />
    </div>
  );
}

function SectionCard({ title, description, badge, children }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-5">
      <div className="mb-4 flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
            {title}
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-500 sm:text-xs">
            {description}
          </p>
        </div>
        {badge}
      </div>
      {children}
    </div>
  );
}

function ReminderDays({ value, onChange }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const options = [1, 3, 7, 14, 30];

  function toggleDay(day) {
    const next = value.includes(day)
      ? value.filter((item) => item !== day)
      : [...value, day];

    onChange(next.sort((a, b) => b - a));
  }

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((day) => {
        const active = value.includes(day);

        return (
          <button
            key={day}
            type="button"
            onClick={() => toggleDay(day)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all duration-150 active:scale-95 ${
              active
                ? "border-indigo-600 bg-indigo-600 text-white shadow-xs shadow-indigo-600/25"
                : "border-slate-200/90 bg-[#faf8f5] text-slate-600 hover:border-indigo-200 hover:bg-white hover:text-indigo-600"
            }`}
          >
            {day} {day === 1 ? amritStaticT("day") : amritStaticT("days")}
          </button>
        );
      })}
    </div>
  );
}

// ======================================
// MAIN PLATFORM CONFIGURATION PAGE
// ======================================

export default function AdminConfiguration() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [settings, setSettings] = useState(DEFAULTS);
  const [original, setOriginal] = useState(DEFAULTS);
  const [activeSection, setActiveSection] = useState("general");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadSettings = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);

    setError("");
    setSuccess("");

    try {
      const data = await getPlatformConfiguration();
      const merged = {};

      Object.keys(DEFAULTS).forEach((key) => {
        merged[key] = {
          ...DEFAULTS[key],
          ...(data[key] || {}),
        };
      });

      setSettings(merged);
      setOriginal(merged);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message || "Unable to load platform configuration.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const hasChanges = useMemo(() => {
    return (
      JSON.stringify(settings[activeSection]) !==
      JSON.stringify(original[activeSection])
    );
  }, [settings, original, activeSection]);

  const updateField = (section, field, value) => {
    setSettings((previous) => ({
      ...previous,
      [section]: {
        ...previous[section],
        [field]: value,
      },
    }));

    setSuccess("");
  };

  const validateSection = (section) => {
    const data = settings[section];

    if (section === "general") {
      if (!data.platform_name.trim()) {
        return "Platform name is required.";
      }

      if (
        data.support_email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.support_email)
      ) {
        return "Enter a valid support email address.";
      }

      if (data.website_url && !/^https?:\/\/.+/i.test(data.website_url)) {
        return "Website URL must start with http:// or https://.";
      }
    }

    if (section === "billing") {
      if (!data.invoice_prefix.trim()) {
        return "Invoice prefix is required.";
      }

      if (
        !Number.isFinite(Number(data.gst_rate)) ||
        Number(data.gst_rate) < 0 ||
        Number(data.gst_rate) > 100
      ) {
        return "GST rate must be between 0 and 100.";
      }
    }

    if (section === "subscriptions") {
      if (
        !Number.isInteger(Number(data.default_trial_days)) ||
        Number(data.default_trial_days) < 0 ||
        Number(data.default_trial_days) > 365
      ) {
        return "Trial days must be between 0 and 365.";
      }

      if (
        !data.expiry_reminder_days.length ||
        data.expiry_reminder_days.some(
          (day) => !Number.isInteger(day) || day < 1 || day > 365
        )
      ) {
        return "Select at least one valid expiry reminder.";
      }
    }

    if (section === "platform" && !data.maintenance_message.trim()) {
      return "Maintenance message cannot be empty.";
    }

    return null;
  };

  async function saveCurrentSection() {
    setError("");
    setSuccess("");

    const validationError = validateSection(activeSection);

    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);

    try {
      const dataToSave = { ...settings[activeSection] };

      if (activeSection === "billing") {
        dataToSave.gst_rate = Number(dataToSave.gst_rate);
      }

      if (activeSection === "subscriptions") {
        dataToSave.default_trial_days = Number(dataToSave.default_trial_days);
        dataToSave.expiry_reminder_days = [
          ...dataToSave.expiry_reminder_days,
        ].sort((a, b) => b - a);
      }

      const saved = await savePlatformSetting(activeSection, dataToSave);

      const next = {
        ...settings,
        [activeSection]: {
          ...settings[activeSection],
          ...(saved || dataToSave),
        },
      };

      setSettings(next);
      setOriginal(next);
      setLastUpdated(new Date());
      setSuccess("Configuration saved successfully.");
    } catch (err) {
      setError(err.message || "Unable to save configuration.");
    } finally {
      setSaving(false);
    }
  }

  function discardChanges() {
    if (!window.confirm("Discard unsaved changes in this section?")) {
      return;
    }

    setSettings((previous) => ({
      ...previous,
      [activeSection]: original[activeSection],
    }));

    setError("");
    setSuccess("");
  }

  function changeSection(nextSection) {
    if (nextSection === activeSection) return;

    if (hasChanges) {
      const confirmed = window.confirm(
        "You have unsaved changes. Discard them and switch section?"
      );

      if (!confirmed) return;

      setSettings((previous) => ({
        ...previous,
        [activeSection]: original[activeSection],
      }));
    }

    setActiveSection(nextSection);
    setError("");
    setSuccess("");
  }

  const currentSection = SECTIONS.find(
    (section) => section.id === activeSection
  );

  const CurrentIcon = currentSection?.icon || Settings2;
  const data = settings[activeSection];

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-2xl bg-[#161822]/90" />
        <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
          <div className="hidden h-72 animate-pulse rounded-2xl bg-white lg:block" />
          <div className="h-80 animate-pulse rounded-2xl bg-white" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-20 sm:space-y-5 sm:pb-6">
      {/* DARK SLATE (#161822) LIVE SYSTEM TELEMETRY STRIP */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#161822] p-3.5 text-white shadow-sm sm:p-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-indigo-600/25 blur-2xl"
        />

        <div className="relative flex flex-wrap items-center justify-between gap-3">
          {/* LIVE CONFIG SUMMARY CHIPS */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                settings.platform.maintenance_mode
                  ? "bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/30"
                  : "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  settings.platform.maintenance_mode
                    ? "animate-ping bg-rose-400"
                    : "bg-emerald-400"
                }`}
              />
              {settings.platform.maintenance_mode
                ? "Maintenance Active"
                : "Platform Live"}
            </span>

            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-300">
              <IndianRupee size={11} className="text-indigo-300" />
              {settings.billing.currency} ·{" "}
              {settings.billing.gst_enabled
                ? `GST ${settings.billing.gst_rate}%`
                : "GST Off"}
            </span>

            <span className="hidden items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-300 sm:inline-flex">
              <Clock3 size={11} className="text-indigo-300" />
              {settings.subscriptions.default_trial_days}d Trial
            </span>
          </div>

          {/* RIGHT: LAST REFRESHED + REFRESH CTA */}
          <div className="flex items-center gap-2.5">
            {lastUpdated && (
              <span className="hidden font-mono text-[11px] text-slate-400 md:inline">
                Synced {lastUpdated.toLocaleTimeString("en-IN")}
              </span>
            )}

            <button
              type="button"
              onClick={() => loadSettings(true)}
              disabled={refreshing || saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs shadow-indigo-600/30 transition hover:bg-indigo-500 active:scale-95 disabled:opacity-50"
            >
              <RefreshCw
                size={13}
                className={refreshing ? "animate-spin" : ""}
              />
              <span>{amritStaticT("Refresh")}</span>
            </button>
          </div>
        </div>
      </section>

      {/* ALERTS */}
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
        >
          <AlertCircle size={16} className="shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            className="rounded-md px-1.5 py-0.5 font-bold hover:bg-rose-100"
          >
            ×
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700">
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* MOBILE HORIZONTAL SECTION PILLS (< lg) */}
      <nav
        aria-label={amritStaticT("Configuration sections mobile")}
        className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] lg:hidden"
      >
        {SECTIONS.map((section) => {
          const Icon = section.icon;
          const active = activeSection === section.id;

          return (
            <button
              key={section.id}
              type="button"
              onClick={() => changeSection(section.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-150 active:scale-95 ${
                active
                  ? "bg-indigo-600 text-white shadow-xs shadow-indigo-600/25"
                  : "border border-slate-200/80 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-600"
              }`}
            >
              <Icon size={14} />
              <span>{section.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* MAIN TWO-COLUMN LAYOUT */}
      <div className="grid items-start gap-4 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-5">
        {/* DESKTOP SECTION SIDEBAR (>= lg) */}
        <aside className="sticky top-20 hidden rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-2xs lg:block">
          <p className="px-3 pb-2 pt-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
            Settings Categories
          </p>

          <div className="space-y-1">
            {SECTIONS.map((section) => {
              const Icon = section.icon;
              const active = activeSection === section.id;

              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => changeSection(section.id)}
                  className={`group flex w-full items-center gap-2.5 rounded-xl p-2.5 text-left transition-all duration-150 ${
                    active
                      ? "bg-[#161822] text-white shadow-xs"
                      : "text-slate-600 hover:bg-[#faf8f5] hover:text-slate-900"
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      active
                        ? "bg-indigo-600 text-white"
                        : "bg-[#faf8f5] text-slate-500 ring-1 ring-slate-200/80 group-hover:text-indigo-600"
                    }`}
                  >
                    <Icon size={15} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold">{amritStaticT(section.label)}</p>
                    <p
                      className={`truncate text-[10px] ${
                        active ? "text-slate-400" : "text-slate-400"
                      }`}
                    >
                      {section.description}
                    </p>
                  </div>

                  <ChevronRight
                    size={14}
                    className={`shrink-0 transition-transform ${
                      active
                        ? "translate-x-0.5 text-indigo-400"
                        : "text-slate-300 group-hover:text-indigo-500"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-xl border border-slate-200/70 bg-[#faf8f5] p-2.5 text-[11px] leading-relaxed text-slate-500">
            <Info size={13} className="mt-0.5 shrink-0 text-indigo-600" />
            <span>
              Settings save per category and apply centrally across Amrit Jal.
            </span>
          </div>
        </aside>

        {/* ACTIVE SECTION PANEL WITH SMOOTH ENTRANCE */}
        <section
          key={activeSection}
          className="min-w-0 animate-[fadeIn_200ms_ease-out] space-y-4"
        >
          {/* COMPACT ACTIVE SECTION BANNER */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-2xs">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/80">
                <CurrentIcon size={18} />
              </div>

              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                  {currentSection?.label}
                </h2>
                <p className="truncate text-[11px] text-slate-500 sm:text-xs">
                  {currentSection?.description}
                </p>
              </div>
            </div>

            {hasChanges && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200/80">
                <Sparkles size={11} />
                <span>Unsaved</span>
              </span>
            )}
          </div>

          {/* 1. GENERAL */}
          {activeSection === "general" && (
            <SectionCard
              title="Platform Identity & Contact"
              description="Configure your public brand name, support desk and default timezone."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={amritStaticT("Platform Name")} icon={Building2}>
                  <TextInput
                    value={data.platform_name}
                    onChange={(value) =>
                      updateField("general", "platform_name", value)
                    }
                    placeholder="Amrit Jal"
                  />
                </Field>

                <Field label={amritStaticT("Support Email")} icon={Mail}>
                  <TextInput
                    type="email"
                    value={data.support_email}
                    onChange={(value) =>
                      updateField("general", "support_email", value)
                    }
                    placeholder="support@amritjal.in"
                  />
                </Field>

                <Field label={amritStaticT("Support Phone")} icon={Phone}>
                  <TextInput
                    value={data.support_phone}
                    onChange={(value) =>
                      updateField("general", "support_phone", value)
                    }
                    placeholder="+91 98765 43210"
                  />
                </Field>

                <Field label={amritStaticT("Website URL")} icon={Link2}>
                  <TextInput
                    value={data.website_url}
                    onChange={(value) =>
                      updateField("general", "website_url", value)
                    }
                    placeholder="https://amritjal.in"
                  />
                </Field>

                <Field
                  label={amritStaticT("Platform Timezone")}
                  icon={Globe}
                  hint="Default timezone used for platform reports and schedules."
                >
                  <SelectInput
                    value={data.timezone}
                    onChange={(value) =>
                      updateField("general", "timezone", value)
                    }
                  >
                    <option value="Asia/Kolkata">
                      India Standard Time (IST · Asia/Kolkata)
                    </option>
                    <option value="UTC">UTC</option>
                  </SelectInput>
                </Field>
              </div>
            </SectionCard>
          )}

          {/* 2. BILLING */}
          {activeSection === "billing" && (
            <div className="space-y-4">
              <SectionCard
                title="Currency & Tax Rules"
                description="Set default currency display and GST percentage for billing."
              >
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <Field label={amritStaticT("Currency")} icon={IndianRupee}>
                      <SelectInput
                        value={data.currency}
                        onChange={(value) =>
                          updateField("billing", "currency", value)
                        }
                      >
                        <option value="INR">INR (Rupee)</option>
                      </SelectInput>
                    </Field>

                    <Field label={amritStaticT("Symbol")}>
                      <TextInput
                        value={data.currency_symbol}
                        onChange={(value) =>
                          updateField("billing", "currency_symbol", value)
                        }
                        placeholder="₹"
                      />
                    </Field>

                    <div className="col-span-2 sm:col-span-1">
                      <Field label={amritStaticT("GST Rate (%)")} icon={Percent}>
                        <TextInput
                          type="number"
                          value={data.gst_rate}
                          onChange={(value) =>
                            updateField("billing", "gst_rate", value)
                          }
                          placeholder="18"
                        />
                      </Field>
                    </div>
                  </div>

                  <ToggleRow
                    icon={Receipt}
                    title="Enable GST Calculation"
                    description="Apply configured GST rate on future subscription invoices."
                    checked={data.gst_enabled}
                    onChange={(value) =>
                      updateField("billing", "gst_enabled", value)
                    }
                  />
                </div>
              </SectionCard>

              <SectionCard
                title="Invoice Formatting"
                description="Customize default numbering prefix and invoice footer note."
              >
                <div className="grid gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
                  <Field label={amritStaticT("Invoice Prefix")} icon={FileText}>
                    <TextInput
                      value={data.invoice_prefix}
                      onChange={(value) =>
                        updateField("billing", "invoice_prefix", value)
                      }
                      placeholder="AJ"
                    />
                  </Field>

                  <Field label={amritStaticT("Invoice Footer Note")}>
                    <textarea
                      rows={2}
                      value={data.invoice_footer}
                      onChange={(event) =>
                        updateField(
                          "billing",
                          "invoice_footer",
                          event.target.value
                        )
                      }
                      className="w-full resize-none rounded-xl border border-slate-200/90 bg-[#faf8f5] px-3.5 py-2.5 text-xs font-medium text-slate-900 outline-none transition focus:border-indigo-600 focus:bg-white focus:ring-3 focus:ring-indigo-600/15 sm:text-sm"
                    />
                  </Field>
                </div>
              </SectionCard>
            </div>
          )}

          {/* 3. SUBSCRIPTIONS */}
          {activeSection === "subscriptions" && (
            <div className="space-y-4">
              <SectionCard
                title="Trial & Billing Defaults"
                description="Defaults applied when onboarding or provisioning new subscriptions."
              >
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  <Field label={amritStaticT("Default Trial (Days)")} icon={Clock3}>
                    <TextInput
                      type="number"
                      value={data.default_trial_days}
                      onChange={(value) =>
                        updateField(
                          "subscriptions",
                          "default_trial_days",
                          value
                        )
                      }
                      placeholder="14"
                    />
                  </Field>

                  <Field label={amritStaticT("Default Billing Cycle")} icon={CalendarClock}>
                    <SelectInput
                      value={data.default_billing_cycle}
                      onChange={(value) =>
                        updateField(
                          "subscriptions",
                          "default_billing_cycle",
                          value
                        )
                      }
                    >
                      <option value="monthly">{amritStaticT("Monthly")}</option>
                      <option value="yearly">{amritStaticT("Yearly")}</option>
                    </SelectInput>
                  </Field>
                </div>
              </SectionCard>

              <SectionCard
                title="Renewal & Reminder Schedule"
                description="Configure auto-renewal default and pre-expiry alert intervals."
              >
                <div className="space-y-4">
                  <ToggleRow
                    icon={RefreshCw}
                    title="Automatic Renewal Default"
                    description="Pre-enable auto-renewal preference for newly created subscriptions."
                    checked={data.auto_renewal_enabled}
                    onChange={(value) =>
                      updateField(
                        "subscriptions",
                        "auto_renewal_enabled",
                        value
                      )
                    }
                  />

                  <Field
                    label={amritStaticT("Expiry Reminder Intervals")}
                    hint="Select how many days before expiration reminders are triggered."
                  >
                    <ReminderDays
                      value={data.expiry_reminder_days}
                      onChange={(value) =>
                        updateField(
                          "subscriptions",
                          "expiry_reminder_days",
                          value
                        )
                      }
                    />
                  </Field>
                </div>
              </SectionCard>
            </div>
          )}

          {/* 4. NOTIFICATIONS */}
          {activeSection === "notifications" && (
            <SectionCard
              title="Platform Alert Categories"
              description="Choose which operational events trigger administrator notifications."
            >
              <div className="grid gap-2.5 sm:grid-cols-2">
                <ToggleRow
                  icon={IndianRupee}
                  title="Payment Alerts"
                  description="Subscription payment submissions & confirmations."
                  checked={data.payment_notifications}
                  onChange={(value) =>
                    updateField(
                      "notifications",
                      "payment_notifications",
                      value
                    )
                  }
                />

                <ToggleRow
                  icon={RefreshCw}
                  title="Renewal Alerts"
                  description="Plan renewals and cycle extensions."
                  checked={data.renewal_notifications}
                  onChange={(value) =>
                    updateField(
                      "notifications",
                      "renewal_notifications",
                      value
                    )
                  }
                />

                <ToggleRow
                  icon={CalendarClock}
                  title="Expiry Alerts"
                  description="Upcoming expirations and overdue accounts."
                  checked={data.expiry_notifications}
                  onChange={(value) =>
                    updateField(
                      "notifications",
                      "expiry_notifications",
                      value
                    )
                  }
                />

                <ToggleRow
                  icon={Bell}
                  title="Support Ticket Alerts"
                  description="New support tickets and business replies."
                  checked={data.support_notifications}
                  onChange={(value) =>
                    updateField(
                      "notifications",
                      "support_notifications",
                      value
                    )
                  }
                />
              </div>
            </SectionCard>
          )}

          {/* 5. PLATFORM CONTROLS */}
          {activeSection === "platform" && (
            <div className="space-y-4">
              <SectionCard
                title="Maintenance Mode"
                description="Temporarily restrict access during scheduled platform upgrades."
              >
                <div className="space-y-4">
                  <ToggleRow
                    icon={Wrench}
                    title="Enable Maintenance Mode"
                    description="Marks the platform as undergoing scheduled maintenance."
                    checked={data.maintenance_mode}
                    danger
                    onChange={(value) =>
                      updateField("platform", "maintenance_mode", value)
                    }
                  />

                  <Field label={amritStaticT("Public Maintenance Notice")}>
                    <textarea
                      rows={3}
                      value={data.maintenance_message}
                      onChange={(event) =>
                        updateField(
                          "platform",
                          "maintenance_message",
                          event.target.value
                        )
                      }
                      className="w-full resize-none rounded-xl border border-slate-200/90 bg-[#faf8f5] px-3.5 py-2.5 text-xs font-medium text-slate-900 outline-none transition focus:border-indigo-600 focus:bg-white focus:ring-3 focus:ring-indigo-600/15 sm:text-sm"
                    />
                  </Field>
                </div>
              </SectionCard>

              <SectionCard
                title="Onboarding Access"
                description="Control public business registration availability."
              >
                <ToggleRow
                  icon={UserPlus}
                  title="Allow New Business Registration"
                  description="Permits new water delivery businesses to submit registration requests."
                  checked={data.new_business_registration}
                  onChange={(value) =>
                    updateField(
                      "platform",
                      "new_business_registration",
                      value
                    )
                  }
                />
              </SectionCard>
            </div>
          )}

          {/* INLINE SAVE BAR (DESKTOP) / SLIDE-UP DOCK WHEN UNSAVED */}
          <div
            className={`flex flex-col justify-between gap-3 rounded-2xl border p-3.5 transition-all duration-300 sm:flex-row sm:items-center sm:px-5 ${
              hasChanges
                ? "border-indigo-300 bg-[#161822] text-white shadow-lg shadow-slate-900/15"
                : "border-slate-200/80 bg-white text-slate-900 shadow-2xs"
            }`}
          >
            <div className="min-w-0">
              <p className="text-xs font-bold sm:text-sm">
                {hasChanges
                  ? `Unsaved changes in ${currentSection?.label}`
                  : "All changes saved"}
              </p>
              <p
                className={`mt-0.5 text-[11px] ${
                  hasChanges ? "text-slate-400" : "text-slate-400"
                }`}
              >
                Applies to the active configuration category.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
              <button
                type="button"
                onClick={discardChanges}
                disabled={!hasChanges || saving}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
                  hasChanges
                    ? "border-white/15 bg-white/10 text-slate-200 hover:bg-white/15"
                    : "border-slate-200 bg-[#faf8f5] text-slate-600 hover:bg-slate-100"
                }`}
              >
                <RotateCcw size={13} />
                <span>Discard</span>
              </button>

              <button
                type="button"
                onClick={saveCurrentSection}
                disabled={!hasChanges || saving}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-indigo-600/30 transition hover:bg-indigo-500 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Save size={14} />
                <span>{saving ? amritStaticT("Saving...") : amritStaticT("Save Changes")}</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
