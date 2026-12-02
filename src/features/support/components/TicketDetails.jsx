
import { useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  MessageSquare,
  Send,
  Loader2,
  Building2,
  AlertCircle,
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
    <section className="border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-cyan-800"
        >
          <ArrowLeft size={17} />
          <span>All Tickets</span>
        </button>

        <span className="text-xs font-bold text-slate-400">
          {getTicketReference(ticket.id)}
        </span>
      </div>

      <div className="space-y-5 p-4 sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <SupportStatusBadge status={ticket.status} />
            <SupportPriorityBadge priority={ticket.priority} />
          </div>

          <h2 className="mt-3 text-lg font-bold leading-7 text-slate-900 sm:text-xl">
            {ticket.subject}
          </h2>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={14} />
              {formatSupportDate(ticket.created_at)}
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Building2 size={14} />
              Business Support
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-y border-slate-100 py-4 sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Category
            </p>

            <div className="mt-2">
              <SupportCategoryBadge category={ticket.category} />
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Last Updated
            </p>

            <p className="mt-2 text-sm font-medium text-slate-700">
              {formatSupportDate(ticket.updated_at)}
            </p>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Issue Description
          </h3>

          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
            {ticket.description}
          </p>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
            <MessageSquare size={17} />
            Conversation
          </h3>

          <TicketConversation
            messages={messages}
            loading={loading}
          />
        </div>

        {canReplyToTicket(ticket.status) ? (
          <form
            onSubmit={handleReply}
            className="border-t border-slate-100 pt-5"
          >
            <label
              htmlFor="support-reply"
              className="mb-2 block text-sm font-semibold text-slate-800"
            >
              Your Reply
            </label>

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
              className="w-full resize-y border border-slate-200 p-3 text-sm leading-6 outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100 disabled:bg-slate-50"
            />

            <div className="mt-1 flex justify-between text-[11px] text-slate-400">
              <span>Maximum 5000 characters</span>
              <span>{reply.length}/5000</span>
            </div>

            {replyError && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-red-600">
                <AlertCircle size={14} />
                {replyError}
              </p>
            )}

            <div className="mt-3 flex justify-end">
              <button
                type="submit"
                disabled={replying || !reply.trim()}
                className="inline-flex items-center justify-center gap-2 bg-cyan-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50"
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
          <div className="flex items-start gap-2 border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <p>
              This ticket is closed. Replies are disabled for this ticket.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
