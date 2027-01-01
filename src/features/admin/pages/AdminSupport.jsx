import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertCircle,
  Send,
  X,
  Building2,
  User,
  CalendarDays,
  Flag,
  Loader2,
  ShieldCheck,
  Tag,
  ChevronRight,
  Sparkles,
} from "lucide-react";

import { adminSupportService } from "../services/adminSupportService";

const STATUS_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

const PRIORITY_OPTIONS = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

const CATEGORY_LABELS = {
  general: "General",
  billing: "Billing",
  subscription: "Subscription",
  technical: "Technical",
  account: "Account",
  feature_request: "Feature Request",
  other: "Other",
};

const STATUS_STYLES = {
  open: "bg-sky-50 text-sky-700 ring-1 ring-sky-200/90",
  in_progress: "bg-amber-50 text-amber-800 ring-1 ring-amber-200/90",
  resolved: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/90",
  closed: "bg-slate-100 text-slate-600 ring-1 ring-slate-200/90",
};

const PRIORITY_STYLES = {
  low: "bg-slate-100 text-slate-600 ring-1 ring-slate-200/80",
  medium: "bg-teal-50 text-teal-700 ring-1 ring-teal-200/80",
  high: "bg-amber-50 text-amber-800 ring-1 ring-amber-200/80",
  urgent: "bg-rose-50 text-rose-700 ring-1 ring-rose-200/90",
};

const PRIORITY_BAR = {
  low: "bg-slate-400",
  medium: "bg-teal-500",
  high: "bg-amber-500",
  urgent: "bg-rose-500",
};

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

const formatStatus = (value) =>
  STATUS_OPTIONS.find((item) => item.value === value)?.label || value;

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

function KpiCard({
  title,
  value,
  icon: Icon,
  accent = "emerald",
  featured = false,
  active = false,
  loading = false,
  onClick,
}) {
  const animated = useAnimatedCount(value, loading);

  const iconThemes = {
    featured:
      "bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-sm shadow-emerald-500/25",
    sky: "bg-sky-50 text-sky-600 ring-1 ring-sky-200/80",
    amber: "bg-amber-50 text-amber-600 ring-1 ring-amber-200/80",
    emerald: "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80",
    rose: "bg-rose-50 text-rose-600 ring-1 ring-rose-200/80",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative overflow-hidden rounded-2xl border p-3 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] sm:p-4 ${
        featured
          ? "col-span-2 border-slate-800 bg-[#090D16] text-white shadow-md sm:col-span-1"
          : active
            ? "border-emerald-500 bg-white shadow-xs ring-2 ring-emerald-500/20"
            : "border-slate-200/90 bg-white text-slate-900 hover:border-emerald-400/60"
      }`}
    >
      {featured && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full bg-emerald-500/20 blur-xl transition-transform duration-500 group-hover:scale-125"
        />
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p
            className={`truncate text-[11px] font-semibold ${
              featured ? "text-slate-400" : "text-slate-500"
            }`}
          >
            {title}
          </p>

          {loading ? (
            <div
              className={`mt-1.5 h-6 w-12 animate-pulse rounded-md ${
                featured ? "bg-white/10" : "bg-slate-100"
              }`}
            />
          ) : (
            <p
              className={`mt-1 font-mono text-xl font-bold tracking-tight sm:text-2xl ${
                featured ? "text-white" : "text-slate-900"
              }`}
            >
              {animated.toLocaleString("en-IN")}
            </p>
          )}
        </div>

        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${
            featured ? iconThemes.featured : iconThemes[accent] || iconThemes.emerald
          }`}
        >
          <Icon size={15} strokeWidth={2.2} />
        </div>
      </div>
    </button>
  );
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold sm:text-[11px] ${
        STATUS_STYLES[status] || STATUS_STYLES.closed
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      <span>{formatStatus(status)}</span>
    </span>
  );
}

