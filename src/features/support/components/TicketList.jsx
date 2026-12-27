import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useMemo, useState } from "react";
import {
  Search,
  MessageSquare,
  Loader2,
  X,
  RotateCcw,
} from "lucide-react";

import TicketCard from "./TicketCard";
import {
  SUPPORT_STATUSES,
  SUPPORT_PRIORITIES,
} from "../utils/supportHelpers";

export default function TicketList({
  tickets = [],
  loading = false,
  onSelectTicket,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const list = useMemo(
    () => (Array.isArray(tickets) ? tickets : []),
    [tickets]
  );

  // Count tickets per status for pill badges
  const statusCounts = useMemo(() => {
    return list.reduce(
      (acc, ticket) => {
        const key = String(ticket?.status || "open");
        acc.all += 1;
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      },
      { all: 0 }
    );
  }, [list]);

  // Filtered ticket list
  const filteredTickets = useMemo(() => {
    const term = search.trim().toLowerCase();

    return list.filter((ticket) => {
      if (statusFilter !== "all" && ticket.status !== statusFilter) {
        return false;
      }

      if (priorityFilter !== "all" && ticket.priority !== priorityFilter) {
        return false;
      }

      if (!term) return true;

      return [
        ticket.subject,
        ticket.description,
        ticket.category,
        ticket.id,
      ].some((val) => String(val ?? "").toLowerCase().includes(term));
    });
  }, [list, search, statusFilter, priorityFilter]);

  const hasActiveFilters =
    search.trim() !== "" ||
    statusFilter !== "all" ||
    priorityFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setPriorityFilter("all");
  };

  return (
    <section className="space-y-3">
      {/* Header Strip */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div>
          <h2 className="text-sm font-bold tracking-tight text-slate-900">{amritStaticT("Support Tickets")}</h2>
          <p className="text-[11px] text-slate-500">{amritStaticT("Showing") + " "}{filteredTickets.length}{" " + amritStaticT("of") + " "}{list.length} requests
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-600">
          <MessageSquare size={12} />
          <span>{list.length}{" " + amritStaticT("Total")}</span>
        </span>
      </div>

      {/* Quick Status Pill Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          type="button"
          onClick={() => setStatusFilter("all")}
          className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition ${
            statusFilter === "all"
              ? "bg-indigo-600 text-white shadow-2xs"
              : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          <span>{amritStaticT("All")}</span>
          <span
            className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
              statusFilter === "all"
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            {statusCounts.all}
          </span>
        </button>

        {SUPPORT_STATUSES.map((status) => {
          const active = statusFilter === status.value;
          const count = statusCounts[status.value] || 0;

          return (
            <button
              key={status.value}
              type="button"
              onClick={() =>
                setStatusFilter(active ? "all" : status.value)
              }
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition ${
                active
                  ? "bg-indigo-600 text-white shadow-2xs"
                  : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span>{status.label}</span>
              {count > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-[#faf8f5] text-slate-500"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Single-Row Search + Priority Selector + Reset */}
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={amritStaticT("Search ID, subject, or details...")}
            aria-label={amritStaticT("Search support tickets")}
            className="h-9 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 pl-8 pr-8 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label={amritStaticT("Clear search")}
              className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200 hover:text-slate-700"
            >
              <X size={12} />
            </button>
          )}
        </div>

        <select
          value={priorityFilter}
          onChange={(event) => setPriorityFilter(event.target.value)}
          aria-label={amritStaticT("Filter by priority")}
          className="h-9 w-32 shrink-0 rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-2.5 text-xs font-medium text-slate-700 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 sm:w-40"
        >
          <option value="all">All Priorities</option>
          {SUPPORT_PRIORITIES.map((priority) => (
            <option key={priority.value} value={priority.value}>
              {priority.label}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            title={amritStaticT("Reset filters")}
            aria-label={amritStaticT("Reset filters")}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <RotateCcw size={13} />
          </button>
        )}
      </div>

      {/* Ticket List / States */}
      {loading ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-100 bg-[#faf8f5]/50 py-10 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Loader2 size={19} className="animate-spin" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800">{amritStaticT("Loading your support tickets")}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Please wait a moment...
            </p>
          </div>
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-[#faf8f5]/50 px-4 py-10 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-2xs">
            <MessageSquare size={20} />
          </div>

          <h3 className="mt-3 text-xs font-bold text-slate-800">
            {list.length === 0
              ? amritStaticT("No support tickets yet")
              : amritStaticT("No matching tickets found")}
          </h3>

          <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-slate-500">
            {list.length === 0
              ? "Raise a support ticket whenever you need assistance."
              : "Try changing your status tab, priority, or search query."}
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-3 inline-flex items-center gap-1 rounded-full bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
            >
              <X size={12} />{amritStaticT("Reset all filters")}</button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredTickets.map((ticket) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              onClick={onSelectTicket}
            />
          ))}
        </div>
      )}
    </section>
  );
}
