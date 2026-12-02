
import {
  MessageSquare,
  Clock3,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

const STAT_CONFIG = [
  {
    key: "total",
    title: "Total Tickets",
    icon: MessageSquare,
    iconStyle: "bg-cyan-50 text-cyan-700",
  },
  {
    key: "open",
    title: "Open",
    icon: AlertCircle,
    iconStyle: "bg-blue-50 text-blue-700",
  },
  {
    key: "inProgress",
    title: "In Progress",
    icon: Clock3,
    iconStyle: "bg-amber-50 text-amber-700",
  },
  {
    key: "resolved",
    title: "Resolved",
    icon: CheckCircle2,
    iconStyle: "bg-emerald-50 text-emerald-700",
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

  return (
    <section aria-label="Support ticket statistics">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {STAT_CONFIG.map((item) => {
          const Icon = item.icon;

          return (
            <article
              key={item.key}
              className="border border-slate-200 bg-white p-4 transition hover:border-slate-300 sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-500 sm:text-sm">
                  {item.title}
                </p>

                <div
                  className={`flex size-9 shrink-0 items-center justify-center ${item.iconStyle}`}
                >
                  <Icon size={18} />
                </div>
              </div>

              <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {stats[item.key]}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
