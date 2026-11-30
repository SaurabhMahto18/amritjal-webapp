import { IndianRupee, TrendingUp, Wallet } from "lucide-react";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

export default function RevenueSummary({
  totalRevenue = 0,
  totalCollected = 0,
  outstandingAmount = 0,
  loading = false,
}) {
  const summaries = [
    {
      title: "Total Revenue",
      amount: totalRevenue,
      description: "Value of recorded deliveries",
      icon: TrendingUp,
      iconClass: "bg-sky-50 text-sky-700",
    },
    {
      title: "Total Collected",
      amount: totalCollected,
      description: "Payments received",
      icon: IndianRupee,
      iconClass: "bg-teal-50 text-teal-700",
    },
    {
      title: "Outstanding Amount",
      amount: outstandingAmount,
      description: "Amount pending collection",
      icon: Wallet,
      iconClass: "bg-amber-50 text-amber-700",
    },
  ];

  return (
    <section
      aria-label="Revenue summary"
      className="grid grid-cols-1 gap-3.5 sm:grid-cols-3 sm:gap-5"
    >
      {summaries.map((summary) => {
        const Icon = summary.icon;

        return (
          <div
            key={summary.title}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition-all duration-150 hover:border-slate-300 hover:shadow-sm sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-slate-500 sm:text-sm">
                  {summary.title}
                </p>

                {loading ? (
                  <div className="mt-2 h-7 w-28 animate-pulse rounded-lg bg-slate-200 sm:mt-2.5 sm:h-8 sm:w-36" />
                ) : (
                  <p className="mt-1.5 break-words text-xl font-bold tracking-tight text-slate-950 tabular-nums sm:mt-2 sm:text-2xl lg:text-[26px]">
                    {formatCurrency(summary.amount)}
                  </p>
                )}
              </div>

              <div
                className={`shrink-0 rounded-xl p-2.5 sm:p-3 ${summary.iconClass}`}
              >
                <Icon size={22} />
              </div>
            </div>

            <p className="mt-2.5 truncate text-xs text-slate-400 sm:mt-3 sm:text-[13px]">
              {summary.description}
            </p>
          </div>
        );
      })}
    </section>
  );
}