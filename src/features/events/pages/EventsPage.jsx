import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock3,
  Download,
  Filter,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";

import useEvents from "../hooks/useEvents";
import EventFilters from "../components/EventFilters";
import EventSummary from "../components/EventSummary";
import EventTable from "../components/EventTable";
import EventFormModal from "../components/EventFormModal";

const SEO = {
  title: "Events Management | JalVyapar",
  description:
    "Manage customer events, event bookings, water jar delivery quantities, payments, and outstanding balances in JalVyapar.",
  robots: "noindex, nofollow, noarchive",
};

const INITIAL_FILTERS = {
  from: "",
  to: "",
  status: "",
  duration: "",
  paymentStatus: "",
};

const QUICK_FILTERS = [
  { id: "", label: "All Events" },
  { id: "today", label: "Today" },
  { id: "future", label: "Upcoming" },
  { id: "past", label: "Past" },
];

function updateMetaTag(name, content) {
  const existingTag = document.querySelector(`meta[name="${name}"]`);
  const tag = existingTag || document.createElement("meta");
  const previousContent = existingTag?.getAttribute("content");

  tag.setAttribute("name", name);
  tag.setAttribute("content", content);

  if (!existingTag) document.head.appendChild(tag);

  return {
    tag,
    existed: Boolean(existingTag),
    previousContent,
  };
}

