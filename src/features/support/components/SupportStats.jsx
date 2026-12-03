import {
  MessageSquare,
  Clock3,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
} from "lucide-react";

const STAT_CONFIG = [
  {
    key: "total",
    title: "Total Tickets",
    subtitle: "All support requests",
    icon: MessageSquare,
    iconStyle: "bg-indigo-50 text-indigo-600",
    accent: "from-indigo-500 to-blue-500",
    cardStyle: "border-indigo-100/80",
  },
  {
    key: "open",
    title: "Open Tickets",
    subtitle: "Awaiting response",
    icon: AlertCircle,
    iconStyle: "bg-blue-50 text-blue-600",
    accent: "from-blue-500 to-cyan-500",
    cardStyle: "border-blue-100/80",
  },
  {
    key: "inProgress",
    title: "In Progress",
    subtitle: "Currently being handled",
    icon: Clock3,
    iconStyle: "bg-amber-50 text-amber-600",
    accent: "from-amber-400 to-orange-500",
    cardStyle: "border-amber-100/80",
  },
  {
    key: "resolved",
    title: "Resolved",
    subtitle: "Completed requests",
    icon: CheckCircle2,
    iconStyle: "bg-emerald-50 text-emerald-600",
    accent: "from-emerald-400 to-teal-500",
    cardStyle: "border-emerald-100/80",
  },
];

export default function SupportStats({ tickets = [] }) {
  const stats = {
    total: tickets.length,
    open: tickets.filter((ticket) => ticket.status === "open").length,
    inProgress: tickets.filter(
      (ticket) => ticket.status === "in_progress"
    ).length,
    resolved: tickets.filter(
      (ticket) =>
        ticket.status === "resolved" || ticket.status === "closed"
    ).length,
  };

  const resolutionRate =
    stats.total > 0
      ? Math.round((stats.resolved / stats.total) * 100)
      : 0;

  return (
    <section aria-label="Support ticket statistics" className="space-y-4">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4">
        {STAT_CONFIG.map((item) => {
          const Icon = item.icon;

          return (
            <article
              key={item.key}
              className={`group relative overflow-hidden rounded-2xl border ${item.cardStyle} bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-200/60 sm:p-5`}
            >
              {/* Decorative accent */}
              <div
                className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${item.accent} opacity-80`}
              />

              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500 sm:text-sm">
                    {item.title}
                  </p>

                  <p className="mt-1 text-[11px] text-slate-400">
                    {item.subtitle}
                  </p>
                </div>

                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.iconStyle} transition-transform duration-300 group-hover:scale-110`}
                >
                  <Icon size={19} strokeWidth={2} />
                </div>
              </div>

              <div className="mt-5 flex items-end justify-between gap-2">
                <p className="text-3xl font-bold tracking-tight text-slate-900 sm:text-[34px]">
                  {stats[item.key]}
                </p>

                <div className="mb-1 flex items-center gap-1 rounded-full bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-500">
                  <TrendingUp size={11} />
                  <span>Tickets</span>
                </div>
              </div>

              {/* Bottom progress accent */}
              <div className="mt-4 h-1 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${item.accent} transition-all duration-500`}
                  style={{
                    width: `${
                      stats.total > 0
                        ? Math.min((stats[item.key] / stats.total) * 100, 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </article>
          );
        })}
      </div>

      {/* Resolution Summary */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-gradient-to-r from-slate-50 to-white p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 size={19} />
          </div>

          <div>
            <p className="text-sm font-bold text-slate-800">
              Resolution Overview
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {stats.resolved} out of {stats.total} tickets resolved
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:min-w-[180px]">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-all duration-500"
              style={{ width: `${resolutionRate}%` }}
            />
          </div>

          <span className="min-w-[42px] text-right text-sm font-bold text-emerald-700">
            {resolutionRate}%
          </span>
        </div>
      </div>
    </section>
  );
}