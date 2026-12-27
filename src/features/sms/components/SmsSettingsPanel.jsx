import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useState } from "react";
import {
  Settings2,
  Sparkles,
  VolumeX,
  ShieldCheck,
  Smartphone,
  Eye,
  Check,
} from "lucide-react";

import MessageChannelSelector from "./MessageChannelSelector";
import NotificationToggle from "./NotificationToggle";
import NotificationAccordion from "./NotificationAccordion";
import PaymentReminder from "./PaymentReminder";
import SmsWarning from "./SmsWarning";

const notificationItems = [
  {
    key: "delivery",
    title: "Send Delivery SMS",
    description:
      "Automatically notify this customer when a delivery is recorded.",
  },
  {
    key: "payment_received",
    title: "Send Payment Received SMS",
    description:
      "Send a message when a payment is received from this customer.",
  },
  {
    key: "invoice_ready",
    title: "Send Invoice Ready SMS",
    description:
      "Notify this customer when a new invoice is ready.",
  },
];

export default function SmsSettingsPanel({
  customer,
  settings = {},
  reminder = {},
  onSettingsChange,
  onReminderChange,
  onSave,
  saving = false,
  hasActivePlan = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [previewTab, setPreviewTab] = useState("delivery");

  if (!customer) {
    return (
      <section className="flex min-h-[460px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300/90 bg-white p-8 text-center shadow-xs">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5]">
          <Settings2 size={26} />
        </div>

        <h2 className="mt-4 text-base font-bold text-slate-900">{amritStaticT("Select a Customer")}</h2>

        <p className="mt-1.5 max-w-sm text-sm text-slate-500">
          Choose a customer from the directory to configure their automated
          delivery alerts, payment receipts, and billing reminders.
        </p>
      </section>
    );
  }

  const customerName =
    customer.name || customer.customer_name || "Customer";
  const customerPhone =
    customer.phone || customer.mobile || customer.mobile_number || "";
  const customerArea = customer.area || customer.route || "";
  const initial = customerName.trim().charAt(0).toUpperCase() || "C";

  const channel = settings.channel || "message";

  const updateSetting = (key, value) => {
    onSettingsChange?.({
      ...settings,
      [key]: value,
    });
  };

  const applyQuickPreset = (mode) => {
    if (!onSettingsChange) return;
    if (mode === "all") {
      onSettingsChange({
        ...settings,
        delivery: true,
        payment_received: true,
        invoice_ready: true,
      });
    } else if (mode === "mute") {
      onSettingsChange({
        ...settings,
        delivery: false,
        payment_received: false,
        invoice_ready: false,
      });
    }
  };

  const enabledCount = notificationItems.filter((item) =>
    Boolean(settings[item.key])
  ).length;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
      {/* HEADER */}
      <header className="flex flex-col justify-between gap-4 border-b border-slate-100 bg-slate-50/50 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F1423] text-base font-bold text-white shadow-xs">
            {initial}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-base font-bold text-slate-900 sm:text-lg">
                {customerName}
              </h2>
              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-[#4F46E5]">
                {enabledCount} / {notificationItems.length}{" " + amritStaticT("Active")}</span>
            </div>

            <p className="mt-0.5 truncate text-xs text-slate-500">
              {customerPhone || "No phone on file"}
              {customerArea ? ` • ${customerArea}` : ""}
            </p>
          </div>
        </div>

        {/* One-Click Presets */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => applyQuickPreset("all")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-[#4F46E5] transition hover:bg-indigo-100 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />{amritStaticT("Enable All")}</button>

          <button
            type="button"
            disabled={saving}
            onClick={() => applyQuickPreset("mute")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <VolumeX className="h-3.5 w-3.5" />{amritStaticT("Mute All")}</button>
        </div>
      </header>

      <div className="space-y-5 p-4 sm:p-6">
        {/* PLAN WARNING */}
        {!hasActivePlan && (
          <SmsWarning type="warning" title="Plan Verification">
            Ensure you have an active SMS or WhatsApp credit plan to send
            automated messages to customers.
          </SmsWarning>
        )}

        {/* MESSAGE CHANNEL */}
        <MessageChannelSelector
          value={channel}
          disabled={saving}
          onChange={(value) => updateSetting("channel", value)}
        />

        {/* NOTIFICATION SETTINGS */}
        <div className="space-y-2.5">
          <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">{amritStaticT("Automated Event Triggers")}</p>

          {notificationItems.map((item) => (
            <NotificationAccordion
              key={item.key}
              title={item.title}
              active={Boolean(settings[item.key])}
            >
              <NotificationToggle
                title={item.title}
                description={item.description}
                checked={Boolean(settings[item.key])}
                disabled={saving}
                onChange={(value) => updateSetting(item.key, value)}
              />
            </NotificationAccordion>
          ))}

          {/* PAYMENT REMINDER */}
          <NotificationAccordion
            title="Payment Reminder"
            active={Boolean(reminder?.enabled)}
          >
            <PaymentReminder
              value={reminder}
              onChange={onReminderChange}
              disabled={saving}
            />
          </NotificationAccordion>
        </div>

        {/* LIVE MESSAGE PREVIEW (Dark #0F1423 Card) */}
        <div className="rounded-2xl bg-[#0F1423] p-4 text-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-emerald-400" />
              <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Live Customer Preview (
                {channel === "whatsapp" ? amritStaticT("WhatsApp") : "SMS"})
              </span>
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-white/10 p-0.5 text-[11px]">
              {[
                { id: "delivery", label: "Delivery" },
                { id: "payment", label: "Payment" },
                { id: "invoice", label: "Invoice" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPreviewTab(tab.id)}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    previewTab === tab.id
                      ? "bg-[#4F46E5] text-white"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {amritStaticT(tab.label)}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3.5 text-xs leading-relaxed text-slate-100">
            {previewTab === "delivery" && (
              <p>
                💧 <strong>Amrit Jal Delivery:</strong> Namaste{" "}
                <span className="font-semibold text-emerald-300">
                  {customerName}
                </span>
                , 2 RO Water Jars delivered today. Empty jars collected: 2.
                Thank you for choosing Amrit Jal!
              </p>
            )}
            {previewTab === "payment" && (
              <p>
                ✅ <strong>Amrit Jal Receipt:</strong> Namaste{" "}
                <span className="font-semibold text-emerald-300">
                  {customerName}
                </span>
                , we have received your payment of{" "}
                <span className="font-semibold text-amber-300">₹500</span>. Your
                updated ledger balance is ₹0.
              </p>
            )}
            {previewTab === "invoice" && (
              <p>
                🧾 <strong>Amrit Jal Statement:</strong> Namaste{" "}
                <span className="font-semibold text-emerald-300">
                  {customerName}
                </span>
                , your monthly water supply bill is ready. Total payable:{" "}
                <span className="font-semibold text-amber-300">₹1,200</span>.
              </p>
            )}
          </div>
        </div>

        {/* SAVE FOOTER */}
        <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:flex-row">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Changes apply immediately to future dispatches</span>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={onSave}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            <Check className="h-4 w-4" />
            {saving ? amritStaticT("Saving Settings...") : amritStaticT("Save Settings")}
          </button>
        </div>
      </div>
    </section>
  );
}
