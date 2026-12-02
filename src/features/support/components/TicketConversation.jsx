

import { User, ShieldCheck, MessageSquare } from "lucide-react";
import { formatSupportDate } from "../utils/supportHelpers";

export default function TicketConversation({
  messages = [],
  loading = false,
}) {
  if (loading) {
    return (
      <div className="flex min-h-32 items-center justify-center text-sm text-slate-500">
        Loading conversation...
      </div>
    );
  }

  if (!messages.length) {
    return (
      <div className="flex flex-col items-center justify-center border border-dashed border-slate-200 py-10 text-center">
        <MessageSquare size={25} className="text-slate-300" />

        <p className="mt-3 text-sm font-semibold text-slate-700">
          No replies yet
        </p>

        <p className="mt-1 text-xs text-slate-500">
          Messages from our support team will appear here.
        </p>
      </div>
    );
  }

  return (
    <div
      className="space-y-4"
      aria-label="Support conversation"
    >
      {messages.map((message) => {
        const isAdmin = message.sender_role === "admin";

        return (
          <article
            key={message.id}
            className={`flex ${isAdmin ? "justify-start" : "justify-end"}`}
          >
            <div className="max-w-[90%] sm:max-w-[80%]">
              <div
                className={`mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold ${
                  isAdmin
                    ? "justify-start text-cyan-800"
                    : "justify-end text-slate-500"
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

              <div
                className={`border p-3.5 sm:p-4 ${
                  isAdmin
                    ? "border-cyan-100 bg-cyan-50 text-slate-800"
                    : "border-slate-200 bg-white text-slate-800"
                }`}
              >
                <p className="whitespace-pre-wrap break-words text-sm leading-6">
                  {message.message}
                </p>
              </div>

              <p
                className={`mt-1.5 text-[10px] text-slate-400 ${
                  isAdmin ? "text-left" : "text-right"
                }`}
              >
                {formatSupportDate(message.created_at)}
              </p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
