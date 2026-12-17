import { useEffect, useMemo, useState } from "react";
import {
  MessageSquare,
  BellRing,
  CheckCircle2,
  AlertCircle,
  Search,
  RotateCcw,
  Users,
  Smartphone,
  Send,
  ShieldCheck,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  X,
  SlidersHorizontal,
  BarChart3,
  Clock,
  Check,
  VolumeX,
  Copy,
  MoonStar,
  Globe,
  FileText,
  Receipt,
  Truck,
  RefreshCw,
  Wallet,
  Play,
} from "lucide-react";
import { useSmsCustomers } from "../hooks/useSmsCustomers";
import { useSmsSettings } from "../hooks/useSmsSettings";

const DEFAULT_SETTINGS = {
  sms_enabled: true,
  whatsapp_enabled: true,
  delivery_alert: true,
  payment_alert: true,
  jar_return_alert: false,
  monthly_bill_alert: true,
  invoice_ready_alert: true,
  quiet_hours_enabled: true,
  language: "hinglish",
  custom_footer: "Pay via UPI: amritjal@upi",
};

const DEFAULT_REMINDER = {
  enabled: true,
  frequency: "weekly",
  min_due_amount: 200,
  reminder_time: "10:00",
};

const PREVIEW_TEMPLATES = [
  { id: "delivery", label: "Delivery", icon: Truck },
  { id: "payment", label: "Payment Receipt", icon: Receipt },
  { id: "invoice", label: "Invoice Ready", icon: FileText },
  { id: "dues", label: "Payment Dues", icon: Wallet },
  { id: "jar_return", label: "Jar Return", icon: RefreshCw },
  { id: "monthly", label: "Monthly Bill", icon: BarChart3 },
];

const MOCK_USAGE_LOGS = [
  {
    id: "MSG-9041",
    customer: "Rajesh Verma",
    phone: "+91 98351 44210",
    channel: "WhatsApp",
    type: "Delivery Alert (2 Jars)",
    status: "Delivered",
    time: "Today, 11:42 AM",
  },
  {
    id: "MSG-9040",
    customer: "Suman Enterprises",
    phone: "+91 94311 88902",
    channel: "SMS",
    type: "Payment Receipt (₹1,450)",
    status: "Delivered",
    time: "Today, 10:15 AM",
  },
  {
    id: "MSG-9039",
    customer: "Ankit Sharma",
    phone: "+91 91234 55678",
    channel: "WhatsApp",
    type: "Due Reminder (₹600)",
    status: "Read",
    time: "Yesterday, 06:00 PM",
  },
  {
    id: "MSG-9038",
    customer: "City Care Clinic",
    phone: "+91 88776 12009",
    channel: "SMS",
    type: "Invoice Ready (#INV-208)",
    status: "Failed",
    time: "Yesterday, 02:20 PM",
  },
];

