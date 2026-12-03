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
  const [reply, setReply] = useState("");
  const [replyError, setReplyError] = useState("");

  if (!ticket) return null;

  const handleReply = async (event) => {
    event.preventDefault();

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
      setReplyError(
        error?.message || "Unable to send your reply."
      );
    }
  };

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">

      {/* Top Navigation */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-4 sm:px-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white hover:text-cyan-800 hover:shadow-sm"
        >
          <ArrowLeft size={17} />
          All Tickets
        </button>

        <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold tracking-wide text-slate-500">
          {getTicketReference(ticket.id)}
        </span>
      </div>

      <div className="space-y-6 p-4 sm:p-6 lg:p-7">

        {/* Ticket Heading */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <SupportStatusBadge status={ticket.status} />
            <SupportPriorityBadge priority={ticket.priority} />
          </div>

          <h2 className="mt-4 text-xl font-bold leading-8 tracking-tight text-slate-900 sm:text-2xl">
            {ticket.subject || "Untitled ticket"}
          </h2>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={14} className="text-slate-400" />
              {formatSupportDate(ticket.created_at)}
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Building2 size={14} className="text-slate-400" />
              Business Support
            </span>
          </div>
        </div>

        {/* Ticket Information */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
              <MessageSquare size={14} />
              Category
            </div>

            <div className="mt-3">
              <SupportCategoryBadge category={ticket.category} />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
              <Clock3 size={14} />
              Last Updated
            </div>

            <p className="mt-3 text-sm font-semibold text-slate-700">
              {formatSupportDate(ticket.updated_at)}
            </p>
          </div>

        </div>

        {/* Issue Description */}
        <div className="rounded-2xl border border-slate-100 bg-white p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
              <MessageSquare size={16} />
            </div>

            <h3 className="text-sm font-bold text-slate-900">
              Issue Description
            </h3>
          </div>

          <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
            {ticket.description || "No description provided."}
          </p>
        </div>

        {/* Conversation */}
        <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-4 sm:p-5">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-cyan-100 text-cyan-700">
                <MessageSquare size={17} />
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Conversation
                </h3>

                <p className="mt-0.5 text-[11px] text-slate-500">
                  Your support communication
                </p>
              </div>
            </div>

            <span className="rounded-full bg-white px-3 py-1 text-[10px] font-semibold text-slate-500 shadow-sm">
              {messages.length} {messages.length === 1 ? "Message" : "Messages"}
            </span>
          </div>

          <TicketConversation
            messages={messages}
            loading={loading}
          />
        </div>

        {/* Reply Section */}
        {canReplyToTicket(ticket.status) ? (
          <form
            onSubmit={handleReply}
            className="rounded-2xl border border-cyan-100 bg-gradient-to-br from-cyan-50/70 to-white p-4 sm:p-5"
          >
            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-cyan-100 text-cyan-700">
                <Send size={16} />
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Your Reply
                </h3>

                <p className="mt-0.5 text-[11px] text-slate-500">
                  Send a message to the support team
                </p>
              </div>
            </div>

            <textarea
              id="support-reply"
              value={reply}
              onChange={(event) => {
                setReply(event.target.value);
                setReplyError("");
              }}
              rows={4}
              maxLength={5000}
              placeholder="Write your message to the support team..."
              disabled={replying}
              className="w-full resize-y rounded-xl border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100 disabled:cursor-not-allowed disabled:bg-slate-50"
            />

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>Maximum 5000 characters</span>
              <span className="font-medium">
                {reply.length}/5000
              </span>
            </div>

            {replyError && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-xs text-red-600">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <p>{replyError}</p>
              </div>
            )}

            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                disabled={replying || !reply.trim()}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-cyan-700 px-5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-cyan-800 hover:shadow-md active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {replying ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send size={16} />
                    Send Reply
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-100 bg-amber-50/70 p-4">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <ShieldCheck size={17} />
            </div>

            <div>
              <p className="text-sm font-bold text-slate-800">
                Ticket Closed
              </p>

              <p className="mt-1 text-xs leading-5 text-slate-600">
                This ticket is closed. Replies are disabled for this ticket.
              </p>
            </div>
          </div>
        )}

      </div>
    </section>
  );
}