import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useMemo, useState } from "react";
import {
  Send,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  Search,
  Download,
  RefreshCw,
  MessageSquare,
  Smartphone,
  Calendar,
  ArrowUpRight,
  RotateCcw,
  Eye,
  X,
  TrendingUp,
  Check,
  Copy,
  FileText,
} from "lucide-react";

import SmsTabs from "../components/SmsTabs";
import SmsWarning from "../components/SmsWarning";

const SAMPLE_DISPATCH_LOGS = [
  {
    id: "MSG-9106",
    customer: "Rajesh Verma",
    phone: "+91 98351 44210",
    channel: "WhatsApp",
    category: "Delivery Alert",
    summary: "2 RO Jars delivered • Empty returned: 2",
    fullMessage:
      "💧 Amrit Jal Delivery: Namaste Rajesh Verma ji, aaj aapko 2 chilled RO Jars (20L) deliver kiye gaye hain. Empty jars wapas: 2. Total baki: ₹480. Dhanyawad!",
    gatewayRef: "wamid.HBgMOTE5ODM1MTQ0MjEwFQIAERgSM0E5",
    status: "Read",
    credits: 1,
    timestamp: "17 Dec 2026, 02:10 PM",
  },
  {
    id: "MSG-9105",
    customer: "Suman Enterprises",
    phone: "+91 94311 88902",
    channel: "SMS",
    category: "Payment Receipt",
    summary: "Received ₹1,450 via UPI • Bal: ₹0",
    fullMessage:
      "✅ Amrit Jal Payment Receipt: Namaste Suman Enterprises ji, aapka ₹1,450 ka payment (UPI) receive ho gaya hai. Ab aapka updated balance ₹0 hai.",
    gatewayRef: "DLT-MSG91-8841209",
    status: "Delivered",
    credits: 1,
    timestamp: "17 Dec 2026, 12:18 PM",
  },
  {
    id: "MSG-9104",
    customer: "Ankit Sharma",
    phone: "+91 91234 55678",
    channel: "WhatsApp",
    category: "Payment Reminder",
    summary: "Pending water bill reminder of ₹600",
    fullMessage:
      "🔔 Amrit Jal Payment Reminder: Namaste Ankit Sharma ji, aapke water supply khate me ₹600 baki hai. Kripya agle delivery par ya UPI se payment clear karein.",
    gatewayRef: "wamid.HBgMOTE5MTIzNDU1Njc4FQIAERgSNzF4",
    status: "Read",
    credits: 1,
    timestamp: "17 Dec 2026, 10:00 AM",
  },
  {
    id: "MSG-9103",
    customer: "City Care Clinic",
    phone: "+91 88776 12009",
    channel: "SMS",
    category: "Invoice Ready",
    summary: "Invoice #INV-2026-12 generated (₹1,250)",
    fullMessage:
      "🧾 Amrit Jal Invoice Ready: Namaste City Care Clinic ji, aapka naya bill #INV-2026-12 (42 RO Jars) ban gaya hai. Kul rashi: ₹1,250.",
    gatewayRef: "ERR-DND-BLOCKED-402",
    status: "Failed",
    credits: 0,
    timestamp: "16 Dec 2026, 05:30 PM",
  },
  {
    id: "MSG-9102",
    customer: "Maa Tara Sweets",
    phone: "+91 99340 77123",
    channel: "WhatsApp",
    category: "Monthly Statement",
    summary: "Nov 2026 ledger summary sent (48 Jars)",
    fullMessage:
      "📊 Amrit Jal Monthly Hisab: Namaste Maa Tara Sweets ji, Nov 2026 ka hisab — Kul Jars: 48 | Jama: ₹1,440 | Baki: ₹0. Dhanyawad!",
    gatewayRef: "wamid.HBgMOTE5OTM0MDc3MTIzFQIAERgSOTBC",
    status: "Delivered",
    credits: 1,
    timestamp: "16 Dec 2026, 09:15 AM",
  },
  {
    id: "MSG-9101",
    customer: "Prakash Hardware",
    phone: "+91 97081 33419",
    channel: "SMS",
    category: "Delivery Alert",
    summary: "3 RO Jars delivered • Bal: ₹720",
    fullMessage:
      "💧 Amrit Jal Delivery: Namaste Prakash Hardware ji, aaj aapko 3 chilled RO Jars deliver kiye gaye hain. Total baki: ₹720.",
    gatewayRef: "ERR-INVALID-ROUTE-109",
    status: "Failed",
    credits: 0,
    timestamp: "15 Dec 2026, 04:12 PM",
  },
];

