
import {
  Headphones,
  Plus,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

export default function SupportHeader({
  onRefresh,
  onCreateTicket,
  refreshing = false,
}) {
  return (
    <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center bg-cyan-50 text-cyan-700">
          <Headphones size={23} />
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Help & Support
            </h1>

            <span className="inline-flex items-center gap-1 bg-emerald-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
              <ShieldCheck size={12} />
              Business Support
            </span>
          </div>

          <p className="mt-1 max-w-xl text-sm leading-5 text-slate-500">
            Need assistance? Raise a support ticket and track your
            requests directly from your dashboard.
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          aria-label="Refresh support tickets"
          className="inline-flex h-10 items-center justify-center gap-2 border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          <span className="hidden sm:inline">Refresh</span>
        </button>

        <button
          type="button"
          onClick={onCreateTicket}
          className="inline-flex h-10 items-center justify-center gap-2 bg-cyan-700 px-4 text-sm font-semibold text-white transition hover:bg-cyan-800"
        >
          <Plus size={17} />
          Raise Ticket
        </button>
      </div>
    </header>
  );
}
