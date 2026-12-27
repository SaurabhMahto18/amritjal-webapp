import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  MessageSquare,
  Send,
  Loader2,
  Building2,
  AlertCircle,
  ShieldCheck,
  Clock3,
  Tag,
} from "lucide-react";

import TicketConversation from "./TicketConversation";
import {
  SupportStatusBadge,
  SupportPriorityBadge,
  SupportCategoryBadge,
} from "./SupportStatusBadge";
import {
  formatSupportDate,
  getTicketReference,
  validateSupportReply,
  canReplyToTicket,
} from "../utils/supportHelpers";

export default function TicketDetails({
  ticket,
  messages = [],
  loading = false,
  replying = false,
  onBack,
  onSendReply,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [reply, setReply] = useState("");
  const [replyError, setReplyError] = useState("");

  if (!ticket) return null;

  const handleReply = async (event) => {
    event.preventDefault();
    if (replying) return;

    const validationError = validateSupportReply(reply);
    if (validationError) {
      setReplyError(validationError);
      return;
    }

    try {
      setReplyError("");
      await onSendReply?.(reply.trim());
      setReply("");
    } catch (error) {
      setReplyError(error?.message || "Unable to send your reply.");
    }
  };

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2.5 border-b border-slate-100 pb-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-indigo-600 shadow-2xs transition hover:bg-indigo-50/60"
        >
          <ArrowLeft size={14} />
          <span>All Tickets</span>
        </button>

        <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold tracking-wide text-indigo-600">
          {getTicketReference(ticket.id)}
        </span>
      </div>

      {/* Dark Slate (#161822) Ticket Header Card */}
      <section className="rounded-2xl bg-[#161822] p-4 text-white shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <SupportStatusBadge status={ticket.status} />
          <SupportPriorityBadge priority={ticket.priority} />
        </div>

        <h2 className="mt-2.5 text-base font-bold leading-snug tracking-tight text-white sm:text-lg">
          {ticket.subject || "Untitled ticket"}
        </h2>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays size={12} className="text-indigo-300" />{amritStaticT("Created") + " "}{formatSupportDate(ticket.created_at)}
          </span>

          <span className="inline-flex items-center gap-1.5">
            <Building2 size={12} className="text-amber-300" />
            Business Support
          </span>
        </div>
      </section>

      {/* Compact Metadata Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <div className="rounded-xl border border-slate-200/80 bg-[#faf8f5]/75 px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <Tag size={12} className="text-indigo-600" />
            <span>{amritStaticT("Category")}</span>
          </div>
          <div className="mt-1.5">
            <SupportCategoryBadge category={ticket.category} />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-[#faf8f5]/75 px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <Clock3 size={12} className="text-indigo-600" />
            <span>{amritStaticT("Last Updated")}</span>
          </div>
          <p className="mt-1.5 truncate text-xs font-bold text-slate-800 sm:text-sm">
            {formatSupportDate(ticket.updated_at)}
          </p>
        </div>
      </div>

      {/* Issue Description */}
      <section className="rounded-2xl border border-slate-200/80 bg-[#faf8f5]/60 p-3.5 sm:p-4">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <MessageSquare size={14} />
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Issue Description")}</h3>
        </div>

        <p className="mt-2.5 whitespace-pre-wrap break-words text-xs leading-6 text-slate-700 sm:text-sm">
          {ticket.description || "No description provided."}
        </p>
      </section>

      {/* Conversation Thread */}
      <section className="rounded-2xl border border-slate-200/80 bg-[#faf8f5]/45 p-3.5 sm:p-4">
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-200/70 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <MessageSquare size={14} />
            </span>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">{amritStaticT("Conversation")}</h3>
              <p className="text-[11px] text-slate-400">
                Support communication thread
              </p>
            </div>
          </div>

          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-600">
            {messages.length} {messages.length === 1 ? amritStaticT("Message") : "Messages"}
          </span>
        </div>

        <TicketConversation messages={messages} loading={loading} />
      </section>

      {/* Reply Composer or Closed Notice */}
      {canReplyToTicket(ticket.status) ? (
        <form
          onSubmit={handleReply}
          className="rounded-2xl border border-indigo-100 bg-[#faf8f5]/80 p-3.5 sm:p-4"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <label
              htmlFor="support-reply"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              <Send size={13} className="text-indigo-600" />
              <span>Your Reply</span>
            </label>

            <span className="text-[11px] font-medium text-slate-400">
              {reply.length}/5000
            </span>
          </div>

          <textarea
            id="support-reply"
            value={reply}
            onChange={(event) => {
              setReply(event.target.value);
              if (replyError) setReplyError("");
            }}
            rows={3}
            maxLength={5000}
            placeholder="Write your reply to the support team..."
            disabled={replying}
            className="w-full resize-y rounded-xl border border-slate-200/90 bg-white p-3 text-xs leading-5 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:bg-slate-50 sm:text-sm"
          />

          {replyError && (
            <div
              role="alert"
              className="mt-2 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
            >
              <AlertCircle size={14} className="shrink-0 text-rose-600" />
              <p>{replyError}</p>
            </div>
          )}

          <div className="mt-2.5 flex justify-end">
            <button
              type="submit"
              disabled={replying || !reply.trim()}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {replying ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>{amritStaticT("Sending...")}</span>
                </>
              ) : (
                <>
                  <Send size={14} />
                  <span>{amritStaticT("Send Reply")}</span>
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex items-center gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/80 px-3.5 py-3 text-xs text-amber-900">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-amber-600 shadow-2xs">
            <ShieldCheck size={16} />
          </span>
          <div>
            <p className="font-bold">Ticket Closed</p>
            <p className="text-[11px] text-amber-800/80">
              This ticket is closed and replies are disabled.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
