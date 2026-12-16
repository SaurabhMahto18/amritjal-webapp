import { useMemo } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
} from "lucide-react";

function parseLocalDate(value, endOfDay = false) {
  if (!value) return null;
  const date = new Date(`${value}T${endOfDay ? "23:59:59" : "00:00:00"}`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export default function EventSummary({ events = [] }) {
  const stats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let todayCount = 0;
    let upcomingCount = 0;
    let confirmedCount = 0;
    let paidCount = 0;

    events.forEach((event) => {
      const start = parseLocalDate(event.startOn);
      const end = parseLocalDate(event.endOn || event.startOn, true);

      if (start && end) {
        if (start <= today && end >= today) todayCount += 1;
        else if (start > today) upcomingCount += 1;
      }

      const status = String(event.status || "").toLowerCase();
      if (
        status.includes("approved") ||
        status.includes("confirmed") ||
        status.includes("complete")
      ) {
        confirmedCount += 1;
      }

      const payment = String(event.paymentStatus || "").toLowerCase();
      if (payment === "paid") {
        paidCount += 1;
      }
    });

    return {
      total: events.length,
      todayCount,
      upcomingCount,
      confirmedCount,
      paidCount,
    };
  }, [events]);

  const cards = [
    {
      label: "Total Events",
      value: stats.total,
      sub: `${stats.todayCount} happening today`,
      icon: CalendarDays,
      accent: true,
    },
    {
      label: "Upcoming",
      value: stats.upcomingCount,
      sub: "Scheduled ahead",
      icon: Clock3,
      iconBg: "bg-indigo-50 text-[#4F46E5]",
    },
    {
      label: "Confirmed",
      value: stats.confirmedCount,
      sub: "Approved bookings",
      icon: CheckCircle2,
      iconBg: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Paid Events",
      value: stats.paidCount,
      sub: `${Math.max(0, stats.total - stats.paidCount)} pending/unpaid`,
      icon: CreditCard,
      iconBg: "bg-amber-50 text-amber-600",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={`min-w-0 rounded-2xl border p-3 transition sm:p-4 ${
              card.accent
                ? "border-[#20223A] bg-[#20223A] text-white shadow-sm"
                : "border-[#E6E3DC] bg-white text-[#20223A] shadow-2xs"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p
                  className={`truncate text-[10px] font-bold uppercase tracking-wider sm:text-[11px] ${
                    card.accent ? "text-indigo-200" : "text-slate-500"
                  }`}
                >
                  {card.label}
                </p>
                <p
                  className={`mt-1 text-xl font-extrabold tabular-nums tracking-tight sm:text-2xl ${
                    card.accent ? "text-white" : "text-[#20223A]"
                  }`}
                >
                  {card.value}
                </p>
                <p
                  className={`mt-0.5 truncate text-[11px] ${
                    card.accent ? "text-slate-300" : "text-slate-400"
                  }`}
                >
                  {card.sub}
                </p>
              </div>

              <span
                className={`flex size-9 shrink-0 items-center justify-center rounded-xl sm:size-10 ${
                  card.accent ? "bg-white/10 text-indigo-200" : card.iconBg
                }`}
              >
                <Icon size={18} />
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
