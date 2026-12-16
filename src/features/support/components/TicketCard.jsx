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
      className="group w-full rounded-2xl border border-slate-200/80 bg-white p-3.5 text-left shadow-2xs transition-all duration-150 hover:border-indigo-200 hover:bg-[#faf8f5]/70 sm:p-4"
    >
      {/* Top Row: Reference, Status & Action Chevron */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-indigo-600">
              {getTicketReference(ticket.id)}
            </span>

            <SupportStatusBadge status={ticket.status} />
            <SupportPriorityBadge priority={ticket.priority} />
          </div>

          <h3 className="mt-2 line-clamp-1 text-xs font-bold text-slate-900 transition-colors group-hover:text-indigo-600 sm:text-sm">
            {ticket.subject || "Untitled ticket"}
          </h3>

          <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500 sm:text-xs">
            {ticket.description || "No description provided."}
          </p>
        </div>

        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-400 transition group-hover:border-indigo-200 group-hover:bg-indigo-50 group-hover:text-indigo-600">
          <ChevronRight
            size={15}
            className="transition-transform group-hover:translate-x-0.5"
          />
        </span>
      </div>

      {/* Compact Footer Strip */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-[#faf8f5]/90 px-2.5 py-2">
        <div className="flex items-center gap-2">
          <SupportCategoryBadge category={ticket.category} />

          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
            <CalendarDays size={12} className="shrink-0" />
            {formatSupportDateShort(ticket.created_at)}
          </span>
        </div>

        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600">
          <MessageSquare size={12} />
          <span>View thread</span>
        </span>
      </div>
    </button>
  );
}
