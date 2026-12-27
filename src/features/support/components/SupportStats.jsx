import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useMemo } from "react";
import {
  MessageSquareText,
  Clock,
  Loader2,
  CheckCircle2,
} from "lucide-react";

export default function SupportStats({ tickets = [] }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const stats = useMemo(() => {
    const list = Array.isArray(tickets) ? tickets : [];

    return list.reduce(
      (acc, ticket) => {
        const status = String(ticket?.status || "open")
          .trim()
          .toLowerCase();

        acc.total += 1;

        if (status === "resolved" || status === "closed") {
          acc.resolved += 1;
        } else if (
          status === "in_progress" ||
          status === "in-progress" ||
          status === "processing"
        ) {
          acc.inProgress += 1;
        } else {
          acc.open += 1;
        }

        return acc;
      },
      { total: 0, open: 0, inProgress: 0, resolved: 0 }
    );
  }, [tickets]);

  const items = [
    {
      label: "Total Tickets",
      value: stats.total,
      icon: MessageSquareText,
      iconWrap: "bg-indigo-50 text-indigo-600",
      valueColor: "text-slate-900",
    },
    {
      label: "Open",
      value: stats.open,
      icon: Clock,
      iconWrap: "bg-amber-50 text-amber-600",
      valueColor: "text-amber-600",
    },
    {
      label: "In Progress",
      value: stats.inProgress,
      icon: Loader2,
      iconWrap: "bg-blue-50 text-blue-600",
      valueColor: "text-blue-600",
    },
    {
      label: "Resolved",
      value: stats.resolved,
      icon: CheckCircle2,
      iconWrap: "bg-emerald-50 text-emerald-600",
      valueColor: "text-emerald-600",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-200/70 bg-[#faf8f5]/75 px-3 py-2.5 transition hover:border-indigo-200/80 hover:bg-[#faf8f5]"
          >
            <div className="min-w-0">
              <p className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {amritStaticT(item.label)}
              </p>
              <p
                className={`mt-1 text-lg font-extrabold tabular-nums leading-none sm:text-xl ${item.valueColor}`}
              >
                {item.value}
              </p>
            </div>

            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${item.iconWrap}`}
            >
              <Icon size={15} />
            </span>
          </div>
        );
      })}
    </div>
  );
}
