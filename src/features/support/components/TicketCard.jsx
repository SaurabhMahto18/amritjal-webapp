
import {
  MessageSquare,
  CalendarDays,
  ChevronRight,
  Clock3,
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

export default function TicketCard({
  ticket,
  onClick,
}) {
  if (!ticket) return null;

  return (
    <button
      type="button"
      onClick={() => onClick?.(ticket)}
      className="group w-full border border-slate-200 bg-white p-4 text-left transition hover:border-cyan-300 hover:bg-slate-50/70 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold tracking-wide text-slate-400">
              {getTicketReference(ticket.id)}
            </span>

            <SupportStatusBadge status={ticket.status} />
          </div>

          <h3 className="mt-2 line-clamp-2 text-sm font-bold text-slate-900 transition group-hover:text-cyan-800 sm:text-base">
            {ticket.subject || "Untitled ticket"}
          </h3>

          <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-slate-500 sm:text-sm">
            {ticket.description || "No description provided."}
          </p>
        </div>

        <ChevronRight
          size={19}
          className="mt-1 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-cyan-700"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <SupportCategoryBadge category={ticket.category} />
        <SupportPriorityBadge priority={ticket.priority} />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <CalendarDays size={14} />
          {formatSupportDateShort(ticket.created_at)}
        </span>

        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-700">
          <MessageSquare size={14} />
          View conversation
        </span>
      </div>
    </button>
  );
}
