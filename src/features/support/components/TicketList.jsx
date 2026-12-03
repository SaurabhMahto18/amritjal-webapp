import { useMemo, useState } from "react";

import {
  Search,
  SlidersHorizontal,
  MessageSquare,
  Loader2,
  X,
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
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const filteredTickets = useMemo(() => {
    const term = search.trim().toLowerCase();

    return tickets.filter((ticket) => {
      const matchesSearch =
        !term ||
        ticket.subject?.toLowerCase().includes(term) ||
        ticket.description?.toLowerCase().includes(term) ||
        String(ticket.id || "").toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "all" ||
        ticket.status === statusFilter;

      const matchesPriority =
        priorityFilter === "all" ||
        ticket.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [tickets, search, statusFilter, priorityFilter]);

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
    <section className="space-y-5">

      {/* Section Heading */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
            Your Support Tickets
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Showing {filteredTickets.length} of {tickets.length} tickets
          </p>
        </div>

        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-cyan-50 px-3 py-1.5 text-xs font-semibold text-cyan-800">
          <MessageSquare size={13} />
          {tickets.length} Total Tickets
        </span>
      </div>

      {/* Search and Filters */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_180px_180px]">

          {/* Search */}
          <div className="relative">
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by ticket ID or subject..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-10 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:bg-white focus:ring-4 focus:ring-cyan-100"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200 hover:text-slate-700"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by status"
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-700 outline-none transition focus:border-cyan-500 focus:bg-white focus:ring-4 focus:ring-cyan-100"
          >
            <option value="all">All Statuses</option>

            {SUPPORT_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value)}
            aria-label="Filter by priority"
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-700 outline-none transition focus:border-cyan-500 focus:bg-white focus:ring-4 focus:ring-cyan-100"
          >
            <option value="all">All Priorities</option>

            {SUPPORT_PRIORITIES.map((priority) => (
              <option key={priority.value} value={priority.value}>
                {priority.label}
              </option>
            ))}
          </select>
        </div>

        {/* Active Filters */}
        {hasActiveFilters && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <SlidersHorizontal size={13} />
              Filters applied
            </span>

            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-cyan-700 transition hover:bg-cyan-50"
            >
              <X size={13} />
              Clear all filters
            </button>
          </div>
        )}
      </div>

      {/* Ticket Results */}
      {loading ? (
        <div className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700">
            <Loader2 size={23} className="animate-spin" />
          </div>

          <div className="text-center">
            <p className="text-sm font-semibold text-slate-800">
              Loading your support tickets
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Please wait a moment...
            </p>
          </div>
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="flex min-h-60 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-10 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
            <MessageSquare size={25} />
          </div>

          <h3 className="mt-4 text-sm font-bold text-slate-800">
            {tickets.length === 0
              ? "No support tickets yet"
              : "No matching tickets found"}
          </h3>

          <p className="mt-1.5 max-w-sm text-xs leading-5 text-slate-500">
            {tickets.length === 0
              ? "If you need help, raise a support ticket. Our team will assist you."
              : "Try changing your search or filters to find your ticket."}
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-cyan-50 px-4 py-2 text-xs font-semibold text-cyan-800 transition hover:bg-cyan-100"
            >
              <X size={13} />
              Clear all filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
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