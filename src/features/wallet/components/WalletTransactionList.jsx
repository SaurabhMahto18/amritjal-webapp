
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { RefreshCw, Receipt, CalendarDays } from "lucide-react";
import WalletTransactionItem from "./WalletTransactionItem";

export default function WalletTransactionList({
  transactions = [],
  loading,
  error,
  onRetry,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center text-xs text-slate-500">
        <RefreshCw size={18} className="animate-spin text-indigo-600" />
        <span>{amritStaticT("Loading wallet transactions...")}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-4 py-10 text-center">
        <p className="text-xs font-semibold text-rose-600">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700"
          >
            <RefreshCw size={13} />
            <span>{amritStaticT("Retry")}</span>
          </button>
        )}
      </div>
    );
  }

  if (!transactions.length) {
    return (
      <div className="px-4 py-12 text-center">
        <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#faf8f5] text-slate-400">
          <Receipt size={20} />
        </div>
        <p className="text-xs font-bold text-slate-800">
          No wallet transactions found
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500">
          Try adjusting your filters or date range to see entries.
        </p>
      </div>
    );
  }

  const groups = transactions.reduce((result, item) => {
    const dateObj = item.date ? new Date(item.date) : null;
    const dateLabel =
      dateObj && !Number.isNaN(dateObj.getTime())
        ? dateObj.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
        : "Date unavailable";

    if (!result[dateLabel]) result[dateLabel] = [];
    result[dateLabel].push(item);
    return result;
  }, {});

  return (
    <div className="max-h-[70vh] divide-y divide-slate-100 overflow-y-auto">
      {Object.entries(groups).map(([date, items]) => (
        <section key={date} className="pb-3">
          {/* Sticky Warm Ivory Date Header */}
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-[#faf8f5]/95 px-3.5 py-2 backdrop-blur-xs sm:px-4">
            <div className="flex items-center gap-1.5">
              <CalendarDays size={13} className="text-indigo-600" />
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                {date}
              </h3>
            </div>

            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-600">
              {items.length} {items.length === 1 ? amritStaticT("entry") : amritStaticT("entries")}
            </span>
          </div>

          {/* Transaction Items */}
          <div className="space-y-2 px-3 pt-2.5 sm:px-4">
            {items.map((item) => (
              <WalletTransactionItem key={item.id} transaction={item} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
