import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Activity,
  Search,
  RefreshCw,
  PlusCircle,
  Pencil,
  Trash2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  X,
  ShieldCheck,
  Building2,
  CreditCard,
  Settings,
  AlertCircle,
  SlidersHorizontal,
  Copy,
  Check,
  Clock,
  Hash,
  Sparkles,
  FileCode2,
  Layers,
} from "lucide-react";

import { adminActivityService } from "../services/adminActivityService";

const TABLE_LABELS = {
  businesses: "Businesses",
  business_subscriptions: "Subscriptions",
  platform_subscription_payments: "Subscription Payments",
  business_subscription_renewals: "Renewals",
  business_access_controls: "Business Access",
  subscription_plans: "Subscription Plans",
};

const TABLE_ICONS = {
  businesses: Building2,
  business_subscriptions: CreditCard,
  platform_subscription_payments: CreditCard,
  business_subscription_renewals: RefreshCw,
  business_access_controls: ShieldCheck,
  subscription_plans: Settings,
};

const ACTION_CONFIG = {
  INSERT: {
    label: "Created",
    pill: "bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/30",
    icon: PlusCircle,
  },
  UPDATE: {
    label: "Updated",
    pill: "bg-teal-500/15 text-teal-700 ring-1 ring-teal-500/30",
    icon: Pencil,
  },
  DELETE: {
    label: "Deleted",
    pill: "bg-rose-500/15 text-rose-700 ring-1 ring-rose-500/30",
    icon: Trash2,
  },
};

const SECRET_KEY_PATTERN =
  /password|secret|token|authorization|api[_-]?key|access[_-]?key|private[_-]?key|refresh[_-]?token/i;

function redactSensitiveData(value) {
  if (Array.isArray(value)) {
    return value.map(redactSensitiveData);
  }

  if (!value || typeof value !== "object") {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      SECRET_KEY_PATTERN.test(key)
        ? "[REDACTED]"
        : redactSensitiveData(item),
    ])
  );
}

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const formatCompactDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const prettyJson = (value) => {
  if (!value) return "No data available";
  return JSON.stringify(redactSensitiveData(value), null, 2);
};

function getChangedKeys(oldData, newData) {
  if (
    !oldData ||
    !newData ||
    typeof oldData !== "object" ||
    typeof newData !== "object"
  ) {
    return [];
  }
  const keys = new Set([...Object.keys(oldData), ...Object.keys(newData)]);
  return [...keys].filter(
    (key) => JSON.stringify(oldData[key]) !== JSON.stringify(newData[key])
  );
}

// ======================================
// ANIMATED COUNT-UP HOOK
// ======================================

function useAnimatedCount(target, loading, duration = 550) {
  const isNumeric = typeof target === "number" && !Number.isNaN(target);
  const [display, setDisplay] = useState(isNumeric ? 0 : target);

  useEffect(() => {
    if (loading || !isNumeric) {
      setDisplay(target);
      return undefined;
    }

    let frameId;
    const startTime = performance.now();

    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target, loading, isNumeric, duration]);

  return display;
}

// ======================================
// TELEMETRY METRIC CELL (OBSIDIAN BAR)
// ======================================

function TelemetryCell({
  label,
  value,
  icon: Icon,
  loading,
  active,
  accent = "emerald",
  onClick,
}) {
  const count = useAnimatedCount(value, loading);
  const isNumber = typeof value === "number" && !Number.isNaN(value);

  const badgeColors = {
    emerald: "bg-emerald-500/20 text-emerald-300",
    teal: "bg-teal-500/20 text-teal-300",
    violet: "bg-violet-500/20 text-violet-300",
    rose: "bg-rose-500/20 text-rose-300",
    amber: "bg-amber-500/20 text-amber-300",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-all duration-200 active:scale-[0.98] ${
        active
          ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-slate-950 shadow-sm shadow-emerald-500/25"
          : "bg-white/[0.06] text-white hover:bg-white/[0.11]"
      }`}
    >
      <div className="min-w-0">
        <p
          className={`truncate font-mono text-[10px] font-bold uppercase tracking-wider ${
            active ? "text-slate-900" : "text-slate-400"
          }`}
        >
          {label}
        </p>

        {loading ? (
          <div className="mt-1 h-5 w-12 animate-pulse rounded bg-white/10" />
        ) : (
          <p className="mt-0.5 font-mono text-base font-bold tracking-tight sm:text-lg">
            {isNumber ? count.toLocaleString("en-IN") : "—"}
          </p>
        )}
      </div>

      <div
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-105 ${
          active ? "bg-slate-950/15 text-slate-950" : badgeColors[accent]
        }`}
      >
        <Icon size={14} strokeWidth={2.2} />
      </div>
    </button>
  );
}

