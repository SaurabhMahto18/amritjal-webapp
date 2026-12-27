import { useLanguage as useAmritStaticLanguage } from "../../../../../i18n/LanguageProvider";
import { UserRound } from "lucide-react";

const amountFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
});

const formatAmount = (value) =>
  amountFormatter.format(Number(value) || 0);

function SummaryMetric({ label, value, tone = "neutral" }) {
  const tones = {
    neutral: {
      card: "border-[#ECEAE2] bg-[#FAF9F5]",
      value: "text-[#20223A]",
    },
    danger: {
      card: "border-rose-200/70 bg-rose-50/60",
      value: "text-rose-700",
    },
    success: {
      card: "border-emerald-200/80 bg-emerald-50/75",
      value: "text-emerald-700",
    },
    info: {
      card: "border-indigo-200/70 bg-[#EEF0FF]/70",
      value: "text-indigo-900",
    },
  };

  const palette = tones[tone] || tones.neutral;

  return (
    <div
      className={`flex min-w-0 items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 transition-colors sm:px-3 sm:py-2.5 ${palette.card}`}
    >
      <span className="truncate text-[10px] sm:text-xs font-semibold text-slate-500">
        {label}
      </span>

      <span
        className={`shrink-0 text-xs sm:text-sm font-extrabold tabular-nums ${palette.value}`}
      >
        {value}
      </span>
    </div>
  );
}

export default function CustomerDetailSummary({
  customer,
  balanceJars = 0,
  dueAmount = 0,
  advanceAmount = 0,
  isAdvance = false,
  dueLabel,
  pastDue = 0,
  currentDue = 0,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const customerName = customer?.name || "Unnamed Customer";
  const customerGroup = customer?.groupName || customer?.group || "Customer";

  const numericDue = Number(dueAmount) || 0;
  const numericAdvance = Number(advanceAmount) || 0;
  const hasAdvance = Boolean(isAdvance) || numericAdvance > 0 || numericDue < 0;
  const resolvedAdvance =
    numericAdvance > 0 ? numericAdvance : Math.abs(numericDue);
  const resolvedDue = Math.max(0, numericDue);

  return (
    <section
      aria-label={amritStaticT("Customer account summary")}
      className="w-full rounded-2xl border border-[#E6E4DD] bg-white p-3 shadow-[0_6px_22px_rgba(32,34,58,0.04)] font-sans text-[#20223A] sm:p-4"
    >
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-indigo-200/70 bg-gradient-to-br from-[#EEF0FF] to-white text-indigo-700 shadow-2xs sm:size-11">
          {customer?.profileImage ? (
            <img
              src={customer.profileImage}
              alt={`${customerName} profile`}
              className="size-full object-cover"
            />
          ) : (
            <UserRound size={20} strokeWidth={1.9} aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h1 className="truncate text-sm sm:text-base font-extrabold tracking-tight text-[#20223A]">
              {customerName}
            </h1>
            {customer?.code && (
              <span className="shrink-0 rounded-md border border-[#ECEAE2] bg-[#FAF9F5] px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold text-slate-500 tabular-nums">
                #{customer.code}
              </span>
            )}
            {hasAdvance && (
              <span className="shrink-0 rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold text-emerald-700 tabular-nums">
                Advance +₹{formatAmount(resolvedAdvance)}
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-[11px] sm:text-xs font-medium text-slate-500">
            {customerGroup}
            {customer?.phone ? ` · ${customer.phone}` : ""}
          </p>
        </div>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:mt-3 sm:grid-cols-4 sm:gap-2.5">
        <SummaryMetric
          label="Balance Jar"
          value={formatAmount(balanceJars)}
          tone="info"
        />
        {hasAdvance ? (
          <SummaryMetric
            label={dueLabel || "Advance Paid"}
            value={`+₹${formatAmount(resolvedAdvance)}`}
            tone="success"
          />
        ) : (
          <SummaryMetric
            label={dueLabel || "Due Amount"}
            value={`₹${formatAmount(resolvedDue)}`}
            tone="danger"
          />
        )}
        <SummaryMetric
          label="Past Due"
          value={`₹${formatAmount(pastDue)}`}
        />
        <SummaryMetric
          label="Current Due"
          value={`₹${formatAmount(currentDue)}`}
        />
      </div>
    </section>
  );
}
