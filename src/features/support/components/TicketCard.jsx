import {
  MessageSquare,
  CalendarDays,
  ChevronRight,
} from "lucide-react";

import {
  formatSupportDateShort,
  getTicketReference,
} from "../utils/supportHelpers";

import {
  SupportStatusBadge,
  SupportPriorityBadge,
  SupportCategoryBadge,
} from "./SupportStatusBadge";

export default function TicketCard({ ticket, onClick }) {
  if (!ticket) return null;

  return (
    <button
      type="button"
      onClick={() => onClick?.(ticket)}
      className="group w-full rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-md sm:p-5"
    >
      {/* Ticket reference and status */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold tracking-wide text-slate-400">
              {getTicketReference(ticket.id)}
            </span>

            <SupportStatusBadge status={ticket.status} />
          </div>

          <h3 className="mt-3 line-clamp-2 text-sm font-bold leading-5 text-slate-900 transition-colors group-hover:text-cyan-800 sm:text-base">
            {ticket.subject || "Untitled ticket"}
          </h3>

          <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-slate-500 sm:text-sm">
            {ticket.description || "No description provided."}
          </p>
        </div>

        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-400 transition-all group-hover:bg-cyan-50 group-hover:text-cyan-700">
          <ChevronRight
            size={18}
            className="transition-transform group-hover:translate-x-0.5"
          />
        </div>
      </div>

      {/* Category and priority */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <SupportCategoryBadge category={ticket.category} />
        <SupportPriorityBadge priority={ticket.priority} />
      </div>

      {/* Footer */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50/80 px-3 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <CalendarDays size={14} className="shrink-0 text-slate-400" />
          {formatSupportDateShort(ticket.created_at)}
        </span>

        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700">
          <MessageSquare size={14} />
          View conversation
        </span>
      </div>
    </button>
  );
}