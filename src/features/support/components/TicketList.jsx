
import { useMemo, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  MessageSquare,
  RefreshCw,
  Loader2,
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
  onRefresh,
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

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Your Support Tickets
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            {filteredTickets.length} of {tickets.length} ticket(s)
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex h-9 items-center justify-center gap-2 self-start border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_180px_180px]">
        <div className="relative">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by ticket ID or subject..."
            className="h-10 w-full border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter by status"
          className="h-10 border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-cyan-600"
        >
          <option value="all">All Statuses</option>

          {SUPPORT_STATUSES.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(event) => setPriorityFilter(event.target.value)}
          aria-label="Filter by priority"
          className="h-10 border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-cyan-600"
        >
          <option value="all">All Priorities</option>

          {SUPPORT_PRIORITIES.map((priority) => (
            <option key={priority.value} value={priority.value}>
              {priority.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex min-h-48 flex-col items-center justify-center gap-3 border border-slate-200 bg-white text-slate-500">
          <Loader2 size={24} className="animate-spin text-cyan-700" />
          <p className="text-sm">Loading your support tickets...</p>
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="flex min-h-56 flex-col items-center justify-center border border-dashed border-slate-300 bg-white px-5 text-center">
          <div className="flex size-12 items-center justify-center bg-slate-100 text-slate-500">
            <MessageSquare size={22} />
          </div>

          <h3 className="mt-4 text-sm font-bold text-slate-800">
            {tickets.length === 0
              ? "No support tickets yet"
              : "No matching tickets found"}
          </h3>

          <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
            {tickets.length === 0
              ? "If you need help, raise a support ticket. Our team will assist you."
              : "Try changing your search or filters to find your ticket."}
          </p>

          {(search || statusFilter !== "all" || priorityFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setPriorityFilter("all");
              }}
              className="mt-4 text-xs font-semibold text-cyan-700 hover:text-cyan-900"
            >
              Clear all filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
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