function ActionBadge({ action }) {
  const cfg = ACTION_CONFIG[action] || {
    label: action,
    pill: "bg-slate-100 text-slate-600 ring-1 ring-slate-200/80",
    icon: Activity,
  };
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${cfg.pill}`}
    >
      <Icon size={10} strokeWidth={2.4} />
      <span>{cfg.label}</span>
    </span>
  );
}

function CopyChip({ label, value }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-2.5 py-2">
      <div className="min-w-0">
        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
          {label}
        </p>
        <p className="mt-0.5 truncate font-mono text-[11px] font-semibold text-slate-800">
          {value || "—"}
        </p>
      </div>

      {value && (
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${label}`}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600 active:scale-95"
        >
          {copied ? (
            <Check size={12} className="text-emerald-600" />
          ) : (
            <Copy size={12} />
          )}
        </button>
      )}
    </div>
  );
}

// ======================================
// INSPECTOR PANEL CONTENT (SHARED DESKTOP & MOBILE)
// ======================================

function LogInspectorContent({ log, onClose }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [jsonTab, setJsonTab] = useState(
    log?.action === "DELETE" ? "old" : "new"
  );
  const [copiedJson, setCopiedJson] = useState(false);

  useEffect(() => {
    if (log) {
      setJsonTab(log.action === "DELETE" ? "old" : "new");
    }
  }, [log?.id, log?.action]);

  const changedKeys = useMemo(
    () => (log ? getChangedKeys(log.old_data, log.new_data) : []),
    [log]
  );

  if (!log) return null;

  const activeData = jsonTab === "new" ? log.new_data : log.old_data;
  const formattedJson = prettyJson(activeData);

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(formattedJson);
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1500);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* OBSIDIAN INSPECTOR HEADER */}
      <div className="flex items-start justify-between gap-2.5 border-b border-slate-800 bg-[#090D16] px-4 py-3 text-white">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold tracking-tight sm:text-sm">
              {TABLE_LABELS[log.table_name] || log.table_name}
            </span>
            <ActionBadge action={log.action} />
          </div>
          <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400">
            Log ID: {log.id}
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={amritStaticT("Close inspector")}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* BODY */}
      <div className="flex-1 space-y-3 overflow-y-auto p-3.5 sm:p-4">
        {/* MODIFIED KEYS */}
        {changedKeys.length > 0 && (
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-2.5">
            <p className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              <Sparkles size={11} />
              Changed Fields ({changedKeys.length})
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {changedKeys.map((key) => (
                <span
                  key={key}
                  className="rounded-md bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80"
                >
                  {key}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* METADATA GRID */}
        <div className="grid grid-cols-2 gap-2">
          <CopyChip label="Timestamp (IST)" value={formatDate(log.created_at)} />
          <CopyChip label="Record ID" value={log.record_id} />
          <CopyChip label="Admin ID" value={log.admin_id} />
          <CopyChip label="Business ID" value={log.business_id} />
        </div>

        {/* PAYLOAD VIEWER WITH SEGMENTED TABS */}
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#090D16]">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-2.5 py-2">
            <div className="flex items-center gap-1 rounded-lg bg-white/5 p-0.5">
              <button
                type="button"
                onClick={() => setJsonTab("new")}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                  jsonTab === "new"
                    ? "bg-emerald-500 text-slate-950 font-bold shadow-2xs"
                    : "text-slate-400 hover:text-white"
                }`}
              >{amritStaticT("New Data")}</button>
              <button
                type="button"
                onClick={() => setJsonTab("old")}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                  jsonTab === "old"
                    ? "bg-emerald-500 text-slate-950 font-bold shadow-2xs"
                    : "text-slate-400 hover:text-white"
                }`}
              >{amritStaticT("Previous Data")}</button>
            </div>

            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-[10px] font-semibold text-slate-200 transition hover:bg-white/15 active:scale-95"
            >
              {copiedJson ? (
                <>
                  <Check size={11} className="text-emerald-400" />
                  <span>{amritStaticT("Copied")}</span>
                </>
              ) : (
                <>
                  <Copy size={11} />
                  <span>{amritStaticT("Copy")}</span>
                </>
              )}
            </button>
          </div>

          <pre
            className={`max-h-72 overflow-auto whitespace-pre-wrap break-all p-3 font-mono text-[11px] leading-relaxed ${
              jsonTab === "new" ? "text-emerald-300" : "text-amber-300"
            }`}
          >
            {formattedJson}
          </pre>
        </div>
      </div>
    </div>
  );
}