function PriorityBadge({ priority }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
        PRIORITY_STYLES[priority] || PRIORITY_STYLES.medium
      }`}
    >
      {priority || "MEDIUM"}
    </span>
  );
}

export default function AdminSupport() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [messages, setMessages] = useState([]);

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [replyLoading, setReplyLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // SEO & Private Admin Indexing Guard
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Support Desk | JalVyapar HQ";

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

  const loadTickets = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError("");

      const data = await adminSupportService.getTickets();
      setTickets(data);
    } catch (err) {
      console.error("Support tickets error:", err);
      if (!silent) {
        setError(err.message || "Unable to load support tickets.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load + automatic 45s background sync
  useEffect(() => {
    loadTickets(false);

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadTickets(true);
      }
    }, 45000);

    return () => window.clearInterval(timer);
  }, [loadTickets]);

  const stats = useMemo(() => {
    return {
      total: tickets.length,
      open: tickets.filter((t) => t.status === "open").length,
      inProgress: tickets.filter((t) => t.status === "in_progress").length,
      resolved: tickets.filter(
        (t) => t.status === "resolved" || t.status === "closed"
      ).length,
      urgent: tickets.filter((t) => t.priority === "urgent").length,
    };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const term = search.trim().toLowerCase();

    return tickets.filter((ticket) => {
      const businessName = ticket.businesses?.name || "";

      const matchesSearch =
        !term ||
        ticket.subject?.toLowerCase().includes(term) ||
        ticket.description?.toLowerCase().includes(term) ||
        businessName.toLowerCase().includes(term) ||
        ticket.id?.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "resolved_group"
          ? ticket.status === "resolved" || ticket.status === "closed"
          : ticket.status === statusFilter);

      const matchesPriority =
        priorityFilter === "all" || ticket.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [tickets, search, statusFilter, priorityFilter]);

  const openTicket = async (ticket) => {
    try {
      setSelectedTicket(ticket);
      setMessages([]);
      setReply("");
      setSuccess("");
      setError("");
      setDetailLoading(true);
      requestAnimationFrame(() => setModalVisible(true));

      const data = await adminSupportService.getTicketMessages(ticket.id);
      setMessages(data);
    } catch (err) {
      console.error("Ticket messages error:", err);
      setError(err.message || "Unable to load ticket conversation.");
    } finally {
      setDetailLoading(false);
    }
  };

  const closeTicket = () => {
    setModalVisible(false);
    setTimeout(() => {
      setSelectedTicket(null);
      setMessages([]);
      setError("");
      setSuccess("");
    }, 180);
  };

  // Escape key & body scroll lock while drawer is open
  useEffect(() => {
    if (!selectedTicket) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") closeTicket();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedTicket]);

  const handleTicketUpdate = async (field, value) => {
    if (!selectedTicket) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const updated = await adminSupportService.updateTicket(
        selectedTicket.id,
        { [field]: value }
      );

      const updatedTicket = {
        ...selectedTicket,
        ...updated,
      };

      setSelectedTicket(updatedTicket);

      setTickets((previous) =>
        previous.map((ticket) =>
          ticket.id === updated.id ? { ...ticket, ...updated } : ticket
        )
      );

      setSuccess("Ticket updated.");
    } catch (err) {
      console.error("Ticket update error:", err);
      setError(err.message || "Unable to update ticket.");
    } finally {
      setSaving(false);
    }
  };

  const handleReply = async (event) => {
    event.preventDefault();

    if (!selectedTicket || !reply.trim()) return;

    try {
      setReplyLoading(true);
      setError("");
      setSuccess("");

      const newMessage = await adminSupportService.sendReply(
        selectedTicket.id,
        reply
      );

      setMessages((previous) => [...previous, newMessage]);
      setReply("");
      setSuccess("Reply sent.");

      if (selectedTicket.status === "open") {
        await handleTicketUpdate("status", "in_progress");
      }
    } catch (err) {
      console.error("Reply error:", err);
      setError(err.message || "Unable to send reply.");
    } finally {
      setReplyLoading(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* ALERTS */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && !selectedTicket && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
          {success}
        </div>
      )}

      {/* INTERACTIVE KPI FILTER TILES */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5 sm:gap-3">
        <KpiCard
          title="Total Tickets"
          value={stats.total}
          icon={MessageSquare}
          featured
          loading={loading}
          onClick={() => {
            setStatusFilter("all");
            setPriorityFilter("all");
          }}
        />
        <KpiCard
          title="Open"
          value={stats.open}
          icon={AlertCircle}
          accent="sky"
          loading={loading}
          active={statusFilter === "open"}
          onClick={() =>
            setStatusFilter((prev) => (prev === "open" ? "all" : "open"))
          }
        />
        <KpiCard
          title="In Progress"
          value={stats.inProgress}
          icon={Clock}
          accent="amber"
          loading={loading}
          active={statusFilter === "in_progress"}
          onClick={() =>
            setStatusFilter((prev) =>
              prev === "in_progress" ? "all" : "in_progress"
            )
          }
        />
        <KpiCard
          title="Resolved"
          value={stats.resolved}
          icon={CheckCircle2}
          accent="emerald"
          loading={loading}
          active={statusFilter === "resolved_group"}
          onClick={() =>
            setStatusFilter((prev) =>
              prev === "resolved_group" ? "all" : "resolved_group"
            )
          }
        />
        <KpiCard
          title="Urgent Priority"
          value={stats.urgent}
          icon={Flag}
          accent="rose"
          loading={loading}
          active={priorityFilter === "urgent"}
          onClick={() =>
            setPriorityFilter((prev) => (prev === "urgent" ? "all" : "urgent"))
          }
        />
      </div>

      {/* COMPACT SEARCH & FILTER BAR */}
      <div className="space-y-2.5 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs sm:p-4">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-2.5">
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={amritStaticT("Search subject, business or #ID...")}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label={amritStaticT("Clear search")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label={amritStaticT("Filter by status")}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
          >
            <option value="all">{amritStaticT("All Statuses")}</option>
            <option value="resolved_group">Resolved & Closed</option>
            {STATUS_OPTIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {amritStaticT(item.label)}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label={amritStaticT("Filter by priority")}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
          >
            <option value="all">All Priorities</option>
            {PRIORITY_OPTIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        {(search || statusFilter !== "all" || priorityFilter !== "all") && (
          <div className="flex items-center justify-between border-t border-slate-100 pt-2">
            <span className="text-[11px] text-slate-400">{amritStaticT("Showing") + " "}{filteredTickets.length} matching ticket(s)
            </span>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setPriorityFilter("all");
              }}
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-800"
            >{amritStaticT("Reset filters")}</button>
          </div>
        )}
      </div>

      {/* TICKET STREAM (MOBILE CARDS + DESKTOP TABLE) */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Ticket Queue")}</h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
              {filteredTickets.length}
            </span>
          </div>

          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
            <Sparkles size={11} className="text-emerald-600" />
            <span>Live sync</span>
          </span>
        </div>

        {loading ? (
          <div className="divide-y divide-slate-100 p-4">
            {[1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="space-y-1.5">
                  <div className="h-3.5 w-48 animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-32 animate-pulse rounded bg-slate-100" />
                </div>
                <div className="h-6 w-16 animate-pulse rounded-full bg-slate-100" />
              </div>
            ))}
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <MessageSquare size={22} />
            </div>
            <p className="mt-3 text-sm font-bold text-slate-800">
              No support tickets found
            </p>
            <p className="mx-auto mt-1 max-w-xs text-xs text-slate-500">
              Business support requests and complaints will appear here automatically.
            </p>
          </div>
        ) : (
          <>
            {/* MOBILE CARD FEED (< md) */}
            <ResponsiveOnly at="md" wide={false}>{()=>(<div data-jv-motion-list="true" className="divide-y divide-slate-100 md:hidden">
              {filteredTickets.map((ticket) => (
                <button
                  key={ticket.id}
                  type="button"
                  onClick={() => openTicket(ticket)}
                  className="group relative flex w-full items-center justify-between gap-2.5 px-3.5 py-3 text-left transition hover:bg-slate-50 active:bg-emerald-50/40"
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-y-2 left-0 w-1 rounded-r-full ${
                      PRIORITY_BAR[ticket.priority] || PRIORITY_BAR.medium
                    }`}
                  />

                  <div className="min-w-0 flex-1 pl-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <PriorityBadge priority={ticket.priority} />
                      <StatusBadge status={ticket.status} />
                    </div>

                    <p className="mt-1.5 truncate text-xs font-bold text-slate-900">
                      {ticket.subject}
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                        <Building2 size={10} className="text-slate-400" />
                        {ticket.businesses?.name || "Unknown"}
                      </span>

                      <span>·</span>

                      <span>{formatCompactDate(ticket.created_at)}</span>
                    </div>
                  </div>

                  <ChevronRight
                    size={16}
                    className="shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-600"
                  />
                </button>
              ))}
            </div>)}</ResponsiveOnly>

            {/* DESKTOP TABLE (>= md) */}
            <ResponsiveOnly at="md" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto md:block">
              <table className="w-full text-left">
                <thead className="bg-slate-50 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">{amritStaticT("Ticket")}</th>
                    <th className="px-5 py-3">{amritStaticT("Business")}</th>
                    <th className="px-5 py-3">{amritStaticT("Category")}</th>
                    <th className="px-5 py-3">{amritStaticT("Priority")}</th>
                    <th className="px-5 py-3">{amritStaticT("Status")}</th>
                    <th className="px-5 py-3">{amritStaticT("Created")}</th>
                    <th className="px-5 py-3 text-right">{amritStaticT("Action")}</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredTickets.map((ticket) => (
                    <tr
                      key={ticket.id}
                      onClick={() => openTicket(ticket)}
                      className="group cursor-pointer transition hover:bg-slate-50/90"
                    >
                      <td className="px-5 py-3.5">
                        <p className="max-w-[270px] truncate text-sm font-bold text-slate-900 group-hover:text-emerald-700">
                          {ticket.subject}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                          #{ticket.id.slice(0, 8)}
                        </p>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 sm:text-sm">
                          <Building2 size={14} className="text-slate-400" />
                          <span>
                            {ticket.businesses?.name || "Unknown business"}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                          <Tag size={11} className="text-slate-400" />
                          {CATEGORY_LABELS[ticket.category] || "Other"}
                        </span>
                      </td>

                      <td className="px-5 py-3.5">
                        <PriorityBadge priority={ticket.priority} />
                      </td>

                      <td className="px-5 py-3.5">
                        <StatusBadge status={ticket.status} />
                      </td>

                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {formatDate(ticket.created_at)}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openTicket(ticket);
                          }}
                          className="rounded-xl bg-[#090D16] px-3 py-1.5 text-xs font-semibold text-emerald-300 transition group-hover:bg-emerald-500 group-hover:text-slate-950"
                        >{amritStaticT("Open Thread")}</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>)}</ResponsiveOnly>
          </>
        )}
      </div>

      {/* ANIMATED TICKET THREAD MODAL / MOBILE BOTTOM-SHEET */}
      {selectedTicket && (
        <div
          className={`fixed inset-0 z-50 flex items-end justify-center bg-[#090D16]/75 p-0 backdrop-blur-[2px] transition-opacity duration-200 sm:items-center sm:p-4 ${
            modalVisible ? "opacity-100" : "opacity-0"
          }`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeTicket();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={amritStaticT("Ticket conversation")}
            className={`flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl border border-slate-800 bg-white shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:rounded-2xl ${
              modalVisible
                ? "translate-y-0 scale-100 opacity-100"
                : "translate-y-8 scale-[0.98] opacity-0 sm:translate-y-3"
            }`}
          >
            {/* MOBILE DRAG HANDLE */}
            <div className="flex justify-center bg-[#090D16] pt-2 sm:hidden">
              <span className="h-1 w-9 rounded-full bg-white/20" />
            </div>

            {/* OBSIDIAN HEADER */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 bg-[#090D16] px-4 py-3.5 text-white sm:px-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold tracking-tight text-white sm:text-base">{amritStaticT("Support Thread")}</h2>
                  <StatusBadge status={selectedTicket.status} />
                  <PriorityBadge priority={selectedTicket.priority} />
                </div>

                <p className="mt-1 truncate font-mono text-[11px] text-slate-400">
                  Ticket #{selectedTicket.id}
                </p>
              </div>

              <button
                type="button"
                onClick={closeTicket}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white active:scale-95"
                aria-label={amritStaticT("Close ticket details")}
              >
                <X size={18} />
              </button>
            </div>

            {success && (
              <div className="border-b border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700 sm:px-6">
                {success}
              </div>
            )}

            <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[1fr_290px]">
              {/* LEFT: CONVERSATION & REPLY */}
              <div className="min-w-0 border-b border-slate-100 p-4 sm:p-6 lg:border-b-0 lg:border-r">
                <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                  {selectedTicket.subject}
                </h3>

                <p className="mt-2 whitespace-pre-wrap rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-700 sm:text-sm">
                  {selectedTicket.description}
                </p>

                <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays size={13} className="text-emerald-600" />
                    {formatDate(selectedTicket.created_at)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                    <Building2 size={13} className="text-emerald-600" />
                    {selectedTicket.businesses?.name || "Unknown business"}
                  </span>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <h4 className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-slate-600">
                    <MessageSquare size={14} className="text-emerald-600" />
                    <span>Conversation ({messages.length})</span>
                  </h4>

                  {detailLoading ? (
                    <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
                      <Loader2 size={16} className="animate-spin text-emerald-600" />
                      <span>{amritStaticT("Loading conversation...")}</span>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400">
                      No replies yet. Send the first response below.
                    </div>
                  ) : (
                    <div className="mt-3 space-y-3">
                      {messages.map((message) => {
                        const isAdmin = message.sender_role === "admin";

                        return (
                          <div
                            key={message.id}
                            className={`flex ${
                              isAdmin ? "justify-end" : "justify-start"
                            }`}
                          >
                            <div
                              className={`max-w-[88%] rounded-2xl p-3 ${
                                isAdmin
                                  ? "bg-[#090D16] text-white shadow-xs"
                                  : "border border-slate-200 bg-slate-50 text-slate-800"
                              }`}
                            >
                              <div
                                className={`mb-1 flex items-center gap-1.5 text-[11px] font-semibold ${
                                  isAdmin ? "text-emerald-400" : "text-slate-600"
                                }`}
                              >
                                {isAdmin ? (
                                  <ShieldCheck size={12} />
                                ) : (
                                  <User size={12} />
                                )}
                                <span>
                                  {isAdmin ? "HQ Operator" : amritStaticT("Business")}
                                </span>
                              </div>

                              <p className="whitespace-pre-wrap text-xs leading-relaxed sm:text-sm">
                                {message.message}
                              </p>

                              <p
                                className={`mt-1.5 text-[10px] ${
                                  isAdmin ? "text-slate-400" : "text-slate-400"
                                }`}
                              >
                                {formatDate(message.created_at)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {selectedTicket.status !== "closed" ? (
                  <form
                    onSubmit={handleReply}
                    className="mt-4 border-t border-slate-100 pt-4 pb-[env(safe-area-inset-bottom)]"
                  >
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">{amritStaticT("Write Official Reply")}</label>

                    <textarea
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      rows={3}
                      placeholder="Type your response to the business..."
                      className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
                    />

                    <div className="mt-2.5 flex justify-end">
                      <button
                        type="submit"
                        disabled={replyLoading || !reply.trim()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-xs font-bold text-slate-950 shadow-sm shadow-emerald-500/20 transition hover:from-emerald-400 hover:to-teal-500 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {replyLoading ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Send size={14} />
                        )}
                        <span>{amritStaticT("Send Reply")}</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="mt-4 rounded-xl bg-slate-100 p-3 text-xs text-slate-500">
                    This ticket is closed. Change status to reopen conversation.
                  </p>
                )}
              </div>

              {/* RIGHT: STATUS & METADATA CONTROLS */}
              <aside className="space-y-4 bg-slate-50/80 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-5">
                <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-1">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Status")}</label>
                    <select
                      value={selectedTicket.status}
                      disabled={saving}
                      onChange={(e) =>
                        handleTicketUpdate("status", e.target.value)
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500 disabled:opacity-60"
                    >
                      {STATUS_OPTIONS.map((item) => (
                        <option key={item.value} value={item.value}>
                          {amritStaticT(item.label)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Priority")}</label>
                    <select
                      value={selectedTicket.priority}
                      disabled={saving}
                      onChange={(e) =>
                        handleTicketUpdate("priority", e.target.value)
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500 disabled:opacity-60"
                    >
                      {PRIORITY_OPTIONS.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2.5 border-t border-slate-200/80 pt-3.5 text-xs">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Ticket Metadata
                  </p>

                  <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
                    <p className="text-[10px] text-slate-400">{amritStaticT("Business")}</p>
                    <p className="mt-0.5 font-semibold text-slate-800">
                      {selectedTicket.businesses?.name || "Unknown business"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
                    <p className="text-[10px] text-slate-400">{amritStaticT("Category")}</p>
                    <p className="mt-0.5 font-semibold text-slate-800">
                      {CATEGORY_LABELS[selectedTicket.category] || "Other"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
                    <p className="text-[10px] text-slate-400">{amritStaticT("Created At")}</p>
                    <p className="mt-0.5 font-medium text-slate-700">
                      {formatDate(selectedTicket.created_at)}
                    </p>
                  </div>

                  {selectedTicket.resolved_at && (
                    <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-2.5">
                      <p className="text-[10px] text-emerald-700">Resolved At</p>
                      <p className="mt-0.5 font-semibold text-emerald-900">
                        {formatDate(selectedTicket.resolved_at)}
                      </p>
                    </div>
                  )}
                </div>

                {saving && (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <Loader2 size={13} className="animate-spin" />
                    <span>{amritStaticT("Saving update...")}</span>
                  </p>
                )}
              </aside>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
