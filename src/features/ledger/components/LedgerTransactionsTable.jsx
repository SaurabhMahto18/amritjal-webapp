import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  FileText,
  LoaderCircle,
  Phone,
  RefreshCw,
} from "lucide-react";

const PAGE_BATCH_SIZE = 30;

const currency = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function TypePill({ debit, credit, type }) {
  if (debit > 0) {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-rose-50 px-2 py-0.5 text-[10px] font-bold capitalize text-rose-700 ring-1 ring-inset ring-rose-200/80">
        <ArrowUpRight size={11} />
        <span>{type || "Debit"}</span>
      </span>
    );
  }

  if (credit > 0) {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-emerald-50 px-2 py-0.5 text-[10px] font-bold capitalize text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
        <ArrowDownLeft size={11} />
        <span>{type || "Credit"}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold capitalize text-slate-600">
      {type || "Entry"}
    </span>
  );
}

export default function LedgerTransactionsTable({
  transactions = [],
  loading = false,
  error = "",
  onRetry,
  showCustomer = true,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [visibleLimit, setVisibleLimit] = useState(PAGE_BATCH_SIZE);

  useEffect(() => {
    setVisibleLimit(PAGE_BATCH_SIZE);
  }, [transactions]);

  const { totalDebit, totalCredit, lastBalance } = useMemo(() => {
    let debit = 0;
    let credit = 0;

    transactions.forEach((tx) => {
      debit += Number(tx.debit || 0);
      credit += Number(tx.credit || 0);
    });

    const lastTx = transactions[transactions.length - 1];
    return {
      totalDebit: debit,
      totalCredit: credit,
      lastBalance: lastTx?.balance ?? 0,
    };
  }, [transactions]);

  const visibleTransactions = useMemo(
    () => transactions.slice(0, visibleLimit),
    [transactions, visibleLimit]
  );

  const hasMore = visibleLimit < transactions.length;
  const emptyColSpan = showCustomer ? 7 : 6;

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white text-[#20223A] shadow-2xs">
      {/* Error state */}
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 border-b border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700 sm:flex-row sm:items-center sm:justify-between sm:text-sm"
        >
          <p>{error}</p>

          {typeof onRetry === "function" && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 self-start rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 sm:self-auto"
            >
              <RefreshCw size={13} />
              <span>{amritStaticT("Try Again")}</span>
            </button>
          )}
        </div>
      )}

      {/* Loading state */}
      {loading ? (
        <div
          className="flex flex-col items-center justify-center gap-2.5 py-14 text-xs font-semibold text-slate-500"
          role="status"
        >
          <LoaderCircle size={22} className="animate-spin text-[#4F46E5]" />
          <span>{amritStaticT("Loading ledger entries...")}</span>
        </div>
      ) : transactions.length === 0 ? (
        /* Empty state */
        <div className="px-5 py-12 text-center">
          <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5]">
            <FileText size={22} />
          </div>

          <h3 className="text-sm font-extrabold text-[#20223A]">
            {error ? amritStaticT("Ledger could not be loaded") : amritStaticT("No transactions found")}
          </h3>

          <p className="mt-1 text-xs text-slate-500">
            {error
              ? "Please try loading the ledger again."
              : "Transactions will appear here when matching records are available."}
          </p>
        </div>
      ) : (
        <>
          {/* COMPACT MOBILE TRANSACTION CARDS */}
          <ResponsiveOnly at="md" wide={false}>{()=>(<div data-jv-motion-list="true" className="divide-y divide-[#E6E3DC]/70 bg-[#FAF9F5]/50 md:hidden">
            {visibleTransactions.map((tx, index) => {
              const debit = Number(tx.debit || 0);
              const credit = Number(tx.credit || 0);

              return (
                <article
                  key={tx.id || tx.reference || `${tx.date}-${index}`}
                  className="bg-white px-3.5 py-3 transition active:bg-[#FAF9F5]"
                >
                  {/* Top Row: Customer/Description + Amount */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      {showCustomer && tx.customerName ? (
                        <p className="truncate text-[13px] font-extrabold leading-tight text-[#20223A]">
                          {tx.customerName}
                        </p>
                      ) : null}

                      <p
                        className={`truncate ${
                          showCustomer && tx.customerName
                            ? "mt-0.5 text-xs font-medium text-slate-600"
                            : "text-[13px] font-extrabold text-[#20223A]"
                        }`}
                      >
                        {tx.description || "Transaction"}
                      </p>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-400">
                        <span>{formatDate(tx.date)}</span>
                        {tx.reference && (
                          <span className="truncate">· Ref: {tx.reference}</span>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      {debit > 0 ? (
                        <p className="text-xs font-extrabold tabular-nums text-rose-600">
                          +{currency(debit)}
                        </p>
                      ) : credit > 0 ? (
                        <p className="text-xs font-extrabold tabular-nums text-emerald-700">
                          −{currency(credit)}
                        </p>
                      ) : (
                        <p className="text-xs font-bold text-slate-400">—</p>
                      )}

                      <div className="mt-1">
                        <TypePill debit={debit} credit={credit} type={tx.type} />
                      </div>
                    </div>
                  </div>

                  {/* Bottom Row: Phone + Running Balance */}
                  <div className="mt-2 flex items-center justify-between border-t border-[#E6E3DC]/60 pt-1.5 text-[11px]">
                    {showCustomer && tx.customerPhone ? (
                      <a
                        href={`tel:${tx.customerPhone}`}
                        className="inline-flex items-center gap-1 font-semibold text-emerald-700"
                      >
                        <Phone size={10} />
                        <span>{tx.customerPhone}</span>
                      </a>
                    ) : (
                      <span className="text-slate-400">{amritStaticT("Running Balance")}</span>
                    )}

                    <span className="font-extrabold tabular-nums text-[#20223A]">
                      {showCustomer && tx.customerPhone ? "Bal: " : ""}
                      {currency(tx.balance)}
                    </span>
                  </div>
                </article>
              );
            })}

            {/* Mobile Totals Strip */}
            <div className="grid grid-cols-3 gap-1 bg-[#20223A] px-3 py-2.5 text-center text-white">
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-wider text-rose-300">{amritStaticT("Total Debit")}</p>
                <p className="mt-0.5 truncate text-xs font-extrabold tabular-nums text-rose-400">
                  {currency(totalDebit)}
                </p>
              </div>
              <div className="min-w-0 border-x border-white/10 px-1">
                <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-300">{amritStaticT("Total Credit")}</p>
                <p className="mt-0.5 truncate text-xs font-extrabold tabular-nums text-emerald-400">
                  {currency(totalCredit)}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-wider text-indigo-200">
                  Closing Bal
                </p>
                <p className="mt-0.5 truncate text-xs font-extrabold tabular-nums text-amber-400">
                  {currency(lastBalance)}
                </p>
              </div>
            </div>
          </div>)}</ResponsiveOnly>

          {/* DESKTOP TABLE */}
          <ResponsiveOnly at="md" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden w-full overflow-x-auto md:block">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="border-b border-[#E6E3DC] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">{amritStaticT("Date")}</th>

                  {showCustomer && <th className="px-4 py-3">{amritStaticT("Customer")}</th>}

                  <th className="px-4 py-3">{amritStaticT("Description")}</th>
                  <th className="px-4 py-3">{amritStaticT("Type")}</th>
                  <th className="px-4 py-3 text-right">{amritStaticT("Debit")}</th>
                  <th className="px-4 py-3 text-right">{amritStaticT("Credit")}</th>
                  <th className="px-4 py-3 text-right">{amritStaticT("Running Balance")}</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E6E3DC]/70">
                {visibleTransactions.map((transaction, index) => {
                  const debit = Number(transaction.debit || 0);
                  const credit = Number(transaction.credit || 0);

                  return (
                    <tr
                      key={
                        transaction.id ||
                        transaction.reference ||
                        `${transaction.date}-${index}`
                      }
                      className="transition hover:bg-[#FAF9F5]/80"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                        {formatDate(transaction.date)}
                      </td>

                      {showCustomer && (
                        <td className="px-4 py-3">
                          <p className="font-bold text-[#20223A]">
                            {transaction.customerName || "—"}
                          </p>

                          {transaction.customerPhone && (
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {transaction.customerPhone}
                            </p>
                          )}
                        </td>
                      )}

                      <td className="max-w-[260px] px-4 py-3">
                        <p className="break-words font-semibold text-[#20223A]">
                          {transaction.description || "Transaction"}
                        </p>

                        {transaction.reference && (
                          <p className="mt-0.5 break-all text-[11px] text-slate-400">{amritStaticT("Ref:") + " "}{transaction.reference}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <TypePill
                          debit={debit}
                          credit={credit}
                          type={transaction.type}
                        />
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums text-rose-600">
                        {debit > 0 ? currency(debit) : "—"}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums text-emerald-700">
                        {credit > 0 ? currency(credit) : "—"}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right font-extrabold tabular-nums text-[#20223A]">
                        {currency(transaction.balance)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>

              <tfoot className="border-t-2 border-[#E6E3DC] bg-[#FAF9F5]">
                <tr className="font-extrabold">
                  <td
                    colSpan={emptyColSpan - 3}
                    className="px-4 py-3.5 text-right text-[#20223A]"
                  >
                    Displayed Totals
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-rose-600">
                    {currency(totalDebit)}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-emerald-700">
                    {currency(totalCredit)}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-[#20223A]">
                    {currency(lastBalance)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>)}</ResponsiveOnly>

          {/* PROGRESSIVE LOAD MORE */}
          {hasMore && (
            <div className="border-t border-[#E6E3DC] bg-white p-3 text-center">
              <button
                type="button"
                onClick={() =>
                  setVisibleLimit((prev) => prev + PAGE_BATCH_SIZE)
                }
                className="inline-flex min-h-9.5 items-center justify-center gap-2 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-5 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5]"
              >{amritStaticT("Load More (")}{transactions.length - visibleLimit}{" " + amritStaticT("remaining)")}</button>
            </div>
          )}

          {/* COMPACT FOOTER */}
          <div className="flex items-center justify-between gap-2 border-t border-[#E6E3DC] bg-[#FAF9F5] px-4 py-2.5 text-[11px] font-medium text-slate-500">
            <span>{amritStaticT("Showing")}{" "}
              <strong className="text-[#20223A]">
                {visibleTransactions.length}
              </strong>{" "}{amritStaticT("of") + " "}{transactions.length} transaction(s)
            </span>
            <span className="text-slate-400">Amounts in INR (₹)</span>
          </div>
        </>
      )}
    </section>
  );
}