// ======================================
// MAIN ACTIVITY LOGS PAGE
// ======================================

export default function AdminActivityLogs() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [logs, setLogs] = useState([]);

  const [summary, setSummary] = useState({
    total: 0,
    today: 0,
    inserts: 0,
    updates: 0,
    deletes: 0,
  });

  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [error, setError] = useState("");
  const [summaryError, setSummaryError] = useState("");

  const [selectedLog, setSelectedLog] = useState(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [actionFilter, setActionFilter] = useState("all");
  const [tableFilter, setTableFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [filtersExpanded, setFiltersExpanded] = useState(false);

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const requestIdRef = useRef(0);
  const tableOptions = useMemo(() => Object.entries(TABLE_LABELS), []);

  // SEO & Private Admin Indexing Guard
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Audit & Activity Logs | JalVyapar HQ";

    let robotsMeta = document.querySelector('meta[name="robots"]');
    const existed = Boolean(robotsMeta);
    if (!robotsMeta) {
      robotsMeta = document.createElement("meta");
      robotsMeta.setAttribute("name", "robots");
      document.head.appendChild(robotsMeta);
    }
    const prevContent = robotsMeta.getAttribute("content");
    robotsMeta.setAttribute(
      "content",
      "noindex, nofollow, noarchive, nosnippet"
    );

    return () => {
      document.title = prevTitle;
      if (existed) {
        if (prevContent !== null) robotsMeta.setAttribute("content", prevContent);
        else robotsMeta.removeAttribute("content");
      } else {
        robotsMeta.remove();
      }
    };
  }, []);

  // Debounce search
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [search]);

  // Reset page on filter change
  useEffect(() => {
    setPage(1);
  }, [actionFilter, tableFilter, startDate, endDate]);

  const loadLogs = useCallback(
    async (silent = false) => {
      const requestId = ++requestIdRef.current;

      try {
        if (!silent) setLoading(true);
        setError("");

        const result = await adminActivityService.getLogs({
          page,
          search: debouncedSearch,
          action: actionFilter,
          tableName: tableFilter,
          startDate,
          endDate,
        });

        if (requestId !== requestIdRef.current) return;

        setLogs(result.logs);
        setTotal(result.total);
        setTotalPages(result.totalPages);

        setSelectedLog((prev) => {
          if (!result.logs?.length) return null;
          if (prev && result.logs.some((item) => item.id === prev.id)) {
            return prev;
          }
          return result.logs[0];
        });

        if (result.totalPages > 0 && page > result.totalPages) {
          setPage(result.totalPages);
        }

        if (result.totalPages === 0 && page !== 1) {
          setPage(1);
        }
      } catch (err) {
        if (requestId !== requestIdRef.current) return;

        console.error("Activity logs error:", err);
        if (!silent) {
          setError(err.message || "Unable to load activity logs.");
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    },
    [page, debouncedSearch, actionFilter, tableFilter, startDate, endDate]
  );

  const loadSummary = useCallback(async (silent = false) => {
    try {
      if (!silent) setSummaryLoading(true);
      setSummaryError("");

      const result = await adminActivityService.getSummary();
      setSummary(result);
    } catch (err) {
      console.error("Activity summary error:", err);
      if (!silent) {
        setSummaryError(err.message || "Unable to load activity summary.");
      }
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs(false);
  }, [loadLogs]);

  useEffect(() => {
    loadSummary(false);
  }, [loadSummary]);

  // Silent 45s auto-sync (no manual refresh button needed)
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadLogs(true);
        loadSummary(true);
      }
    }, 45000);

    return () => window.clearInterval(interval);
  }, [loadLogs, loadSummary]);

  function handleSelectLog(log) {
    setSelectedLog(log);
    if (window.innerWidth < 1024) {
      requestAnimationFrame(() => setMobileSheetOpen(true));
    }
  }

  function closeMobileSheet() {
    setMobileSheetOpen(false);
  }

  useEffect(() => {
    if (!mobileSheetOpen) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeMobileSheet();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileSheetOpen]);

  const activeFilterCount = [
    actionFilter !== "all",
    tableFilter !== "all",
    Boolean(startDate),
    Boolean(endDate),
  ].filter(Boolean).length;

  const hasAnyFilter = Boolean(search) || activeFilterCount > 0;

  function clearFilters() {
    setSearch("");
    setDebouncedSearch("");
    setActionFilter("all");
    setTableFilter("all");
    setStartDate("");
    setEndDate("");
    setPage(1);
  }

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* OBSIDIAN (#090D16) COMPACT TELEMETRY RIBBON */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#090D16] p-3 text-white shadow-md sm:p-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-emerald-500/15 blur-2xl"
        />

        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              <Layers size={11} />
              <span>Audit Telemetry</span>
            </span>
            <span className="hidden text-xs text-slate-400 sm:inline">
              Tap any metric to filter stream
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
            <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-400" />
            <span>Auto-Sync</span>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          <TelemetryCell
            label="All Events"
            value={summary.total}
            icon={Activity}
            loading={summaryLoading}
            active={actionFilter === "all" && !startDate}
            accent="emerald"
            onClick={() => {
              setActionFilter("all");
              setStartDate("");
              setEndDate("");
            }}
          />

          <TelemetryCell
            label="Today (IST)"
            value={summary.today}
            icon={CalendarDays}
            loading={summaryLoading}
            active={Boolean(startDate && startDate === endDate)}
            accent="amber"
            onClick={() => {
              const todayStr = new Date().toLocaleDateString("en-CA", {
                timeZone: "Asia/Kolkata",
              });
              setStartDate(todayStr);
              setEndDate(todayStr);
            }}
          />

          <TelemetryCell
            label="Created"
            value={summary.inserts}
            icon={PlusCircle}
            loading={summaryLoading}
            active={actionFilter === "INSERT"}
            accent="emerald"
            onClick={() =>
              setActionFilter((prev) => (prev === "INSERT" ? "all" : "INSERT"))
            }
          />

          <TelemetryCell
            label="Updated"
            value={summary.updates}
            icon={Pencil}
            loading={summaryLoading}
            active={actionFilter === "UPDATE"}
            accent="teal"
            onClick={() =>
              setActionFilter((prev) => (prev === "UPDATE" ? "all" : "UPDATE"))
            }
          />

          <TelemetryCell
            label="Deleted"
            value={summary.deletes}
            icon={Trash2}
            loading={summaryLoading}
            active={actionFilter === "DELETE"}
            accent="rose"
            onClick={() =>
              setActionFilter((prev) => (prev === "DELETE" ? "all" : "DELETE"))
            }
          />
        </div>
      </section>

      {/* ALERTS */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {summaryError && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <span>{summaryError}</span>
        </div>
      )}

      {/* COMPACT SEARCH & FILTER BAR */}
      <div className="space-y-2.5 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={amritStaticT("Search admin ID, business ID, or record ID...")}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label={amritStaticT("Clear search")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:text-slate-600"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setFiltersExpanded((prev) => !prev)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition active:scale-95 ${
              filtersExpanded || activeFilterCount > 0
                ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300"
            }`}
          >
            <SlidersHorizontal size={14} />
            <span>{amritStaticT("Filters")}</span>
            {activeFilterCount > 0 && (
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* MODULE QUICK-CHIPS */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
          <button
            type="button"
            onClick={() => setTableFilter("all")}
            className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 ${
              tableFilter === "all"
                ? "bg-[#090D16] text-emerald-300"
                : "bg-slate-100 text-slate-600 hover:text-emerald-700"
            }`}
          >{amritStaticT("All Modules")}</button>

          {tableOptions.map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() =>
                setTableFilter((prev) => (prev === value ? "all" : value))
              }
              className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 ${
                tableFilter === value
                  ? "bg-emerald-500 text-slate-950 font-bold shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:text-emerald-700"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* COLLAPSIBLE DATE & ACTION CONTROLS */}
        {filtersExpanded && (
          <div className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-2.5 sm:grid-cols-3">
            <select
              value={actionFilter}
              onChange={(event) => setActionFilter(event.target.value)}
              aria-label={amritStaticT("Filter by action")}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
            >
              <option value="all">All Actions</option>
              <option value="INSERT">Created (INSERT)</option>
              <option value="UPDATE">Updated (UPDATE)</option>
              <option value="DELETE">Deleted (DELETE)</option>
            </select>

            <input
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(event) => setStartDate(event.target.value)}
              aria-label={amritStaticT("Start date")}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
            />

            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(event) => setEndDate(event.target.value)}
              aria-label={amritStaticT("End date")}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
            />
          </div>
        )}

        {hasAnyFilter && (
          <div className="flex items-center justify-between border-t border-slate-100 pt-2">
            <span className="text-[11px] text-slate-400">
              {total.toLocaleString("en-IN")} matching record(s)
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-emerald-600 transition hover:text-emerald-800"
            >{amritStaticT("Reset filters")}</button>
          </div>
        )}
      </div>

      {/* SPLIT WORKBENCH: LEFT EVENT FEED + RIGHT LIVE INSPECTOR */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT COLUMN: EVENT STREAM */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5 sm:px-4">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Event Feed")}</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                {total.toLocaleString("en-IN")}
              </span>
            </div>

            {totalPages > 0 && (
              <span className="font-mono text-[11px] font-medium text-slate-400">{amritStaticT("Page") + " "}{page}/{totalPages}
              </span>
            )}
          </div>

          {loading ? (
            <div className="divide-y divide-slate-100 p-3.5">
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <div
                  key={item}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 animate-pulse rounded-xl bg-slate-100" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-32 animate-pulse rounded bg-slate-100" />
                      <div className="h-3 w-44 animate-pulse rounded bg-slate-100" />
                    </div>
                  </div>
                  <div className="h-5 w-14 animate-pulse rounded-full bg-slate-100" />
                </div>
              ))}
            </div>
          ) : logs.length === 0 ? (
            <div className="px-4 py-14 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Activity size={20} />
              </div>
              <p className="mt-3 text-sm font-bold text-slate-800">
                No activity logs found
              </p>
              <p className="mx-auto mt-1 max-w-xs text-xs text-slate-500">
                Admin actions on monitored platform tables will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {logs.map((log) => {
                const ModuleIcon = TABLE_ICONS[log.table_name] || Settings;
                const isSelected = selectedLog?.id === log.id;
                const diffKeys = getChangedKeys(log.old_data, log.new_data);

                return (
                  <button
                    key={log.id}
                    type="button"
                    onClick={() => handleSelectLog(log)}
                    className={`group relative flex w-full items-center justify-between gap-2.5 px-3.5 py-2.5 text-left transition-all duration-150 sm:px-4 sm:py-3 ${
                      isSelected
                        ? "bg-emerald-50/75 lg:bg-emerald-50/90"
                        : "hover:bg-slate-50 active:bg-emerald-50/40"
                    }`}
                  >
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-1.5 left-0 hidden w-1 rounded-r-full bg-emerald-500 lg:block"
                      />
                    )}

                    <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                      <div
                        className={`flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl transition-colors ${
                          isSelected
                            ? "bg-[#090D16] text-emerald-400 shadow-2xs"
                            : "bg-slate-100 text-slate-700 group-hover:bg-[#090D16] group-hover:text-emerald-400"
                        }`}
                      >
                        <ModuleIcon size={15} strokeWidth={2.1} />
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-xs font-bold text-slate-900 sm:text-[13px]">
                            {TABLE_LABELS[log.table_name] || log.table_name}
                          </span>

                          <ActionBadge action={log.action} />

                          {diffKeys.length > 0 && (
                            <span className="hidden rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-500 ring-1 ring-slate-200/80 sm:inline">
                              {diffKeys.length} field{diffKeys.length > 1 ? "s" : ""}
                            </span>
                          )}
                        </div>

                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500">
                          <span className="inline-flex items-center gap-1 font-mono">
                            <Hash size={10} className="text-slate-400" />
                            {log.record_id
                              ? `${log.record_id.slice(0, 10)}…`
                              : "—"}
                          </span>

                          <span className="inline-flex items-center gap-1">
                            <Clock size={10} className="text-slate-400" />
                            {formatCompactDate(log.created_at)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <ChevronRight
                      size={15}
                      className={`shrink-0 transition-transform duration-150 ${
                        isSelected
                          ? "translate-x-0.5 text-emerald-600"
                          : "text-slate-300 group-hover:translate-x-0.5 group-hover:text-emerald-600"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}

          {/* COMPACT PAGINATION */}
          {!loading && totalPages > 0 && (
            <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">
                <span className="font-mono font-semibold text-slate-800">
                  {total === 0 ? 0 : (page - 1) * 50 + 1}–
                  {Math.min(page * 50, total)}
                </span>{" "}{amritStaticT("of")}{" "}
                <span className="font-mono font-semibold text-slate-800">
                  {total.toLocaleString("en-IN")}
                </span>
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setPage((current) => Math.max(1, current - 1))
                  }
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:text-emerald-700 active:scale-95 disabled:opacity-40"
                  aria-label={amritStaticT("Previous page")}
                >
                  <ChevronLeft size={14} />
                  <span>{amritStaticT("Prev")}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setPage((current) => Math.min(totalPages, current + 1))
                  }
                  disabled={page >= totalPages}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:text-emerald-700 active:scale-95 disabled:opacity-40"
                  aria-label={amritStaticT("Next page")}
                >
                  <span>{amritStaticT("Next")}</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: STICKY LIVE INSPECTOR WORKBENCH */}
        <aside className="hidden lg:col-span-5 lg:block">
          <div className="sticky top-20 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
            {selectedLog ? (
              <LogInspectorContent log={selectedLog} />
            ) : (
              <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#090D16] text-emerald-400">
                  <FileCode2 size={20} />
                </div>
                <p className="mt-3 text-sm font-bold text-slate-800">
                  Select an event to inspect
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Click any audit row on the left to view full metadata and JSON changes.
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* MOBILE BOTTOM-SHEET INSPECTOR */}
      {selectedLog && (
        <div
          className={`fixed inset-0 z-50 flex items-end justify-center bg-[#090D16]/75 backdrop-blur-[2px] transition-opacity duration-200 lg:hidden ${
            mobileSheetOpen
              ? "pointer-events-auto opacity-100"
              : "pointer-events-none opacity-0"
          }`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeMobileSheet();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={amritStaticT("Activity details")}
            className={`flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              mobileSheetOpen ? "translate-y-0" : "translate-y-full"
            }`}
          >
            <div className="flex justify-center bg-[#090D16] pt-2">
              <span className="h-1 w-9 rounded-full bg-white/20" />
            </div>

            <div className="flex-1 overflow-y-auto pb-[env(safe-area-inset-bottom)]">
              <LogInspectorContent
                log={selectedLog}
                onClose={closeMobileSheet}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