export default function SmsSettingsPage() {
  const [activeTab, setActiveTab] = useState("settings");
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [previewType, setPreviewType] = useState("delivery");
  const [usageFilter, setUsageFilter] = useState("all");
  const [copiedPreview, setCopiedPreview] = useState(false);
  const [testSentToast, setTestSentToast] = useState(false);

  const {
    customers = [],
    groups = [],
    filters = {},
    page = 1,
    totalPages = 1,
    totalCustomers = 0,
    loading: customersLoading,
    error: customersError,
    updateFilter,
    resetFilters,
    changePage,
  } = useSmsCustomers();

  const {
    settings: rawSettings,
    reminder: rawReminder,
    loading: settingsLoading,
    saving,
    error: settingsError,
    success,
    updateSettings,
    updateReminder,
    saveSettings,
  } = useSmsSettings(selectedCustomer?.id);

  const settings = { ...DEFAULT_SETTINGS, ...(rawSettings || {}) };
  const reminder = { ...DEFAULT_REMINDER, ...(rawReminder || {}) };

  useEffect(() => {
    document.title = "SMS & WhatsApp Settings | Amrit Jal";

    const setMeta = (name, content) => {
      let meta = document.querySelector(`meta[name="${name}"]`);
      if (!meta) {
        meta = document.createElement("meta");
        meta.name = name;
        document.head.appendChild(meta);
      }
      meta.content = content;
    };

    setMeta(
      "description",
      "Manage customer-wise SMS and WhatsApp notifications, delivery alerts, payment messages and automated payment reminders in Amrit Jal."
    );
    setMeta("robots", "noindex, nofollow");

    return () => {
      document.title = "Amrit Jal";
    };
  }, []);

  const handleCustomerSelect = (customer) => {
    setSelectedCustomer(customer);
    setMobileEditorOpen(true);
  };

  const applyPreset = (preset) => {
    if (!updateSettings) return;
    if (preset === "all") {
      updateSettings({
        sms_enabled: true,
        whatsapp_enabled: true,
        delivery_alert: true,
        payment_alert: true,
        invoice_ready_alert: true,
        jar_return_alert: true,
        monthly_bill_alert: true,
      });
      if (updateReminder) updateReminder({ enabled: true });
    } else if (preset === "whatsapp") {
      updateSettings({
        sms_enabled: false,
        whatsapp_enabled: true,
        delivery_alert: true,
        payment_alert: true,
        invoice_ready_alert: true,
        jar_return_alert: false,
        monthly_bill_alert: true,
      });
    } else if (preset === "mute") {
      updateSettings({
        sms_enabled: false,
        whatsapp_enabled: false,
        delivery_alert: false,
        payment_alert: false,
        invoice_ready_alert: false,
        jar_return_alert: false,
        monthly_bill_alert: false,
      });
      if (updateReminder) updateReminder({ enabled: false });
    }
  };

  const handleToggleSetting = (key) => {
    if (!updateSettings) return;
    updateSettings({ [key]: !settings[key] });
  };

  const handleSettingValue = (key, value) => {
    if (!updateSettings) return;
    updateSettings({ [key]: value });
  };

  const handleReminderChange = (field, value) => {
    if (!updateReminder) return;
    updateReminder({ [field]: value });
  };

  const handleSave = async () => {
    if (saveSettings) {
      await saveSettings();
    }
  };

  const activeAlertsCount = useMemo(() => {
    return [
      settings.delivery_alert,
      settings.payment_alert,
      settings.invoice_ready_alert,
      settings.jar_return_alert,
      settings.monthly_bill_alert,
    ].filter(Boolean).length;
  }, [settings]);

  const filteredLogs = useMemo(() => {
    if (usageFilter === "all") return MOCK_USAGE_LOGS;
    return MOCK_USAGE_LOGS.filter(
      (log) => log.channel.toLowerCase() === usageFilter
    );
  }, [usageFilter]);

  const customerDisplayName =
    selectedCustomer?.name || selectedCustomer?.customer_name || "Customer";
  const dueAmount = reminder.min_due_amount || 480;
  const footerNote = settings.custom_footer?.trim()
    ? `\n${settings.custom_footer.trim()}`
    : "";

  const previewMessages = useMemo(() => {
    const isEn = settings.language === "english";

    return {
      delivery: isEn
        ? `💧 Amrit Jal Delivery Update: Hello ${customerDisplayName}, 2 chilled RO Water Jars (20L) have been delivered today. Empty jars returned: 2. Current balance: ₹${dueAmount}. Thank you!${footerNote}`
        : `💧 Amrit Jal Delivery: Namaste ${customerDisplayName} ji, aaj aapko 2 chilled RO Jars (20L) deliver kiye gaye hain. Empty jars wapas: 2. Total baki: ₹${dueAmount}. Dhanyawad!${footerNote}`,

      payment: isEn
        ? `✅ Amrit Jal Payment Receipt: Hello ${customerDisplayName}, we have received your payment of ₹500 via UPI (Ref #UPI8841). Your updated pending balance is ₹0. Thank you!${footerNote}`
        : `✅ Amrit Jal Payment Receipt: Namaste ${customerDisplayName} ji, aapka ₹500 ka payment (UPI) receive ho gaya hai. Ab aapka updated balance ₹0 hai. Dhanyawad!${footerNote}`,

      invoice: isEn
        ? `🧾 Amrit Jal Invoice Ready: Hello ${customerDisplayName}, your new invoice #INV-2026-12 for 32 RO Jars is ready. Total payable amount: ₹960. Due date: 05 Jan 2027.${footerNote}`
        : `🧾 Amrit Jal Invoice Ready: Namaste ${customerDisplayName} ji, aapka naya bill #INV-2026-12 (32 RO Jars) ban gaya hai. Kul rashi: ₹960. Kripya 05 Jan tak jama karein.${footerNote}`,

      dues: isEn
        ? `🔔 Amrit Jal Payment Due Reminder: Hello ${customerDisplayName}, a gentle reminder that your water supply balance of ₹${dueAmount} is overdue. Please settle at your earliest convenience.${footerNote}`
        : `🔔 Amrit Jal Payment Reminder: Namaste ${customerDisplayName} ji, aapke water supply khate me ₹${dueAmount} baki hai. Kripya agle delivery par ya UPI se payment clear karein.${footerNote}`,

      jar_return: isEn
        ? `🔄 Amrit Jal Jar Ledger: Hello ${customerDisplayName}, 2 empty 20L RO jars were collected today. Jars currently at your location: 1. Thank you!${footerNote}`
        : `🔄 Amrit Jal Jar Update: Namaste ${customerDisplayName} ji, aaj 2 khali RO jars wapas liye gaye hain. Abhi aapke paas 1 jar jama hai. Dhanyawad!${footerNote}`,

      monthly: isEn
        ? `📊 Amrit Jal Monthly Summary: Hello ${customerDisplayName}, Dec 2026 statement — Delivered: 36 Jars | Paid: ₹600 | Net Due: ₹${dueAmount}. Download PDF on WhatsApp.${footerNote}`
        : `📊 Amrit Jal Monthly Hisab: Namaste ${customerDisplayName} ji, Dec 2026 ka hisab — Kul Jars: 36 | Jama: ₹600 | Baki: ₹${dueAmount}. Poora statement check karein.${footerNote}`,
    };
  }, [customerDisplayName, dueAmount, settings.language, footerNote]);

  const activePreviewText =
    previewMessages[previewType] || previewMessages.delivery;

  const handleCopyPreview = () => {
    navigator.clipboard?.writeText(activePreviewText);
    setCopiedPreview(true);
    setTimeout(() => setCopiedPreview(false), 1800);
  };

  const handleSendTestPreview = () => {
    setTestSentToast(true);
    setTimeout(() => setTestSentToast(false), 2500);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-3 sm:p-5 lg:p-6">
      <div className="mx-auto max-w-[1460px] space-y-5">
        {/* Top Workspace Header & Tab Switcher */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F1423] text-white shadow-sm">
              <MessageSquare className="h-5 w-5 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold tracking-wider text-indigo-600 uppercase">
                  Amrit Jal Workspace
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                  MESSAGING ENGINE
                </span>
              </div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                SMS & WhatsApp Automation
              </h1>
            </div>
          </div>

          {/* Segmented Tab Control */}
          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100/80 p-1">
            <button
              type="button"
              onClick={() => setActiveTab("settings")}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                activeTab === "settings"
                  ? "bg-[#4F46E5] text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Customer Preferences
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("usage")}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                activeTab === "usage"
                  ? "bg-[#4F46E5] text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              Delivery & Usage Logs
            </button>
          </div>
        </div>

        {/* 4-Card KPI Strip */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Total Customers
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {totalCustomers || customers.length || 0}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                WhatsApp Active
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {selectedCustomer
                ? settings.whatsapp_enabled
                  ? "Enabled"
                  : "Off"
                : "94%"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Active Triggers
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-50 text-amber-500">
                <BellRing className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {selectedCustomer ? `${activeAlertsCount} / 5` : "5 Rules"}
            </p>
          </div>

          {/* Dark #0F1423 Accent Card */}
          <div className="rounded-2xl bg-[#0F1423] p-4 text-white shadow-md sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                SMS Balance
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-emerald-400">
                <Send className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">
              4,820{" "}
              <span className="text-xs font-medium text-emerald-400">
                credits
              </span>
            </p>
          </div>
        </div>

        {/* Status Banners */}
        {(customersError || settingsError) && (
          <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{customersError || settingsError}</span>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              Customer SMS & WhatsApp preferences saved successfully.
            </span>
          </div>
        )}

        {testSentToast && (
          <div className="flex items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-800">
            <Send className="h-4 w-4 shrink-0 text-indigo-600" />
            <span>
              Sample <strong>{previewType.replace("_", " ")}</strong> message
              dispatched to {selectedCustomer?.phone || "test number"}!
            </span>
          </div>
        )}

        {/* TAB 1: CUSTOMER SETTINGS */}
        {activeTab === "settings" && (
          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[370px_minmax(0,1fr)]">
            {/* LEFT COLUMN: FIXED / STICKY CUSTOMER DIRECTORY */}
            <aside className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs xl:sticky xl:top-5 xl:h-[calc(100vh-2.5rem)]">
              {/* Directory Header */}
              <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-slate-50/60 px-4 py-3.5">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0F1423] text-indigo-400">
                    <Users className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-xs font-bold tracking-wider text-slate-700 uppercase">
                    Customer Directory
                  </span>
                </div>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-[#4F46E5]">
                  {totalCustomers || customers.length} Total
                </span>
              </div>

              {/* Integrated Search & Filters inside Sticky Sidebar */}
              <div className="shrink-0 space-y-2.5 border-b border-slate-100 p-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={filters.search || ""}
                    onChange={(e) => {
                      updateFilter?.("search", e.target.value);
                      changePage?.(1);
                    }}
                    placeholder="Search name, phone, area..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none sm:text-sm"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <select
                    value={filters.group_id || ""}
                    onChange={(e) => {
                      updateFilter?.("group_id", e.target.value);
                      changePage?.(1);
                    }}
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#4F46E5] focus:outline-none"
                  >
                    <option value="">All Groups</option>
                    {groups.map((grp) => (
                      <option key={grp.id} value={grp.id}>
                        {grp.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filters.status || ""}
                    onChange={(e) => {
                      updateFilter?.("status", e.target.value);
                      changePage?.(1);
                    }}
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#4F46E5] focus:outline-none"
                  >
                    <option value="">All Channels</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="sms">SMS</option>
                    <option value="muted">Muted</option>
                  </select>

                  {(filters.search || filters.group_id || filters.status) && (
                    <button
                      type="button"
                      onClick={() => resetFilters?.()}
                      title="Reset Filters"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Scrollable Customer List */}
              <div className="max-h-[460px] flex-1 divide-y divide-slate-100 overflow-y-auto xl:max-h-none">
                {customersLoading ? (
                  <div className="space-y-2.5 p-3">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                      <div
                        key={i}
                        className="h-14 animate-pulse rounded-xl bg-slate-100"
                      />
                    ))}
                  </div>
                ) : customers.length === 0 ? (
                  <div className="flex h-full min-h-[220px] flex-col items-center justify-center p-6 text-center">
                    <p className="text-sm font-bold text-slate-700">
                      No customers found
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Try clearing your search or group filters.
                    </p>
                  </div>
                ) : (
                  customers.map((customer) => {
                    const isSelected =
                      selectedCustomer?.id != null &&
                      String(selectedCustomer.id) === String(customer.id);
                    const cName =
                      customer.name || customer.customer_name || "Customer";

                    return (
                      <button
                        key={customer.id}
                        type="button"
                        onClick={() => handleCustomerSelect(customer)}
                        className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-all ${
                          isSelected
                            ? "bg-indigo-50/90 ring-1 ring-inset ring-indigo-500/30"
                            : "hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold transition-colors ${
                              isSelected
                                ? "bg-[#4F46E5] text-white shadow-2xs"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {cName.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p
                              className={`truncate text-sm font-semibold ${
                                isSelected
                                  ? "text-indigo-950"
                                  : "text-slate-900"
                              }`}
                            >
                              {cName}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {customer.phone || "No phone"}
                              {customer.area ? ` • ${customer.area}` : ""}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <span
                            className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold ${
                              customer.whatsapp_enabled !== false
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-400"
                            }`}
                          >
                            WA
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Pinned Pagination Footer */}
              <div className="flex shrink-0 items-center justify-between border-t border-slate-100 bg-slate-50/80 px-4 py-2.5 text-xs text-slate-600">
                <span>
                  Page <strong className="text-slate-900">{page}</strong> of{" "}
                  <strong className="text-slate-900">{totalPages}</strong>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => changePage?.(page - 1)}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => changePage?.(page + 1)}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </aside>

            {/* RIGHT COLUMN: CONFIGURATION STUDIO (Desktop + Mobile Slide-Over) */}
            <div
              className={`${
                mobileEditorOpen
                  ? "fixed inset-0 z-50 flex flex-col bg-slate-900/50 backdrop-blur-xs xl:static xl:z-auto xl:block xl:bg-transparent xl:backdrop-blur-none"
                  : "hidden xl:block"
              } min-w-0`}
            >
              <div className="mt-auto max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-2xl xl:mt-0 xl:max-h-none xl:rounded-2xl xl:border xl:border-slate-200/80 xl:shadow-xs">
                {!selectedCustomer ? (
                  <div className="flex min-h-[580px] flex-col items-center justify-center p-8 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5]">
                      <Smartphone className="h-8 w-8" />
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-slate-900">
                      Select a Customer to Configure Alerts
                    </h3>
                    <p className="mt-1.5 max-w-md text-sm text-slate-500">
                      Choose any customer from the fixed directory on the left
                      to customize their WhatsApp receipts, invoice alerts, SMS
                      updates, and automated payment reminders.
                    </p>
                  </div>
                ) : settingsLoading ? (
                  <div className="flex min-h-[580px] flex-col items-center justify-center p-8 text-center">
                    <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#4F46E5] border-t-transparent" />
                    <p className="mt-3 text-sm font-medium text-slate-500">
                      Loading customer preferences...
                    </p>
                  </div>
                ) : (
                  <div className="p-5 sm:p-6">
                    {/* Customer Profile Header + Quick Presets */}
                    <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0F1423] text-lg font-bold text-white">
                          {customerDisplayName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-lg font-bold text-slate-900">
                              {customerDisplayName}
                            </h2>
                            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                              Verified Number
                            </span>
                          </div>
                          <p className="text-xs font-medium text-slate-500">
                            {selectedCustomer.phone}
                            {selectedCustomer.area
                              ? ` • Route: ${selectedCustomer.area}`
                              : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => applyPreset("all")}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-[#4F46E5] hover:bg-indigo-100"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Enable All
                        </button>
                        <button
                          type="button"
                          onClick={() => applyPreset("whatsapp")}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          <Check className="h-3.5 w-3.5" />
                          WhatsApp Only
                        </button>
                        <button
                          type="button"
                          onClick={() => applyPreset("mute")}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                        >
                          <VolumeX className="h-3.5 w-3.5" />
                          Mute
                        </button>
                        <button
                          type="button"
                          onClick={() => setMobileEditorOpen(false)}
                          className="ml-auto rounded-xl border border-slate-200 p-1.5 text-slate-500 xl:hidden"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Channel Toggles */}
                    <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      <ToggleCard
                        title="WhatsApp Business Alerts"
                        description="Instant rich receipts, PDF bills & jar counts on WhatsApp"
                        checked={!!settings.whatsapp_enabled}
                        accent="emerald"
                        onChange={() =>
                          handleToggleSetting("whatsapp_enabled")
                        }
                      />
                      <ToggleCard
                        title="Standard SMS Gateway"
                        description="DLT-approved fallback text alerts when offline"
                        checked={!!settings.sms_enabled}
                        accent="indigo"
                        onChange={() => handleToggleSetting("sms_enabled")}
                      />
                    </div>

                    {/* Event Triggers Grid */}
                    <div className="mt-6">
                      <h3 className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                        Automated Event Triggers
                      </h3>
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <ToggleCard
                          title="Daily Delivery Confirmation"
                          description="Send jar count immediately after delivery"
                          checked={!!settings.delivery_alert}
                          onChange={() =>
                            handleToggleSetting("delivery_alert")
                          }
                        />
                        <ToggleCard
                          title="Payment & Ledger Receipt"
                          description="Confirm cash/UPI payments with updated balance"
                          checked={!!settings.payment_alert}
                          onChange={() =>
                            handleToggleSetting("payment_alert")
                          }
                        />
                        <ToggleCard
                          title="Invoice Ready Notification"
                          description="Alert customer as soon as a new invoice is generated"
                          checked={!!settings.invoice_ready_alert}
                          onChange={() =>
                            handleToggleSetting("invoice_ready_alert")
                          }
                        />
                        <ToggleCard
                          title="Empty Jar Return Alert"
                          description="Notify customer when empty jars are collected"
                          checked={!!settings.jar_return_alert}
                          onChange={() =>
                            handleToggleSetting("jar_return_alert")
                          }
                        />
                        <ToggleCard
                          title="Monthly Statement Summary"
                          description="Auto-send 1st of month itemized statement"
                          checked={!!settings.monthly_bill_alert}
                          onChange={() =>
                            handleToggleSetting("monthly_bill_alert")
                          }
                        />
                        <ToggleCard
                          title="Quiet Hours Guard (9 PM – 8 AM)"
                          description="Hold night alerts and deliver safely at 8:00 AM"
                          checked={!!settings.quiet_hours_enabled}
                          onChange={() =>
                            handleToggleSetting("quiet_hours_enabled")
                          }
                        />
                      </div>
                    </div>

                    {/* Automated Payment Reminder + Custom Footer */}
                    <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
                      {/* Payment Reminder Rules */}
                      <div className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-[#4F46E5]" />
                            <h4 className="text-sm font-bold text-slate-900">
                              Auto Payment Dues Reminder
                            </h4>
                          </div>
                          <Switch
                            checked={!!reminder.enabled}
                            onChange={(val) =>
                              handleReminderChange("enabled", val)
                            }
                          />
                        </div>

                        <div
                          className={`mt-4 space-y-3 transition-opacity ${
                            reminder.enabled
                              ? "opacity-100"
                              : "pointer-events-none opacity-45"
                          }`}
                        >
                          <div>
                            <label className="block text-xs font-semibold text-slate-600">
                              Reminder Schedule
                            </label>
                            <select
                              value={reminder.frequency || "weekly"}
                              onChange={(e) =>
                                handleReminderChange(
                                  "frequency",
                                  e.target.value
                                )
                              }
                              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#4F46E5] focus:outline-none"
                            >
                              <option value="daily">Daily (If Due)</option>
                              <option value="weekly">
                                Weekly (Every Sunday)
                              </option>
                              <option value="biweekly">Every 15 Days</option>
                              <option value="monthly">
                                Monthly (1st & 5th)
                              </option>
                            </select>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-600">
                                Min Due Amount (₹)
                              </label>
                              <input
                                type="number"
                                min="0"
                                value={reminder.min_due_amount ?? 200}
                                onChange={(e) =>
                                  handleReminderChange(
                                    "min_due_amount",
                                    Number(e.target.value)
                                  )
                                }
                                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#4F46E5] focus:outline-none"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-slate-600">
                                Dispatch Time
                              </label>
                              <input
                                type="time"
                                value={reminder.reminder_time || "10:00"}
                                onChange={(e) =>
                                  handleReminderChange(
                                    "reminder_time",
                                    e.target.value
                                  )
                                }
                                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#4F46E5] focus:outline-none"
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Language & Custom Payment Footer */}
                      <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <Globe className="h-4 w-4 text-[#4F46E5]" />
                            <h4 className="text-sm font-bold text-slate-900">
                              Message Language & UPI Signature
                            </h4>
                          </div>

                          <div className="mt-3.5 space-y-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-600">
                                Template Language
                              </label>
                              <div className="mt-1 grid grid-cols-2 gap-2">
                                {[
                                  {
                                    id: "hinglish",
                                    label: "Hinglish (Hindi + Eng)",
                                  },
                                  { id: "english", label: "English Official" },
                                ].map((lang) => (
                                  <button
                                    key={lang.id}
                                    type="button"
                                    onClick={() =>
                                      handleSettingValue("language", lang.id)
                                    }
                                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                                      settings.language === lang.id
                                        ? "border-[#4F46E5] bg-[#4F46E5] text-white"
                                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                    }`}
                                  >
                                    {lang.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-slate-600">
                                Custom Footer / UPI Note (Appended to messages)
                              </label>
                              <input
                                type="text"
                                maxLength={65}
                                value={settings.custom_footer || ""}
                                onChange={(e) =>
                                  handleSettingValue(
                                    "custom_footer",
                                    e.target.value
                                  )
                                }
                                placeholder="e.g., Pay via UPI: amritjal@upi"
                                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#4F46E5] focus:outline-none"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                          <span className="flex items-center gap-1">
                            <MoonStar className="h-3.5 w-3.5 text-indigo-500" />
                            DND Protection:{" "}
                            <strong>
                              {settings.quiet_hours_enabled ? "On" : "Off"}
                            </strong>
                          </span>
                          <span>
                            {(settings.custom_footer || "").length}/65 chars
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* FULL MULTI-TEMPLATE LIVE MESSAGE PREVIEW STUDIO */}
                    <div className="mt-6 rounded-2xl bg-[#0F1423] p-4 text-white shadow-md sm:p-5">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                          <span className="text-[11px] font-bold tracking-wider text-indigo-400 uppercase">
                            Live Message Preview Studio
                          </span>
                          <p className="text-xs text-slate-400">
                            Preview every automated message template before
                            saving
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleCopyPreview}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
                          >
                            {copiedPreview ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Copy Text
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={handleSendTestPreview}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/40 transition hover:bg-emerald-500/30"
                          >
                            <Play className="h-3 w-3 fill-current" />
                            Send Test
                          </button>
                        </div>
                      </div>

                      {/* Template Selector Pills */}
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {PREVIEW_TEMPLATES.map((tpl) => {
                          const Icon = tpl.icon;
                          const isActive = previewType === tpl.id;
                          return (
                            <button
                              key={tpl.id}
                              type="button"
                              onClick={() => setPreviewType(tpl.id)}
                              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                                isActive
                                  ? "bg-[#4F46E5] text-white shadow-xs"
                                  : "bg-white/8 text-slate-300 hover:bg-white/15 hover:text-white"
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5" />
                              {tpl.label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Message Bubble */}
                      <div className="mt-3.5 rounded-xl border border-white/10 bg-white/8 p-4 text-xs leading-relaxed whitespace-pre-line text-slate-100 sm:text-[13px]">
                        {activePreviewText}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span>
                          Active Route:{" "}
                          <strong className="text-emerald-400">
                            {settings.whatsapp_enabled
                              ? "WhatsApp Business Official"
                              : settings.sms_enabled
                              ? "Transactional DLT SMS"
                              : "All Channels Muted"}
                          </strong>
                        </span>
                        <span>
                          Length: {activePreviewText.length} chars • 1 Credit /
                          msg
                        </span>
                      </div>
                    </div>

                    {/* Bottom Action Bar */}
                    <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 sm:flex-row">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <ShieldCheck className="h-4 w-4 text-emerald-600" />
                        <span>
                          DLT-approved templates active for India (+91)
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleSave}
                        className="w-full rounded-xl bg-[#4F46E5] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60 sm:w-auto"
                      >
                        {saving
                          ? "Saving Preferences..."
                          : "Save Customer Settings"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: USAGE & DISPATCH LOGS */}
        {activeTab === "usage" && (
          <div className="space-y-5">
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:px-6">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Recent Message Dispatch Logs
                </h2>
                <p className="text-xs text-slate-500">
                  Real-time delivery status across WhatsApp Business & SMS
                  gateways
                </p>
              </div>

              <div className="flex items-center gap-2">
                {["all", "whatsapp", "sms"].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setUsageFilter(tab)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                      usageFilter === tab
                        ? "bg-[#0F1423] text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    <tr>
                      <th className="px-5 py-3.5">Message ID</th>
                      <th className="px-5 py-3.5">Customer</th>
                      <th className="px-5 py-3.5">Channel</th>
                      <th className="px-5 py-3.5">Alert Type</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Dispatched At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-600">
                          {log.id}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">
                            {log.customer}
                          </p>
                          <p className="text-xs text-slate-400">{log.phone}</p>
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold ${
                              log.channel === "WhatsApp"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-indigo-50 text-indigo-700"
                            }`}
                          >
                            {log.channel}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-slate-700">
                          {log.type}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              log.status === "Failed"
                                ? "bg-rose-50 text-rose-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500">
                          {log.time}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Switch({ checked, onChange, accent = "indigo" }) {
  const activeBg =
    accent === "emerald" ? "bg-emerald-500" : "bg-[#4F46E5]";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
        checked ? activeBg : "bg-slate-200"
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition duration-200 ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

function ToggleCard({
  title,
  description,
  checked,
  onChange,
  accent = "indigo",
}) {
  return (
    <div
      onClick={onChange}
      className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border p-4 transition-all ${
        checked
          ? "border-indigo-200/90 bg-indigo-50/30"
          : "border-slate-200/80 bg-white hover:border-slate-300"
      }`}
    >
      <div className="min-w-0">
        <p className="text-sm font-bold text-slate-900">{title}</p>
        <p className="mt-0.5 text-xs text-slate-500">{description}</p>
      </div>
      <div onClick={(e) => e.stopPropagation()}>
        <Switch checked={checked} onChange={onChange} accent={accent} />
      </div>
    </div>
  );
}
