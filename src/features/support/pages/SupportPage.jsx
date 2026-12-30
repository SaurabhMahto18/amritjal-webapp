import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  X,
  Plus,
  Headphones,
  ShieldCheck,
  LifeBuoy,
  Clock,
} from "lucide-react";

import SupportStats from "../components/SupportStats";
import CreateTicketForm from "../components/CreateTicketForm";
import TicketList from "../components/TicketList";
import TicketDetails from "../components/TicketDetails";

import { useSupportTickets } from "../hooks/useSupportTickets";

export default function SupportPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [createOpen, setCreateOpen] = useState(false);

  const {
    tickets,
    selectedTicket,
    messages,
    loading,
    detailLoading,
    submitting,
    replying,
    error,
    success,
    openTicket,
    closeTicket,
    createTicket,
    sendReply,
    clearMessages,
  } = useSupportTickets();

  const handleOpenCreate = () => {
    clearMessages();
    setCreateOpen(true);
  };

  const handleCreateTicket = async (values) => {
    await createTicket(values);
    setCreateOpen(false);
  };

  return (
    <main className="min-h-screen bg-[#faf8f5] text-slate-900">
      <div className="mx-auto w-full max-w-6xl space-y-3 px-3 pb-24 pt-3.5 sm:space-y-4 sm:px-6 sm:pb-16 sm:pt-5">
        {/* Notifications */}
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-800"
          >
            <div className="flex min-w-0 items-center gap-2">
              <AlertCircle size={15} className="shrink-0 text-rose-600" />
              <p className="truncate">{error}</p>
            </div>
            <button
              type="button"
              onClick={clearMessages}
              aria-label={amritStaticT("Dismiss error")}
              className="shrink-0 rounded-lg p-1 text-rose-600 transition hover:bg-rose-100"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
          >
            <div className="flex min-w-0 items-center gap-2">
              <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
              <p className="truncate">{success}</p>
            </div>
            <button
              type="button"
              onClick={clearMessages}
              aria-label={amritStaticT("Dismiss success message")}
              className="shrink-0 rounded-lg p-1 text-emerald-600 transition hover:bg-emerald-100"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Active Ticket Conversation View */}
        {selectedTicket ? (
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs sm:p-5">
            <TicketDetails
              ticket={selectedTicket}
              messages={messages}
              loading={detailLoading}
              replying={replying}
              onBack={closeTicket}
              onSendReply={sendReply}
            />
          </section>
        ) : (
          <>
            {/* 1. Compact Dark Slate (#161822) Help-Desk Highlight Banner */}
            <section className="flex flex-col justify-between gap-3.5 rounded-2xl bg-[#161822] p-4 text-white shadow-sm sm:flex-row sm:items-center sm:p-5">
              <div className="flex items-start gap-3 sm:items-center">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-indigo-300 sm:h-11 sm:w-11">
                  <Headphones size={20} />
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-base font-bold tracking-tight text-white sm:text-lg">{amritStaticT("Support & Help Desk")}</h1>
                    <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                      Amrit Jal Care
                    </span>
                  </div>

                  <p className="mt-0.5 text-xs text-slate-400">
                    Raise an issue or track replies from our support team.
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck size={13} className="text-emerald-400" />
                      Dedicated resolution
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock size={13} className="text-amber-400" />
                      Real-time thread updates
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleOpenCreate}
                className="hidden h-10 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-600/30 transition hover:bg-indigo-500 active:scale-[0.98] sm:inline-flex"
              >
                <Plus size={16} />
                <span>New Ticket</span>
              </button>
            </section>

            {/* 2. Support Stats Overview */}
            <section data-aj-mobile-summary className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs sm:p-4">
              <SupportStats tickets={tickets} />
            </section>

            {/* 3. Ticket List */}
            <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs sm:p-4">
              <TicketList
                tickets={tickets}
                loading={loading}
                onSelectTicket={openTicket}
              />
            </section>

            {/* 4. Compact Help Note */}
            <section className="flex items-center gap-2.5 rounded-2xl border border-indigo-100/90 bg-indigo-50/60 px-3.5 py-2.5 text-xs text-slate-600">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-2xs">
                <LifeBuoy size={15} />
              </span>
              <p className="leading-relaxed">
                Include your invoice number or delivery date for faster
                resolution. Tap any ticket to view replies.
              </p>
            </section>
          </>
        )}

        {/* Create Ticket Modal */}
        <CreateTicketForm
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          onSubmit={handleCreateTicket}
          submitting={submitting}
        />
      </div>

      {/* Mobile Floating Action Button */}
      {!selectedTicket && (
        <button
          type="button"
          onClick={handleOpenCreate}
          aria-label={amritStaticT("Raise a new support ticket")}
          className="fixed bottom-5 right-4 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-indigo-600 px-4 text-xs font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-700 active:scale-95 sm:hidden"
        >
          <Plus size={18} />
          <span>New Ticket</span>
        </button>
      )}
    </main>
  );
}
