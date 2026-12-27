
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { ArrowDownLeft, ArrowUpRight, Clock } from "lucide-react";

export default function WalletTransactionItem({ transaction }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const incoming = transaction.type === "in";
  const outgoing = transaction.type === "out";

  const dateObj = transaction.date ? new Date(transaction.date) : null;
  const validDate = dateObj && !Number.isNaN(dateObj.getTime());

  const formattedAmount = Number(transaction.amount || 0).toLocaleString(
    "en-IN",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }
  );

  return (
    <article className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 transition hover:border-indigo-200/80 hover:bg-[#faf8f5]/70 sm:px-3.5">
      {/* Left Icon + Details */}
      <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
            incoming
              ? "bg-emerald-50 text-emerald-600"
              : "bg-rose-50 text-rose-600"
          }`}
        >
          {incoming ? (
            <ArrowDownLeft size={17} />
          ) : (
            <ArrowUpRight size={17} />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h4 className="truncate text-xs font-bold text-slate-900 sm:text-[13px]">
              {transaction.title || "Wallet Entry"}
            </h4>
            {transaction.reference && (
              <span className="hidden shrink-0 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600 sm:inline">
                #{transaction.reference}
              </span>
            )}
          </div>

          <p className="mt-0.5 truncate text-[11px] text-slate-500">
            {transaction.description || "Wallet transaction"}
          </p>

          {validDate && (
            <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-slate-400">
              <Clock size={10} />
              <span>
                {dateObj.toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </p>
          )}
        </div>
      </div>

      {/* Right Amount + Type Badge */}
      <div className="shrink-0 text-right">
        <p
          className={`text-xs font-extrabold tabular-nums sm:text-sm ${
            incoming ? "text-emerald-600" : "text-rose-600"
          }`}
        >
          {incoming ? "+" : outgoing ? "−" : ""}₹{formattedAmount}
        </p>

        <span
          className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
            incoming
              ? "bg-emerald-50 text-emerald-700"
              : "bg-rose-50 text-rose-600"
          }`}
        >
          {incoming ? amritStaticT("Credit") : outgoing ? amritStaticT("Debit") : "Entry"}
        </span>
      </div>
    </article>
  );
}
