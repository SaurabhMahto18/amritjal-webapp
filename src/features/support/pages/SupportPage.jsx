import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  X,
  Plus,
  MessageSquareText,
  Headphones,
  ArrowUpRight,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import SupportStats from "../components/SupportStats";
import CreateTicketForm from "../components/CreateTicketForm";
import TicketList from "../components/TicketList";
import TicketDetails from "../components/TicketDetails";

import { useSupportTickets } from "../hooks/useSupportTickets";

export default function SupportPage() {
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

  const handleCreateTicket = async (values) => {
    await createTicket(values);
    setCreateOpen(false);
  };

  return (
    <main className="min-h-full bg-[#f6f8fc] px-3 py-4 sm:px-5 sm:py-6 lg:px-8">
      <div className="mx-auto w-full max-w-[1340px] space-y-5">

        {/* Notifications */}
        <div className="space-y-3">
          {error && (
            <div
              role="alert"
              className="flex items-start justify-between gap-3 rounded-2xl border border-red-200 bg-white px-4 py-3.5 shadow-sm"
            >
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <AlertCircle size={18} />
                </div>
                <p className="pt-1 text-sm text-red-700">{error}</p>
              </div>

              <button
                type="button"
                onClick={clearMessages}
                aria-label="Dismiss error"
                className="shrink-0 rounded-xl p-2 text-red-500 transition hover:bg-red-50"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-white px-4 py-3.5 shadow-sm"
            >
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <CheckCircle2 size={18} />
                </div>
                <p className="pt-1 text-sm text-emerald-700">{success}</p>
              </div>

              <button
                type="button"
                onClick={clearMessages}
                aria-label="Dismiss success message"
                className="shrink-0 rounded-xl p-2 text-emerald-600 transition hover:bg-emerald-50"
              >
                <X size={17} />
              </button>
            </div>
          )}
        </div>

        {/* Ticket Detail */}
        {selectedTicket ? (
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5">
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
            {/* Support Banner */}
            <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-5 text-white shadow-lg shadow-slate-900/10 sm:p-7 lg:p-8">
              <div className="pointer-events-none absolute -right-16 -top-24 -z-10 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-28 right-1/3 -z-10 h-64 w-64 rounded-full bg-blue-400/10 blur-3xl" />

              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                <div className="min-w-0 max-w-2xl">
                  <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-200">
                    <Sparkles size={13} />
                    Help Center
                  </div>

                  <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    How can we help you?
                  </h1>

                  <p className="mt-2 max-w-lg text-sm leading-6 text-slate-300 sm:text-base">
                    Have a question or facing an issue? Create a support
                    request and our team will help you resolve it.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      clearMessages();
                      setCreateOpen(true);
                    }}
                    className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-slate-900 shadow-lg transition hover:bg-slate-100 active:scale-[0.98]"
                  >
                    <Plus size={17} />
                    Raise a Support Ticket
                    <ArrowUpRight size={15} />
                  </button>
                </div>

                <div className="hidden shrink-0 sm:flex">
                  <div className="flex h-28 w-28 items-center justify-center rounded-3xl border border-white/15 bg-white/10 shadow-inner backdrop-blur-sm">
                    <Headphones
                      size={54}
                      strokeWidth={1.3}
                      className="text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-xs text-slate-300">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck size={15} className="text-emerald-400" />
                  Dedicated Support
                </span>
                <span className="inline-flex items-center gap-2">
                  <MessageSquareText size={15} className="text-blue-300" />
                  Track Your Requests
                </span>
              </div>
            </section>

            {/* Support Statistics */}
            <section className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <div>
                  <h2 className="text-base font-bold tracking-tight text-slate-900">
                    Support Overview
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Your support activity at a glance
                  </p>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-sm">
                  <MessageSquareText size={18} />
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5">
                <SupportStats tickets={tickets} />
              </div>
            </section>

            {/* Ticket List */}
            <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">

              <div className="rounded-b-3xl p-3 sm:p-5">
                <TicketList
                  tickets={tickets}
                  loading={loading}
                  onSelectTicket={openTicket}
                />
              </div>
            </section>

            {/* Help Note */}
            <section className="flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-indigo-600 shadow-sm">
                <Headphones size={19} />
              </div>

              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-800">
                  Need assistance?
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-600">
                  Create a ticket with your issue details. You can open your
                  submitted ticket anytime to view replies and continue the
                  conversation.
                </p>
              </div>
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
    </main>
  );
}