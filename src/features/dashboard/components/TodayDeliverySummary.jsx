import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";

import { Droplets, IndianRupee, PackageCheck } from "lucide-react";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatNumber = (count) =>
  new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Number(count) || 0);

export default function TodayDeliverySummary({
  totalDeliveries = 0,
  totalJars = 0,
  totalAmount = 0,
  loading = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const summaries = [
    {
      title: "Today's Deliveries",
      value: formatNumber(totalDeliveries),
      description: "Delivery entries recorded today",
      icon: PackageCheck,
      accent: "from-sky-500 to-blue-600",
      iconBg: "bg-sky-50",
      iconColor: "text-sky-700",
    },
    {
      title: "Jars Delivered",
      value: formatNumber(totalJars),
      description: "Total jars delivered today",
      icon: Droplets,
      accent: "from-teal-500 to-cyan-600",
      iconBg: "bg-teal-50",
      iconColor: "text-teal-700",
    },
    {
      title: "Today's Delivery Value",
      value: formatCurrency(totalAmount),
      description: "Value of today's deliveries",
      icon: IndianRupee,
      accent: "from-emerald-500 to-teal-600",
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-700",
    },
  ];

  return (
    <section
      aria-label={amritStaticT("Today's delivery summary")}
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3"
    >
      {summaries.map((summary) => {
        const Icon = summary.icon;

        return (
          <article
            key={summary.title}
            className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md sm:p-5"
          >
            {/* Top accent */}
            <div
              className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${summary.accent}`}
            />

            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold tracking-wide text-slate-500 sm:text-sm">
                  {summary.title}
                </p>

                {loading ? (
                  <div className="mt-3 h-8 w-28 animate-pulse rounded-lg bg-slate-100 sm:h-9 sm:w-36" />
                ) : (
                  <p className="mt-2 break-words text-xl font-bold tracking-tight text-[#0B2134] tabular-nums sm:text-2xl lg:text-[26px]">
                    {summary.value}
                  </p>
                )}
              </div>

              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${summary.iconBg} ${summary.iconColor} transition-transform duration-200 group-hover:scale-105 sm:h-12 sm:w-12`}
              >
                <Icon size={21} strokeWidth={2.1} />
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
              <p className="truncate text-xs font-medium text-slate-400 sm:text-[13px]">
                {summary.description}
              </p>
            </div>
          </article>
        );
      })}
    </section>
  );
}