function parseLocalDate(value, endOfDay = false) {
  if (!value) return null;
  const date = new Date(`${value}T${endOfDay ? "23:59:59" : "00:00:00"}`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatEventDate(value) {
  const date = parseLocalDate(value);
  if (!date) return "Not set";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function isDuration(event, duration) {
  if (!duration) return true;
  if (!event.startOn || !event.endOn) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const start = parseLocalDate(event.startOn);
  const end = parseLocalDate(event.endOn, true);

  if (!start || !end) return false;

  if (duration === "future") return start > today;
  if (duration === "today") return start <= today && end >= today;
  if (duration === "past") return end < today;

  return true;
}

function getEventTiming(event) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const start = parseLocalDate(event.startOn);
  const end = parseLocalDate(event.endOn, true);

  if (!start || !end) return "Date not set";
  if (start <= today && end >= today) return "Happening today";

  if (start > today) {
    const days = Math.ceil((start.getTime() - today.getTime()) / 86400000);
    return days === 1 ? "Starts tomorrow" : `In ${days} days`;
  }

  const days = Math.ceil((today.getTime() - end.getTime()) / 86400000);
  return days === 1 ? "Ended yesterday" : `Ended ${days} days ago`;
}

function getStatusTone(value, kind = "status") {
  const normalized = String(value || "").toLowerCase();

  if (!normalized) {
    return "border-[#E6E3DC] bg-[#FAF9F5] text-slate-500";
  }

  if (
    normalized.includes("paid") ||
    normalized.includes("complete") ||
    normalized.includes("confirmed") ||
    normalized.includes("done")
  ) {
    return "border-emerald-200/80 bg-emerald-50 text-emerald-700";
  }

  if (
    normalized.includes("cancel") ||
    normalized.includes("reject") ||
    normalized.includes("overdue")
  ) {
    return "border-rose-200/80 bg-rose-50 text-rose-700";
  }

  if (
    normalized.includes("pending") ||
    normalized.includes("partial") ||
    normalized.includes("progress")
  ) {
    return "border-amber-200/80 bg-amber-50 text-amber-700";
  }

  return kind === "payment"
    ? "border-violet-200/80 bg-violet-50 text-violet-700"
    : "border-indigo-200/80 bg-indigo-50 text-[#4F46E5]";
}

function StatusPill({ value, kind }) {
  const label = value
    ? String(value)
        .replace(/[_-]/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    : kind === "payment"
    ? "Unpaid"
    : "Scheduled";

  return (
    <span
      className={`inline-flex max-w-full items-center rounded-lg border px-2 py-0.5 text-[10px] font-bold leading-4 ${getStatusTone(
        value,
        kind
      )}`}
    >
      <span className="truncate">{label}</span>
    </span>
  );
}

/* ---------------------------------------------
   MOBILE EVENT CARD
--------------------------------------------- */

function EventMobileCard({ event, onOpen, onEdit, onDelete }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const phone = String(event.customerPhone || "").trim();
  const phoneHref = phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : null;
  const sameDay = event.startOn && event.startOn === event.endOn;

  return (
    <article
      onClick={() => onOpen(event)}
      className="cursor-pointer overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs transition hover:border-indigo-200 active:bg-[#FAF9F5]/70"
    >
      {/* CARD CONTENT */}
      <div className="p-3.5">
        <div className="flex items-start gap-3">
          {/* EVENT ICON */}
          <div className="flex size-10.5 shrink-0 flex-col items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5] ring-1 ring-indigo-100">
            <CalendarDays size={17} />
            <span className="mt-0.5 text-[8px] font-extrabold uppercase tracking-wide">{amritStaticT("Event")}</span>
          </div>

          {/* EVENT INFORMATION */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <h3 className="truncate text-sm font-extrabold leading-5 text-[#20223A]">
                {event.eventName || "Customer Event"}
              </h3>
              <ChevronRight size={15} className="shrink-0 text-slate-400" />
            </div>

            <p className="mt-0.5 truncate text-xs font-medium text-slate-500">
              {event.customerName || "Customer not set"}
            </p>

            {phone ? (
              <a
                href={phoneHref}
                onClick={(clickEvent) => clickEvent.stopPropagation()}
                className="mt-1.5 inline-flex min-h-7 items-center gap-1.5 rounded-lg border border-emerald-200/80 bg-emerald-50 px-2.5 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100/80 active:scale-[0.98]"
                aria-label={`Call ${event.customerName || "customer"}`}
              >
                <Phone size={11} />
                {phone}
              </a>
            ) : (
              <p className="mt-1 text-[10px] text-slate-400">No phone number</p>
            )}
          </div>

          {/* STATUS */}
          <div className="flex max-w-[108px] shrink-0 flex-col items-end gap-1">
            <StatusPill value={event.status} />
            <StatusPill value={event.paymentStatus} kind="payment" />
          </div>
        </div>

        {/* DATE INFORMATION */}
        <div className="mt-3 rounded-xl border border-[#E6E3DC]/70 bg-[#FAF9F5] px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                Event Date{!sameDay && event.endOn ? "s" : ""}
              </p>
              <p className="mt-0.5 text-xs font-bold text-[#20223A]">
                {formatEventDate(event.startOn)}
                {!sameDay && event.endOn
                  ? ` – ${formatEventDate(event.endOn)}`
                  : ""}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1 rounded-lg border border-[#E6E3DC] bg-white px-2 py-1 text-[10px] font-semibold text-slate-600">
              <Clock3 size={11} className="text-[#4F46E5]" />
              <span>{getEventTiming(event)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* CARD FOOTER + ACTIONS */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex items-center justify-between gap-2 border-t border-[#E6E3DC] bg-[#FAF9F5]/50 px-3.5 py-2"
      >
        <span className="min-w-0 truncate font-mono text-[10px] font-semibold text-slate-400">
          #{String(event.id || "").slice(-6).toUpperCase() || "—"}
        </span>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onEdit(event)}
            aria-label={`Edit ${event.eventName || "event"}`}
            className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[#E6E3DC] bg-white px-2.5 text-[11px] font-semibold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5] active:scale-95 touch-manipulation"
          >
            <Pencil size={12} />{amritStaticT("Edit")}</button>

          <button
            type="button"
            onClick={() => onDelete(event)}
            aria-label={`Delete ${event.eventName || "event"}`}
            className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-100 active:scale-95 touch-manipulation"
          >
            <Trash2 size={12} />{amritStaticT("Delete")}</button>
        </div>
      </div>
    </article>
  );
}

/* ---------------------------------------------
   EVENTS PAGE
--------------------------------------------- */

export default function EventsPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const navigate = useNavigate();

  const {
    events = [],
    customers = [],
    loading,
    error,
    refresh,
    createEvent,
    updateEvent,
    deleteEvent,
  } = useEvents();

  /* SEO & Structured Schema */
  useEffect(() => {
    const previousTitle = document.title;
    document.title = SEO.title;

    const description = updateMetaTag("description", SEO.description);
    const robots = updateMetaTag("robots", SEO.robots);
    const googlebot = updateMetaTag("googlebot", SEO.robots);

    const existingCanonical = document.querySelector('link[rel="canonical"]');
    const canonical = existingCanonical || document.createElement("link");
    const previousHref = existingCanonical?.getAttribute("href");
    canonical.setAttribute("rel", "canonical");
    canonical.setAttribute("href", window.location.origin + "/events");
    if (!existingCanonical) document.head.appendChild(canonical);

    const schemaScript = document.createElement("script");
    schemaScript.type = "application/ld+json";
    schemaScript.id = "amrit-jal-events-schema";
    schemaScript.text = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: SEO.title,
      description: SEO.description,
      isPartOf: {
        "@type": "WebApplication",
        name: "Amrit Jal",
      },
    });
    document.head.appendChild(schemaScript);

    return () => {
      document.title = previousTitle;

      for (const item of [description, robots, googlebot]) {
        if (item.existed) {
          if (item.previousContent === null) {
            item.tag.removeAttribute("content");
          } else {
            item.tag.setAttribute("content", item.previousContent);
          }
        } else {
          item.tag.remove();
        }
      }

      if (existingCanonical) {
        if (previousHref) canonical.setAttribute("href", previousHref);
        else canonical.removeAttribute("href");
      } else {
        canonical.remove();
      }

      schemaScript.remove();
    };
  }, []);

  /* STATE */
  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [actionError, setActionError] = useState("");

  /* FILTER EVENTS */
  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return events.filter((event) => {
      const matchesSearch =
        !query ||
        [
          event.customerName,
          event.customerPhone,
          event.eventName,
          event.eventAddress,
        ].some((value) => String(value || "").toLowerCase().includes(query));

      const matchesFrom = !filters.from || event.startOn >= filters.from;
      const matchesTo = !filters.to || event.startOn <= filters.to;
      const matchesStatus = !filters.status || event.status === filters.status;
      const matchesPayment =
        !filters.paymentStatus ||
        event.paymentStatus === filters.paymentStatus;
      const matchesDuration = isDuration(event, filters.duration);

      return (
        matchesSearch &&
        matchesFrom &&
        matchesTo &&
        matchesStatus &&
        matchesPayment &&
        matchesDuration
      );
    });
  }, [events, search, filters]);

  const activeFilterCount = Object.values(filters).filter(Boolean).length;
  const hasActiveFilters = Boolean(search.trim()) || activeFilterCount > 0;

  /* HANDLERS */
  function openCreate() {
    setEditing(null);
    setModalOpen(true);
    setActionError("");
  }

  function openEdit(event) {
    setEditing(event);
    setModalOpen(true);
    setActionError("");
  }

  function openDetails(event) {
    if (!event?.id) return;
    navigate(`/events/${event.id}`);
  }

  async function save(input) {
    setSaving(true);
    setActionError("");

    try {
      if (editing) {
        await updateEvent(editing.id, input);
      } else {
        await createEvent(input);
      }

      setModalOpen(false);
      setEditing(null);
    } catch (err) {
      setActionError(err?.message || "Unable to save event.");
      throw err;
    } finally {
      setSaving(false);
    }
  }

  async function remove(event) {
    const confirmed = window.confirm(
      `Delete event "${event.eventName || "Customer Event"}" for ${
        event.customerName || "this customer"
      }?`
    );

    if (!confirmed) return;

    setActionError("");

    try {
      await deleteEvent(event.id);
    } catch (err) {
      setActionError(err?.message || "Unable to delete event.");
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    setActionError("");

    try {
      await refresh();
    } catch (err) {
      setActionError(err?.message || "Unable to refresh events.");
    } finally {
      setRefreshing(false);
    }
  }

  function handleExportCsv() {
    if (!filteredEvents.length) return;
    const headers = [
      "Event ID",
      "Event Name",
      "Customer",
      "Phone",
      "Start Date",
      "End Date",
      "Status",
      "Payment Status",
    ];
    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const rows = filteredEvents.map((e) => [
      e.id,
      e.eventName || "",
      e.customerName || "",
      e.customerPhone || "",
      formatEventDate(e.startOn),
      formatEventDate(e.endOn),
      e.status || "",
      e.paymentStatus || "",
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `amrit-jal-events-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function clearFilters() {
    setSearch("");
    setFilters({ ...INITIAL_FILTERS });
  }

  function setQuickDuration(duration) {
    setFilters((current) => ({
      ...current,
      duration,
    }));
  }

  return (
    <main className="min-h-screen bg-[#FAF9F5] px-2.5 pt-2.5 pb-24 text-[#20223A] sm:px-6 sm:py-6 sm:pb-10 lg:px-8">
      <div className="mx-auto w-full max-w-[1600px] space-y-3 sm:space-y-4">
        {/* SEARCH + FILTER + ACTION TOOLBAR */}
        <section data-aj-mobile-toolbar
          aria-label={amritStaticT("Event search and filters")}
          className="rounded-2xl border border-[#E6E3DC] bg-white p-2.5 shadow-2xs sm:p-4"
        >
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={amritStaticT("Search event, customer, phone...")}
                aria-label={amritStaticT("Search events")}
                className="h-9.5 w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F5]/70 pl-9 pr-8 text-xs text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-indigo-50 sm:h-10.5 sm:text-sm"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label={amritStaticT("Clear search")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-[#20223A]"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setFiltersOpen((value) => !value)}
              aria-expanded={filtersOpen}
              className={`inline-flex h-9.5 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition touch-manipulation sm:h-10.5 sm:px-3.5 sm:text-sm ${
                filtersOpen || activeFilterCount > 0
                  ? "border-indigo-200 bg-indigo-50 text-[#4F46E5]"
                  : "border-[#E6E3DC] bg-white text-[#20223A] hover:bg-[#FAF9F5]"
              }`}
            >
              <Filter size={14} />
              <span>{amritStaticT("Filters")}</span>
              {activeFilterCount > 0 && (
                <span className="flex size-4 items-center justify-center rounded-full bg-[#4F46E5] text-[9px] font-bold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing || loading}
              aria-label={amritStaticT("Refresh events")}
              title={amritStaticT("Refresh")}
              className="flex size-9.5 shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white text-[#20223A] transition hover:bg-[#FAF9F5] disabled:opacity-50 touch-manipulation sm:size-10.5"
            >
              <RefreshCw
                size={15}
                className={refreshing ? "animate-spin text-[#4F46E5]" : ""}
              />
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!filteredEvents.length}
              className="hidden h-10.5 shrink-0 items-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-white px-3.5 text-sm font-semibold text-[#20223A] transition hover:bg-[#FAF9F5] disabled:cursor-not-allowed disabled:opacity-45 md:inline-flex"
            >
              <Download size={15} />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={openCreate}
              className="hidden h-10.5 shrink-0 items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#4338CA] sm:inline-flex"
            >
              <Plus size={16} />
              <span>{amritStaticT("Add Event")}</span>
            </button>
          </div>

          {/* QUICK DURATION PILLS */}
          <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {QUICK_FILTERS.map((item) => {
              const selected = filters.duration === item.id;

              return (
                <button
                  key={item.id || "all"}
                  type="button"
                  onClick={() => setQuickDuration(item.id)}
                  aria-pressed={selected}
                  className={`min-h-7.5 shrink-0 rounded-full border px-3 text-[11px] font-bold transition touch-manipulation sm:min-h-8 sm:text-xs ${
                    selected
                      ? "border-[#4F46E5] bg-[#4F46E5] text-white shadow-2xs"
                      : "border-[#E6E3DC] bg-[#FAF9F5]/60 text-slate-600 hover:border-indigo-200 hover:bg-white hover:text-[#20223A]"
                  }`}
                >
                  {amritStaticT(item.label)}
                </button>
              );
            })}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="ml-auto min-h-7.5 shrink-0 px-2 text-[11px] font-bold text-[#4F46E5] hover:underline sm:min-h-8 sm:text-xs"
              >{amritStaticT("Reset all")}</button>
            )}
          </div>
        </section>

        {/* ADVANCED FILTERS */}
        {filtersOpen && (
          <EventFilters
            filters={filters}
            setFilters={setFilters}
            onClear={() => setFilters({ ...INITIAL_FILTERS })}
          />
        )}

        {/* COLLAPSIBLE EVENT OVERVIEW */}
        <section className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs">
          <button
            type="button"
            onClick={() => setSummaryOpen((value) => !value)}
            aria-expanded={summaryOpen}
            className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition hover:bg-[#FAF9F5]/60 sm:px-5 sm:py-3"
          >
            <div>
              <span className="block text-xs font-bold uppercase tracking-wide text-[#20223A] sm:text-sm">
                Event Overview
              </span>
              <span className="block text-[11px] text-slate-500">
                Summary metrics for {filteredEvents.length} filtered event
                {filteredEvents.length === 1 ? "" : "s"}
              </span>
            </div>

            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
              {summaryOpen ? (
                <ChevronUp size={16} />
              ) : (
                <ChevronDown size={16} />
              )}
            </span>
          </button>

          {summaryOpen && (
            <div className="event-summary-compact border-t border-[#E6E3DC] bg-[#FAF9F5]/40 p-2.5 sm:p-4">
              <EventSummary events={filteredEvents} />

              <style>{`
                @media (max-width: 639px) {
                  .event-summary-compact [class*="rounded-2xl"],
                  .event-summary-compact [class*="rounded-xl"] {
                    border-radius: 0.75rem !important;
                  }
                  .event-summary-compact [class*="p-5"],
                  .event-summary-compact [class*="p-4"] {
                    padding: 0.65rem !important;
                  }
                  .event-summary-compact [class*="p-3"] {
                    padding: 0.6rem !important;
                  }
                  .event-summary-compact [class*="gap-4"],
                  .event-summary-compact [class*="gap-3"] {
                    gap: 0.5rem !important;
                  }
                  .event-summary-compact [class*="size-12"],
                  .event-summary-compact [class*="h-12"],
                  .event-summary-compact [class*="w-12"] {
                    width: 2.25rem !important;
                    height: 2.25rem !important;
                  }
                  .event-summary-compact [class*="text-2xl"] {
                    font-size: 1.125rem !important;
                    line-height: 1.4rem !important;
                  }
                  .event-summary-compact [class*="text-xl"] {
                    font-size: 1rem !important;
                    line-height: 1.25rem !important;
                  }
                  .event-summary-compact [class*="mt-3"] {
                    margin-top: 0.4rem !important;
                  }
                }
              `}</style>
            </div>
          )}
        </section>

        {/* ERROR MESSAGE */}
        {(error || actionError) && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 sm:p-4 sm:text-sm"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{actionError || error}</span>
          </div>
        )}

        {/* EVENT RESULTS */}
        <section className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs">
          <div className="flex items-center justify-between gap-3 border-b border-[#E6E3DC] bg-[#FAF9F5] px-3.5 py-3 sm:px-5 sm:py-3.5">
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-[#20223A] sm:text-base">{amritStaticT("Scheduled Events")}</h2>
              <p className="text-[11px] text-slate-500">{amritStaticT("Showing")}{" "}
                <strong className="text-[#20223A]">
                  {filteredEvents.length}
                </strong>{" "}
                matching {filteredEvents.length === 1 ? "event" : "events"}
              </p>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="shrink-0 rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#4F46E5] transition hover:bg-indigo-50"
              >{amritStaticT("Clear filters")}</button>
            )}
          </div>

          {/* LOADING */}
          {loading ? (
            <div className="flex flex-col items-center justify-center px-5 py-14 text-center text-slate-500 sm:py-16">
              <RefreshCw size={24} className="animate-spin text-[#4F46E5]" />
              <p className="mt-3 text-xs font-semibold sm:text-sm">{amritStaticT("Loading events...")}</p>
            </div>
          ) : filteredEvents.length === 0 ? (
            /* EMPTY STATE */
            <div className="px-5 py-12 text-center sm:py-16">
              <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5]">
                <CalendarDays size={23} />
              </span>

              <h3 className="mt-3 text-sm font-extrabold text-[#20223A] sm:text-base">
                {hasActiveFilters ? amritStaticT("No matching events") : amritStaticT("No events yet")}
              </h3>

              <p className="mx-auto mt-1 max-w-xs text-xs leading-5 text-slate-500 sm:text-sm">
                {hasActiveFilters
                  ? "Try changing your search or date filters."
                  : "Create your first event to start managing customer bookings."}
              </p>

              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 rounded-xl border border-[#E6E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#20223A] hover:bg-[#FAF9F5]"
                >{amritStaticT("Reset filters")}</button>
              ) : (
                <button
                  type="button"
                  onClick={openCreate}
                  className="mt-4 hidden h-10 items-center gap-2 rounded-xl bg-[#4F46E5] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#4338CA] sm:inline-flex"
                >
                  <Plus size={15} />{amritStaticT("Add Event")}</button>
              )}
            </div>
          ) : (
            <>
              {/* MOBILE EVENT CARDS */}
              <ResponsiveOnly at="md" wide={false}>{()=>(<div data-jv-motion-list="true" className="space-y-2.5 bg-[#FAF9F5]/60 p-2.5 md:hidden">
                {filteredEvents.map((event) => (
                  <EventMobileCard
                    key={event.id}
                    event={event}
                    onOpen={openDetails}
                    onEdit={openEdit}
                    onDelete={remove}
                  />
                ))}
              </div>)}</ResponsiveOnly>

              {/* DESKTOP TABLE */}
              <ResponsiveOnly at="md" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden md:block">
                <EventTable
                  events={filteredEvents}
                  onEdit={openEdit}
                  onDelete={remove}
                />
              </div>)}</ResponsiveOnly>
            </>
          )}
        </section>
      </div>

      {/* MOBILE FLOATING ADD EVENT BUTTON */}
      <button
        type="button"
        onClick={openCreate}
        aria-label={amritStaticT("Add event")}
        className="fixed bottom-5 right-4 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-[#4F46E5] px-5 text-sm font-bold text-white shadow-lg shadow-indigo-950/25 transition hover:bg-[#4338CA] active:scale-95 touch-manipulation sm:hidden"
      >
        <Plus size={18} />{amritStaticT("Add Event")}</button>

      {/* CREATE / EDIT MODAL */}
      <EventFormModal
        open={modalOpen}
        event={editing}
        customers={customers}
        saving={saving}
        onClose={() => {
          if (!saving) {
            setModalOpen(false);
            setEditing(null);
          }
        }}
        onSave={save}
      />
    </main>
  );
}
