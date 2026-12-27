import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useRef } from "react";
import {
  Headphones,
  MessageSquare,
  CheckCheck,
  ShieldCheck,
} from "lucide-react";

import { formatSupportDate } from "../utils/supportHelpers";

export default function TicketConversation({
  messages = [],
  loading = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  if (loading) {
    return (
      <div className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200/70 bg-white/80 py-8 text-center">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <MessageSquare size={17} className="animate-pulse" />
        </span>
        <p className="text-xs font-medium text-slate-500">{amritStaticT("Loading messages...")}</p>
      </div>
    );
  }

  if (!messages.length) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white/70 px-4 py-10 text-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#faf8f5] text-slate-400">
          <MessageSquare size={19} />
        </span>

        <p className="mt-2.5 text-xs font-bold text-slate-800">
          No messages yet
        </p>

        <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-slate-500">
          Send a reply below to start chatting with our support team.
        </p>
      </div>
    );
  }

  return (
    <div
      aria-label={amritStaticT("Support conversation")}
      className="max-h-[420px] space-y-1.5 overflow-y-auto px-1 py-1 sm:max-h-[480px]"
    >
      {messages.map((message, index) => {
        const isAdmin = message.sender_role === "admin";
        const prevMessage = messages[index - 1];
        const nextMessage = messages[index + 1];

        const isFirstInGroup =
          !prevMessage || prevMessage.sender_role !== message.sender_role;
        const isLastInGroup =
          !nextMessage || nextMessage.sender_role !== message.sender_role;

        return (
          <article
            key={message.id}
            className={`flex w-full ${
              isAdmin ? "justify-start" : "justify-end"
            } ${isFirstInGroup && index !== 0 ? "pt-2.5" : ""}`}
          >
            <div
              className={`flex max-w-[88%] items-end gap-2 sm:max-w-[78%] ${
                isAdmin ? "flex-row" : "flex-row-reverse"
              }`}
            >
              {/* Support Avatar (only on last bubble of admin group) */}
              {isAdmin && (
                <div className="w-7 shrink-0">
                  {isLastInGroup && (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 shadow-2xs">
                      <Headphones size={13} />
                    </span>
                  )}
                </div>
              )}

              <div
                className={`flex min-w-0 flex-col ${
                  isAdmin ? "items-start" : "items-end"
                }`}
              >
                {/* Sender Label (only on first bubble of group) */}
                {isFirstInGroup && (
                  <span
                    className={`mb-1 inline-flex items-center gap-1 px-1 text-[10px] font-bold ${
                      isAdmin ? "text-indigo-600" : "text-slate-400"
                    }`}
                  >
                    {isAdmin ? (
                      <>
                        <ShieldCheck size={11} />
                        <span>Support Team</span>
                      </>
                    ) : (
                      <span>{amritStaticT("You")}</span>
                    )}
                  </span>
                )}

                {/* Chat Bubble */}
                <div
                  className={`px-3.5 py-2.5 shadow-2xs ${
                    isAdmin
                      ? `border border-slate-200/80 bg-white text-slate-800 ${
                          isLastInGroup
                            ? "rounded-2xl rounded-bl-xs"
                            : "rounded-2xl"
                        }`
                      : `bg-indigo-600 text-white ${
                          isLastInGroup
                            ? "rounded-2xl rounded-br-xs"
                            : "rounded-2xl"
                        }`
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words text-xs leading-5 sm:text-[13px]">
                    {message.message}
                  </p>

                  {/* Inline Timestamp + Delivered Check */}
                  <div
                    className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                      isAdmin ? "text-slate-400" : "text-indigo-200"
                    }`}
                  >
                    <span>{formatSupportDate(message.created_at)}</span>
                    {!isAdmin && <CheckCheck size={12} />}
                  </div>
                </div>
              </div>
            </div>
          </article>
        );
      })}

      <div ref={bottomRef} />
    </div>
  );
}
