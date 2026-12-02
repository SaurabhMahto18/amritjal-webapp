
import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  X,
  Plus,
  Headphones,
  RefreshCw,
  MessageSquareText,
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
    refreshing,
    error,
    success,
    loadTickets,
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

  const handleRefresh = async () => {
    clearMessages();

    try {
      // Use returned data instead of stale React state.
      const refreshedTickets = await loadTickets({ silent: true });

      if (selectedTicket?.id) {
        const refreshedTicket = refreshedTickets?.find(
          (ticket) => ticket.id === selectedTicket.id
        );

        if (refreshedTicket) {
          await openTicket(refreshedTicket);
        }
      }
    } catch {
      // Error is handled by the hook.
    }
  };

  return (
    <main className="min-h-full bg-slate-50 px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[1340px] space-y-6">

        {/* Page heading */}
        <section className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-slate-200 bg-white text-slate-700">
              <Headphones size={21} strokeWidth={1.8} />
            </div>

            <div>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                Help & Assistance
              </p>

              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">
                Support & Complaints
              </h1>

              <p className="mt-1 max-w-xl text-sm text-slate-500">
                Raise an issue, track your requests and communicate with our support team.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex h-10 items-center justify-center gap-2 border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={refreshing ? "animate-spin" : ""}
              />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => {
                clearMessages();
                setCreateOpen(true);
              }}
              className="inline-flex h-10 items-center justify-center gap-2 bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-700"
            >
              <Plus size={16} />
              New Ticket
            </button>
          </div>
        </section>

        {/* Notifications */}
        <div className="space-y-3">
          {error && (
            <div
              role="alert"
              className="flex items-start justify-between gap-3 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              <div className="flex items-start gap-2">
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>

              <button
                type="button"
                onClick={clearMessages}
                aria-label="Dismiss error"
                className="shrink-0 text-red-500 hover:text-red-700"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="flex items-start justify-between gap-3 border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
            >
              <div className="flex items-start gap-2">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
                <p>{success}</p>
              </div>

              <button
                type="button"
                onClick={clearMessages}
                aria-label="Dismiss success message"
                className="shrink-0 text-emerald-600 hover:text-emerald-800"
              >
                <X size={17} />
              </button>
            </div>
          )}
        </div>

        {/* Ticket detail */}
        {selectedTicket ? (
          <div className="space-y-4">
            <TicketDetails
              ticket={selectedTicket}
              messages={messages}
              loading={detailLoading}
              replying={replying}
              onBack={closeTicket}
              onSendReply={sendReply}
            />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Overview */}
            <section>
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Support Overview
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Summary of your support requests
                  </p>
                </div>
              </div>

              <SupportStats tickets={tickets} />
            </section>

            {/* Tickets */}
            <section className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Your Support Tickets
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    View and manage your submitted requests.
                  </p>
                </div>

                <div className="hidden items-center gap-2 text-xs text-slate-500 sm:flex">
                  <MessageSquareText size={15} />
                  {tickets.length} {tickets.length === 1 ? "Request" : "Requests"}
                </div>
              </div>

              <TicketList
                tickets={tickets}
                loading={loading}
                onSelectTicket={openTicket}
                onRefresh={handleRefresh}
              />
            </section>
          </div>
        )}

        {/* Create ticket modal */}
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
