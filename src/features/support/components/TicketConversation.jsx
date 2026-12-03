import {
  User,
  ShieldCheck,
  MessageSquare,
  Headphones,
} from "lucide-react";

import { formatSupportDate } from "../utils/supportHelpers";

export default function TicketConversation({
  messages = [],
  loading = false,
}) {
  if (loading) {
    return (
      <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70">
        <div className="flex size-10 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700">
          <MessageSquare size={19} className="animate-pulse" />
        </div>

        <p className="text-sm font-medium text-slate-500">
          Loading conversation...
        </p>
      </div>
    );
  }

  if (!messages.length) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-12 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-white text-slate-300 shadow-sm">
          <MessageSquare size={25} />
        </div>

        <p className="mt-4 text-sm font-bold text-slate-800">
          No replies yet
        </p>

        <p className="mt-1.5 max-w-xs text-xs leading-5 text-slate-500">
          Your conversation will appear here. Messages from our support
          team will be displayed in this section.
        </p>
      </div>
    );
  }

  return (
    <div
      className="space-y-5"
      aria-label="Support conversation"
    >
      {messages.map((message) => {
        const isAdmin = message.sender_role === "admin";

        return (
          <article
            key={message.id}
            className={`flex w-full ${
              isAdmin ? "justify-start" : "justify-end"
            }`}
          >
            <div className="flex max-w-[92%] items-end gap-2 sm:max-w-[82%]">
              {isAdmin && (
                <div className="mb-5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-cyan-100 text-cyan-700">
                  <Headphones size={16} />
                </div>
              )}

              <div className="min-w-0 flex-1">
                {/* Sender */}
                <div
                  className={`mb-2 flex items-center gap-1.5 text-[11px] font-bold ${
                    isAdmin
                      ? "justify-start text-cyan-800"
                      : "justify-end text-slate-600"
                  }`}
                >
                  {isAdmin ? (
                    <>
                      <ShieldCheck size={13} />
                      Support Team
                    </>
                  ) : (
                    <>
                      You
                      <User size={13} />
                    </>
                  )}
                </div>

                {/* Message bubble */}
                <div
                  className={`rounded-2xl px-4 py-3.5 shadow-sm ${
                    isAdmin
                      ? "rounded-bl-md border border-cyan-100 bg-gradient-to-br from-cyan-50 to-white text-slate-800"
                      : "rounded-br-md bg-gradient-to-br from-cyan-700 to-blue-700 text-white"
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words text-sm leading-6">
                    {message.message}
                  </p>
                </div>

                {/* Timestamp */}
                <p
                  className={`mt-2 text-[10px] font-medium text-slate-400 ${
                    isAdmin ? "text-left" : "text-right"
                  }`}
                >
                  {formatSupportDate(message.created_at)}
                </p>
              </div>

              {!isAdmin && (
                <div className="mb-5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                  <User size={16} />
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}