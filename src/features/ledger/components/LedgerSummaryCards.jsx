import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { Scale, TrendingDown, TrendingUp, Wallet } from "lucide-react";

const DEFAULT_CURRENCY = "INR";

function formatMoney(value, currency = DEFAULT_CURRENCY) {
  const amount = Number(value);

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

function SummaryCard({
  title,
  amount,
  subtitle,
  icon: Icon,
  tone = "indigo",
  currency = DEFAULT_CURRENCY,
}) {
  const isInk = tone === "ink";

  const styles = {
    ink: {
      card: "border-[#20223A] bg-[#20223A] text-white shadow-sm",
      title: "text-indigo-200",
      value: "text-amber-400",
      subtitle: "text-slate-300",
      icon: "bg-white/10 text-indigo-200",
    },
    indigo: {
      card: "border-[#E6E3DC] bg-white text-[#20223A] shadow-2xs",
      title: "text-slate-500",
      value: "text-[#20223A]",
      subtitle: "text-slate-400",
      icon: "bg-indigo-50 text-[#4F46E5]",
    },
    rose: {
      card: "border-[#E6E3DC] bg-white text-[#20223A] shadow-2xs",
      title: "text-slate-500",
      value: "text-rose-600",
      subtitle: "text-slate-400",
      icon: "bg-rose-50 text-rose-600",
    },
    emerald: {
      card: "border-[#E6E3DC] bg-white text-[#20223A] shadow-2xs",
      title: "text-slate-500",
      value: "text-emerald-700",
      subtitle: "text-slate-400",
      icon: "bg-emerald-50 text-emerald-600",
    },
  };

  const current = styles[tone] || styles.indigo;

  return (
    <article
      className={`min-w-0 rounded-2xl border p-3.5 transition sm:p-4 ${current.card}`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <p
            className={`text-[10px] font-bold uppercase tracking-wider sm:text-[11px] ${current.title}`}
          >
            {title}
          </p>

          <p
            className={`mt-1 break-words text-base font-extrabold tabular-nums tracking-tight sm:text-xl lg:text-2xl ${current.value}`}
          >
            {formatMoney(amount, currency)}
          </p>

          {subtitle && (
            <p className={`mt-1 truncate text-[11px] ${current.subtitle}`}>
              {subtitle}
            </p>
          )}
        </div>

        <div
          className={`flex size-9 shrink-0 items-center justify-center rounded-xl sm:size-10 ${current.icon}`}
        >
          <Icon size={18} strokeWidth={2} />
        </div>
      </div>
    </article>
  );
}

export default function LedgerSummaryCards({
  openingBalance = 0,
  totalDebit = 0,
  totalCredit = 0,
  closingBalance,
  currency = DEFAULT_CURRENCY,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const opening = Number(openingBalance) || 0;
  const debit = Number(totalDebit) || 0;
  const credit = Number(totalCredit) || 0;

  const closing =
    closingBalance !== undefined && closingBalance !== null
      ? Number(closingBalance) || 0
      : opening + debit - credit;

  const cards = [
    {
      key: "opening",
      title: "Opening Balance",
      amount: opening,
      subtitle: "Carried forward",
      icon: Wallet,
      tone: "indigo",
    },
    {
      key: "debit",
      title: "Total Debit",
      amount: debit,
      subtitle: "Billed & charges",
      icon: TrendingDown,
      tone: "rose",
    },
    {
      key: "credit",
      title: "Total Credit",
      amount: credit,
      subtitle: "Payments received",
      icon: TrendingUp,
      tone: "emerald",
    },
    {
      key: "closing",
      title: "Closing Balance",
      amount: closing,
      subtitle: "Net outstanding",
      icon: Scale,
      tone: "ink",
    },
  ];

  return (
    <section
      aria-label={amritStaticT("Ledger summary")}
      className="grid grid-cols-2 gap-2.5 sm:gap-3.5 xl:grid-cols-4"
    >
      {cards.map((card) => (
        <SummaryCard
          key={card.key}
          title={card.title}
          amount={card.amount}
          subtitle={card.subtitle}
          icon={card.icon}
          tone={card.tone}
          currency={currency}
        />
      ))}
    </section>
  );
}
