import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Wallet,
  Package,
  Send,
  Users,
  AlertCircle,
  LoaderCircle,
  MessageCircle,
  CheckCircle2,
  X,
  History,
} from "lucide-react";

import whatsappService, { buildWhatsAppUrl } from "../services/whatsappService";
import {
  DEFAULT_WHATSAPP_TEMPLATES,
  renderWhatsAppMessage,
} from "../utils/whatsappTemplates";
import CustomerMessageRow from "../components/CustomerMessageRow";
import TemplatePreviewCard from "../components/TemplatePreviewCard";

const AUDIENCE_TABS = [
  {
    key: "payment_due",
    label: "Payment Due",
    defaultTemplate: "payment_reminder_hinglish",
  },
  {
    key: "due_jars",
    label: "Due Jars",
    defaultTemplate: "due_jars_hinglish",
  },
  {
    key: "today_delivery",
    label: "Today's Delivery",
    defaultTemplate: "delivery_receipt_hinglish",
  },
  {
    key: "all",
    label: "All Customers",
    defaultTemplate: "general_notice_hinglish",
  },
];

const formatCurrency = (val) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(val || 0));

export default function WhatsAppCenterPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [customers, setCustomers] = useState([]);
  const [todayLogs, setTodayLogs] = useState([]);
  const [businessName, setBusinessName] = useState("Amrit Jal");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [activeTab, setActiveTab] = useState("payment_due");
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("all");
  const [hideSentToday, setHideSentToday] = useState(false);

  const [selectedTemplateId, setSelectedTemplateId] = useState(
    DEFAULT_WHATSAPP_TEMPLATES[0].id
  );
  const [templateBody, setTemplateBody] = useState(
    DEFAULT_WHATSAPP_TEMPLATES[0].body
  );
  const [previewCustomerId, setPreviewCustomerId] = useState("");
  const [copiedCustomerId, setCopiedCustomerId] = useState("");

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [business, summary] = await Promise.all([
        whatsappService.getBusinessProfile(),
        whatsappService.getAudienceSummary(),
      ]);

      setBusinessName(business?.name || "Amrit Jal");
      setCustomers(summary.customers || []);
      setTodayLogs(summary.todayLogs || []);
    } catch (err) {
      setError(err?.message || "Unable to load WhatsApp Center data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const prev = document.title;
    document.title = "WhatsApp Center | Amrit Jal";
    return () => {
      document.title = prev;
    };
  }, []);

  // Switch preset template automatically when switching audience tabs
  const handleTabChange = (tabKey) => {
    setActiveTab(tabKey);
    const tabMeta = AUDIENCE_TABS.find((t) => t.key === tabKey);
    if (tabMeta?.defaultTemplate) {
      const preset = DEFAULT_WHATSAPP_TEMPLATES.find(
        (tpl) => tpl.id === tabMeta.defaultTemplate
      );
      if (preset) {
        setSelectedTemplateId(preset.id);
        setTemplateBody(preset.body);
      }
    }
  };

  const handleTemplateSelect = (templateId) => {
    setSelectedTemplateId(templateId);
    const preset = DEFAULT_WHATSAPP_TEMPLATES.find((t) => t.id === templateId);
    if (preset) {
      setTemplateBody(preset.body);
    }
  };

  // KPI metrics
  const kpis = useMemo(() => {
    const dueCustomers = customers.filter((c) => c.dueAmount > 0);
    const totalDueAmount = dueCustomers.reduce(
      (sum, c) => sum + c.dueAmount,
      0
    );

    const jarCustomers = customers.filter((c) => c.dueJars > 0);
    const totalDueJars = jarCustomers.reduce((sum, c) => sum + c.dueJars, 0);

    const todayDeliveryCustomers = customers.filter((c) =>
      Boolean(c.todayDelivery)
    );

    return {
      dueCustomersCount: dueCustomers.length,
      totalDueAmount,
      jarCustomersCount: jarCustomers.length,
      totalDueJars,
      todayDeliveryCount: todayDeliveryCustomers.length,
      sentTodayCount: todayLogs.length,
    };
  }, [customers, todayLogs]);

  const groups = useMemo(() => {
    const map = new Map();
    customers.forEach((c) => {
      if (c.groupId) map.set(c.groupId, c.groupName || "Group");
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();

    return customers
      .filter((c) => {
        if (activeTab === "payment_due" && c.dueAmount <= 0) return false;
        if (activeTab === "due_jars" && c.dueJars <= 0) return false;
        if (activeTab === "today_delivery" && !c.todayDelivery) return false;

        if (hideSentToday && c.sentTodayCount > 0) return false;

        if (
          groupFilter !== "all" &&
          String(c.groupId) !== String(groupFilter)
        ) {
          return false;
        }

        if (!q) return true;
        return (
          String(c.name || "").toLowerCase().includes(q) ||
          String(c.phone || "").toLowerCase().includes(q) ||
          String(c.code || "").toLowerCase().includes(q) ||
          String(c.area || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (activeTab === "payment_due") return b.dueAmount - a.dueAmount;
        if (activeTab === "due_jars") return b.dueJars - a.dueJars;
        return String(a.name || "").localeCompare(String(b.name || ""));
      });
  }, [customers, activeTab, hideSentToday, groupFilter, search]);

  const previewCustomer = useMemo(() => {
    if (!filteredCustomers.length) return customers[0] || null;
    return (
      filteredCustomers.find(
        (c) => String(c.id) === String(previewCustomerId)
      ) || filteredCustomers[0]
    );
  }, [filteredCustomers, customers, previewCustomerId]);

  const handleCopyMessage = async (customer) => {
    const text = renderWhatsAppMessage(templateBody, customer, businessName);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCustomerId(customer.id);
      setTimeout(() => setCopiedCustomerId(""), 2000);
    } catch {
      setToast("Unable to copy message to clipboard.");
    }
  };

  const handleSendWhatsApp = async (customer) => {
    if (!customer?.hasValidPhone) return;

    const finalMessage = renderWhatsAppMessage(
      templateBody,
      customer,
      businessName
    );
    const waUrl = buildWhatsAppUrl(customer.whatsappPhone, finalMessage);

    window.open(waUrl, "_blank", "noopener,noreferrer");

    try {
      const logEntry = await whatsappService.logMessageSent({
        customerId: customer.id,
        phone: customer.whatsappPhone,
        templateKey: selectedTemplateId,
        messageText: finalMessage,
      });

      setTodayLogs((prev) => [logEntry, ...prev]);
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === customer.id
            ? {
                ...c,
                sentTodayCount: c.sentTodayCount + 1,
                lastSentToday: logEntry,
              }
            : c
        )
      );
      setToast(`WhatsApp opened & logged for ${customer.name}.`);
    } catch {
      // Even if logging table isn't migrated yet, WhatsApp already opened cleanly
      setToast(`WhatsApp opened for ${customer.name}.`);
    }
  };

  const getTabCount = (key) => {
    if (key === "payment_due") return kpis.dueCustomersCount;
    if (key === "due_jars") return kpis.jarCustomersCount;
    if (key === "today_delivery") return kpis.todayDeliveryCount;
    return customers.length;
  };

  return (
    <div className="min-h-screen bg-[#faf8f5] text-slate-900">
      <div className="mx-auto w-full max-w-[1380px] space-y-4 px-3 pb-16 pt-3.5 sm:px-6 sm:pt-5">
        {/* Toast / Error Banners */}
        {toast && (
          <div
            role="status"
            className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-xs font-semibold text-emerald-800"
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 size={15} className="text-emerald-600" />
              {toast}
            </span>
            <button type="button" onClick={() => setToast("")} aria-label={amritStaticT("Dismiss")}>
              <X size={14} />
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-800"
          >
            <span className="flex items-center gap-2">
              <AlertCircle size={15} className="text-rose-600" />
              {error}
            </span>
            <button type="button" onClick={() => setError("")} aria-label={amritStaticT("Dismiss")}>
              <X size={14} />
            </button>
          </div>
        )}

        {/* KPI Cards Row (Same Ledger/Expenses 3-Card Design with Dark Highlight Card) */}
        <section data-aj-mobile-summary className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
          {/* Payment Due Customers */}
          <article className="flex items-start justify-between rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Payment Due
              </p>
              <p className="mt-1.5 truncate text-lg font-extrabold tabular-nums text-rose-600 sm:text-2xl">
                {loading ? "—" : formatCurrency(kpis.totalDueAmount)}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                {kpis.dueCustomersCount} customers pending
              </p>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
              <Wallet size={16} />
            </span>
          </article>

          {/* Pending Due Jars */}
          <article className="flex items-start justify-between rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Pending Due Jars
              </p>
              <p className="mt-1.5 truncate text-lg font-extrabold tabular-nums text-slate-900 sm:text-2xl">
                {loading ? "—" : `${kpis.totalDueJars} Jars`}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Held by {kpis.jarCustomersCount}{" " + amritStaticT("customers")}</p>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Package size={16} />
            </span>
          </article>

          {/* Dark Highlight Card: Sent Today */}
          <article className="col-span-2 flex items-start justify-between rounded-2xl bg-[#161822] p-3.5 text-white shadow-sm sm:col-span-1 sm:p-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Sent Today
              </p>
              <p className="mt-1.5 truncate text-lg font-extrabold tabular-nums text-emerald-400 sm:text-2xl">
                {loading ? "—" : `${kpis.sentTodayCount} Messages`}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Click-to-Chat Engine Ready
              </p>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <MessageCircle size={16} />
            </span>
          </article>
        </section>

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* LEFT PANEL: Audience Tabs, Search & Customer Queue (7 cols) */}
          <div className="space-y-3.5 lg:col-span-7">
            {/* Audience Filter & Search Card */}
            <section data-aj-mobile-toolbar className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs sm:p-3.5">
              {/* Audience Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {AUDIENCE_TABS.map((tab) => {
                  const active = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => handleTabChange(tab.key)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "bg-indigo-600 text-white shadow-2xs"
                          : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] tabular-nums ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {getTabCount(tab.key)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Search + Group + Hide Sent Filter */}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <div className="relative min-w-[200px] flex-1">
                  <Search
                    size={15}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={amritStaticT("Search customer name, phone, code, area...")}
                    className="h-9 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 pl-9 pr-3 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white"
                  />
                </div>

                {groups.length > 0 && (
                  <div className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2.5">
                    <Users size={13} className="text-indigo-600" />
                    <select
                      value={groupFilter}
                      onChange={(e) => setGroupFilter(e.target.value)}
                      className="bg-transparent text-xs font-semibold text-slate-700 outline-none"
                    >
                      <option value="all">{amritStaticT("All Groups")}</option>
                      {groups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200/90 bg-[#faf8f5] px-3 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={hideSentToday}
                    onChange={(e) => setHideSentToday(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Hide Sent Today</span>
                </label>
              </div>
            </section>

            {/* Customer Action Queue Card */}
            <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900">{amritStaticT("Customer Queue")}</h2>
                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-600">
                    {filteredCustomers.length}
                  </span>
                </div>

                <span className="text-[11px] text-slate-400">
                  Click any row to preview message
                </span>
              </div>

              {loading ? (
                <div className="flex items-center justify-center gap-2 py-14 text-xs font-semibold text-slate-500">
                  <LoaderCircle
                    size={17}
                    className="animate-spin text-indigo-600"
                  />
                  <span>{amritStaticT("Loading customer queue...")}</span>
                </div>
              ) : filteredCustomers.length === 0 ? (
                <div className="px-4 py-12 text-center">
                  <Send size={26} className="mx-auto mb-2 text-slate-300" />
                  <p className="text-xs font-bold text-slate-800">
                    No customers in this queue
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Switch tabs above or clear your search/group filters.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[620px] overflow-y-auto">
                  {filteredCustomers.map((customer) => (
                    <CustomerMessageRow
                      key={customer.id}
                      customer={customer}
                      isSelectedPreview={
                        String(previewCustomer?.id) === String(customer.id)
                      }
                      isCopied={
                        String(copiedCustomerId) === String(customer.id)
                      }
                      onSelectPreview={(c) => setPreviewCustomerId(c.id)}
                      onCopyMessage={handleCopyMessage}
                      onSendWhatsApp={handleSendWhatsApp}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* RIGHT PANEL: Template Editor & Live WhatsApp Preview (5 cols) */}
          <div className="space-y-3.5 lg:col-span-5">
            <TemplatePreviewCard
              selectedTemplateId={selectedTemplateId}
              onSelectTemplate={handleTemplateSelect}
              templateBody={templateBody}
              onChangeBody={setTemplateBody}
              previewCustomer={previewCustomer}
              businessName={businessName}
            />

            {/* Recent Sent Activity Card */}
            {todayLogs.length > 0 && (
              <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <History size={15} className="text-emerald-600" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Sent Today Log")}</h3>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    {todayLogs.length}
                  </span>
                </div>

                <div className="mt-2.5 max-h-44 divide-y divide-slate-100 overflow-y-auto">
                  {todayLogs.slice(0, 10).map((log) => {
                    const cust = customers.find(
                      (c) => String(c.id) === String(log.customer_id)
                    );
                    return (
                      <div
                        key={log.id}
                        className="flex items-center justify-between gap-2 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-bold text-slate-800">
                            {cust?.name || log.phone}
                          </p>
                          <p className="truncate text-[10px] text-slate-400">
                            {log.template_key}
                          </p>
                        </div>
                        <span className="shrink-0 text-[10px] font-semibold text-slate-500 tabular-nums">
                          {new Date(log.sent_at).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