const DAILY_TREND = [
  { day: "Mon", whatsapp: 42, sms: 18 },
  { day: "Tue", whatsapp: 56, sms: 22 },
  { day: "Wed", whatsapp: 48, sms: 15 },
  { day: "Thu", whatsapp: 64, sms: 27 },
  { day: "Fri", whatsapp: 71, sms: 19 },
  { day: "Sat", whatsapp: 85, sms: 31 },
  { day: "Today", whatsapp: 52, sms: 14 },
];

const CATEGORY_PILLS = [
  "All",
  "Delivery Alert",
  "Payment Receipt",
  "Invoice Ready",
  "Payment Reminder",
  "Monthly Statement",
];

export default function SmsUsagePage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [dateRange, setDateRange] = useState("7d");
  const [channelFilter, setChannelFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [retryingId, setRetryingId] = useState(null);
  const [bulkRetrying, setBulkRetrying] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);
  const [copiedId, setCopiedId] = useState(false);
  const [logs, setLogs] = useState(SAMPLE_DISPATCH_LOGS);

  useEffect(() => {
    document.title = "SMS & WhatsApp Usage | JalVyapar";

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
      "Track SMS and WhatsApp message usage, delivery rates, failed logs, and credit consumption in JalVyapar."
    );
    setMeta("robots", "noindex, nofollow");

    return () => {
      document.title = "JalVyapar";
    };
  }, []);

  const filteredLogs = useMemo(() => {
    return logs.filter((item) => {
      const matchesChannel =
        channelFilter === "all" ||
        item.channel.toLowerCase() === channelFilter;
      const matchesStatus =
        statusFilter === "all" || item.status.toLowerCase() === statusFilter;
      const matchesCategory =
        categoryFilter === "All" || item.category === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.customer.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);

      return (
        matchesChannel && matchesStatus && matchesCategory && matchesSearch
      );
    });
  }, [logs, channelFilter, statusFilter, categoryFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = logs.length;
    const delivered = logs.filter(
      (l) => l.status === "Delivered" || l.status === "Read"
    ).length;
    const failed = logs.filter((l) => l.status === "Failed").length;
    const whatsappCount = logs.filter((l) => l.channel === "WhatsApp").length;
    const smsCount = logs.filter((l) => l.channel === "SMS").length;
    const deliveryRate = total > 0 ? Math.round((delivered / total) * 100) : 0;

    return {
      total,
      delivered,
      failed,
      whatsappCount,
      smsCount,
      deliveryRate,
    };
  }, [logs]);

  const handleRetry = (id) => {
    setRetryingId(id);
    setTimeout(() => {
      setLogs((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: "Delivered",
                credits: 1,
                gatewayRef: `RETRY-OK-${Math.floor(100000 + Math.random() * 900000)}`,
              }
            : item
        )
      );
      setRetryingId(null);
    }, 600);
  };

  const handleRetryAllFailed = () => {
    if (stats.failed === 0) return;
    setBulkRetrying(true);
    setTimeout(() => {
      setLogs((prev) =>
        prev.map((item) =>
          item.status === "Failed"
            ? {
                ...item,
                status: "Delivered",
                credits: 1,
                gatewayRef: `BULK-OK-${Math.floor(100000 + Math.random() * 900000)}`,
              }
            : item
        )
      );
      setBulkRetrying(false);
    }, 800);
  };

  const handleCopyPayload = (text) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  const handleExportCsv = () => {
    const headers = [
      "Message ID",
      "Customer",
      "Phone",
      "Channel",
      "Category",
      "Status",
      "Credits",
      "Timestamp",
    ];
    const rows = filteredLogs.map((l) => [
      l.id,
      `"${l.customer}"`,
      `"${l.phone}"`,
      l.channel,
      `"${l.category}"`,
      l.status,
      l.credits,
      `"${l.timestamp}"`,
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `amrit-jal-sms-usage-${dateRange}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const maxDailyTotal = Math.max(
    ...DAILY_TREND.map((d) => d.whatsapp + d.sms)
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-3 sm:p-5 lg:p-6">
      <div className="mx-auto max-w-[1460px] space-y-5">
        {/* Shared Workspace Header & Tab Switcher */}
        <SmsTabs
          activeTab="usage"
          badgeText="SANDBOX PREVIEW"
          badgeTone="amber"
          onChange={(tab) => {
            if (tab === "settings") {
              window.location.href = "/sms";
            }
          }}
        />

        {/* Gateway Integration Notice Banner */}
        <SmsWarning type="warning" title="Gateway Webhook Logging Pending">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <span>
              Provider integration aur usage logging connect hone ke baad live
              sent messages, failed messages aur total usage yahan dikhega.
            </span>
            <a
              href="/sms"
              className="inline-flex shrink-0 items-center gap-1 font-bold text-amber-950 underline decoration-amber-400 underline-offset-4 hover:text-indigo-700"
            >
              Configure Customers
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </SmsWarning>

        {/* 4-Card KPI Strip */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Total Dispatched
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-50 text-[#4F46E5]">
                <Send className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {stats.total}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Delivered Rate
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {stats.deliveryRate}%
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Failed / Undelivered
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-50 text-amber-500">
                <AlertTriangle className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {stats.failed}
            </p>
          </div>

          {/* Signature Dark #0F1423 Accent Card */}
          <div className="rounded-2xl bg-[#0F1423] p-4 text-white shadow-md sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Remaining Credits
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-emerald-400">
                <Wallet className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">
              4,820{" "}
              <span className="text-xs font-medium text-emerald-400">{amritStaticT("active")}</span>
            </p>
          </div>
        </div>

        {/* Analytics Row: Dark 7-Day Volume Chart + Channel Distribution */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left 7 Cols: Dark #0F1423 Daily Volume Chart */}
          <div className="flex flex-col justify-between rounded-2xl bg-[#0F1423] p-5 text-white shadow-md lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-emerald-400" />
                  <h2 className="text-sm font-bold text-white">{amritStaticT("7-Day Dispatch Velocity")}</h2>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  Daily WhatsApp Business vs. SMS message volume
                </p>
              </div>

              <div className="flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />{amritStaticT("WhatsApp")}</span>
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full bg-indigo-400" />
                  SMS
                </span>
              </div>
            </div>

            {/* Bar Chart */}
            <div className="mt-6 grid grid-cols-7 items-end gap-2.5 pt-2 sm:gap-4">
              {DAILY_TREND.map((item) => {
                const totalDay = item.whatsapp + item.sms;
                const waHeight = Math.round(
                  (item.whatsapp / maxDailyTotal) * 110
                );
                const smsHeight = Math.round((item.sms / maxDailyTotal) * 110);

                return (
                  <div
                    key={item.day}
                    className="group flex flex-col items-center gap-2"
                  >
                    <span className="text-[10px] font-bold text-slate-400 transition group-hover:text-white">
                      {totalDay}
                    </span>
                    <div className="flex w-full max-w-[34px] flex-col justify-end overflow-hidden rounded-xl bg-white/5 p-0.5">
                      <div
                        style={{ height: `${smsHeight}px` }}
                        className="w-full rounded-t-lg bg-indigo-400/90 transition-all"
                        title={`SMS: ${item.sms}`}
                      />
                      <div
                        style={{ height: `${waHeight}px` }}
                        className="mt-0.5 w-full rounded-b-lg bg-emerald-400 transition-all"
                        title={`WhatsApp: ${item.whatsapp}`}
                      />
                    </div>
                    <span
                      className={`text-[11px] font-semibold ${
                        item.day === "Today"
                          ? "text-emerald-400"
                          : "text-slate-400"
                      }`}
                    >
                      {item.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right 5 Cols: Channel Share & Date Range */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{amritStaticT("Channel Share")}</h2>
                  <p className="text-xs text-slate-500">
                    Gateway split across active logs
                  </p>
                </div>

                <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs">
                  {[
                    { id: "today", label: "Today" },
                    { id: "7d", label: "7D" },
                    { id: "30d", label: "30D" },
                  ].map((range) => (
                    <button
                      key={range.id}
                      type="button"
                      onClick={() => setDateRange(range.id)}
                      className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                        dateRange === range.id
                          ? "bg-white text-[#4F46E5] shadow-xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {amritStaticT(range.label)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 space-y-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                    <span className="flex items-center gap-2 text-slate-700">
                      <MessageSquare className="h-4 w-4 text-emerald-600" />
                      WhatsApp Business API
                    </span>
                    <span className="text-slate-900">
                      {stats.whatsappCount} msgs (
                      {stats.total
                        ? Math.round((stats.whatsappCount / stats.total) * 100)
                        : 0}
                      %)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{
                        width: `${
                          stats.total
                            ? (stats.whatsappCount / stats.total) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                    <span className="flex items-center gap-2 text-slate-700">
                      <Smartphone className="h-4 w-4 text-[#4F46E5]" />
                      Transactional SMS (DLT)
                    </span>
                    <span className="text-slate-900">
                      {stats.smsCount} msgs (
                      {stats.total
                        ? Math.round((stats.smsCount / stats.total) * 100)
                        : 0}
                      %)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#4F46E5] transition-all"
                      style={{
                        width: `${
                          stats.total ? (stats.smsCount / stats.total) * 100 : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5 text-xs text-slate-600">
              <span>Avg. Delivery Speed</span>
              <strong className="font-bold text-emerald-700">1.8 sec</strong>
            </div>
          </div>
        </div>

        {/* Search, Filter, Bulk Retry & Export Toolbar */}
        <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={amritStaticT("Search customer, phone number, message ID, or alert type...")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pr-4 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={channelFilter}
                onChange={(e) => setChannelFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 focus:border-[#4F46E5] focus:outline-none"
              >
                <option value="all">All Channels</option>
                <option value="whatsapp">{amritStaticT("WhatsApp")}</option>
                <option value="sms">SMS</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 focus:border-[#4F46E5] focus:outline-none"
              >
                <option value="all">{amritStaticT("All Statuses")}</option>
                <option value="delivered">{amritStaticT("Delivered")}</option>
                <option value="read">{amritStaticT("Read")}</option>
                <option value="failed">{amritStaticT("Failed")}</option>
              </select>

              {stats.failed > 0 && (
                <button
                  type="button"
                  disabled={bulkRetrying}
                  onClick={handleRetryAllFailed}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50 sm:text-sm"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${bulkRetrying ? "animate-spin" : ""}`}
                  />
                  {bulkRetrying
                    ? amritStaticT("Retrying...")
                    : `Retry Failed (${stats.failed})`}
                </button>
              )}

              {(channelFilter !== "all" ||
                statusFilter !== "all" ||
                categoryFilter !== "All" ||
                searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setChannelFilter("all");
                    setStatusFilter("all");
                    setCategoryFilter("All");
                    setSearchQuery("");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  <RotateCcw className="h-4 w-4" />{amritStaticT("Clear")}</button>
              )}

              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F1423] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                <Download className="h-4 w-4 text-emerald-400" />{amritStaticT("Export CSV")}</button>
            </div>
          </div>

          {/* Category Quick Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto border-t border-slate-100 pt-3">
            {CATEGORY_PILLS.map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-[#4F46E5] text-white shadow-2xs"
                      : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Message Dispatch Ledger Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              Message Dispatch Logs ({filteredLogs.length})
            </span>
            <span className="flex items-center gap-1.5 text-xs text-slate-400">
              <Calendar className="h-3.5 w-3.5" />
              IST (Asia/Kolkata)
            </span>
          </div>

          {filteredLogs.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-bold text-slate-800">
                No matching dispatch logs
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Adjust your channel, status, or search filters to view
                messages.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  <tr>
                    <th className="px-5 py-3.5">ID</th>
                    <th className="px-5 py-3.5">{amritStaticT("Customer")}</th>
                    <th className="px-5 py-3.5">{amritStaticT("Channel")}</th>
                    <th className="px-5 py-3.5">{amritStaticT("Message Summary")}</th>
                    <th className="px-5 py-3.5">{amritStaticT("Status")}</th>
                    <th className="px-5 py-3.5">{amritStaticT("Sent At")}</th>
                    <th className="px-5 py-3.5 text-right">{amritStaticT("Actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLogs.map((log) => (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedLog(log)}
                      className="cursor-pointer transition hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-500">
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
                              : "bg-indigo-50 text-[#4F46E5]"
                          }`}
                        >
                          {log.channel}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-xs font-bold text-slate-800">
                          {log.category}
                        </p>
                        <p className="mt-0.5 max-w-xs truncate text-xs text-slate-500">
                          {log.summary}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            log.status === "Failed"
                              ? "bg-rose-50 text-rose-700"
                              : log.status === "Read"
                              ? "bg-indigo-50 text-[#4F46E5]"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs whitespace-nowrap text-slate-500">
                        {log.timestamp}
                      </td>
                      <td
                        className="px-5 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          {log.status === "Failed" ? (
                            <button
                              type="button"
                              disabled={retryingId === log.id}
                              onClick={() => handleRetry(log.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                            >
                              <RefreshCw
                                className={`h-3 w-3 ${
                                  retryingId === log.id ? "animate-spin" : ""
                                }`}
                              />
                              {retryingId === log.id ? amritStaticT("Sending...") : amritStaticT("Retry")}
                            </button>
                          ) : (
                            <span className="px-1.5 text-xs font-medium text-slate-400">
                              {log.credits} cr
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => setSelectedLog(log)}
                            title={amritStaticT("Inspect Message Payload")}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* MESSAGE PAYLOAD INSPECTOR MODAL */}
      {selectedLog && (
        <div
          onClick={() => setSelectedLog(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Dark Header */}
            <div className="flex items-center justify-between bg-[#0F1423] px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-indigo-400">
                  <FileText className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                    Dispatch Receipt • {selectedLog.id}
                  </p>
                  <h3 className="text-sm font-bold text-white">
                    {selectedLog.customer} ({selectedLog.phone})
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="rounded-xl bg-white/10 p-1.5 text-slate-300 transition hover:bg-white/20 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {/* Metadata Grid */}
              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <span className="text-slate-400">{amritStaticT("Channel")}</span>
                  <p className="mt-0.5 font-bold text-slate-900">
                    {selectedLog.channel}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <span className="text-slate-400">{amritStaticT("Status")}</span>
                  <p
                    className={`mt-0.5 font-bold ${
                      selectedLog.status === "Failed"
                        ? "text-rose-600"
                        : "text-emerald-600"
                    }`}
                  >
                    {selectedLog.status}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <span className="text-slate-400">Credits Used</span>
                  <p className="mt-0.5 font-bold text-slate-900">
                    {selectedLog.credits} credit
                  </p>
                </div>
              </div>

              {/* Full Dispatched Message */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                    Sent Message Body
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyPayload(selectedLog.fullMessage)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] hover:underline"
                  >
                    {copiedId ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />{amritStaticT("Copied")}</>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />{amritStaticT("Copy Text")}</>
                    )}
                  </button>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs leading-relaxed text-slate-800 sm:text-sm">
                  {selectedLog.fullMessage}
                </div>
              </div>

              {/* Gateway Reference */}
              <div className="rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">
                  Gateway Ref ID:
                </span>{" "}
                <span className="font-mono">{selectedLog.gatewayRef}</span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3.5">
              <span className="text-xs text-slate-400">
                {selectedLog.timestamp}
              </span>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-bold text-white transition hover:bg-indigo-700"
              >{amritStaticT("Done")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
