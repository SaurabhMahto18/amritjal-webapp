import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  RefreshCw,
  Search,
  X,
} from "lucide-react";

const PAGE_SIZE = 15;

function formatMoney(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getTransactionType(transaction) {
  return String(transaction.type || transaction.transaction_type || "")
    .trim()
    .toLowerCase();
}

function getDescription(transaction) {
  return (
    transaction.description ||
    transaction.notes ||
    transaction.reference ||
    transaction.reference_number ||
    "Ledger transaction"
  );
}

function getDebit(transaction) {
  return Number(transaction.debit ?? 0) || 0;
}

function getCredit(transaction) {
  return Number(transaction.credit ?? 0) || 0;
}

function getBalance(transaction) {
  const value = transaction.balance ?? transaction.running_balance;
  return value === undefined || value === null ? null : Number(value);
}

function escapeCsv(value) {
  const text = String(value ?? "");
  const safeText = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replace(/"/g, '""')}"`;
}

function exportTransactions(transactions) {
  const headers = [
    "Date",
    "Customer",
    "Description",
    "Type",
    "Debit (INR)",
    "Credit (INR)",
    "Balance (INR)",
    "Reference",
  ];

  const rows = transactions.map((transaction) => [
    transaction.date || transaction.transaction_date || "",
    transaction.customerName || transaction.customer_name || "",
    getDescription(transaction),
    getTransactionType(transaction),
    getDebit(transaction),
    getCredit(transaction),
    getBalance(transaction) ?? "",
    transaction.reference || transaction.reference_number || "",
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map(escapeCsv).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `amrit-jal-ledger-${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function TypeBadge({ type }) {
  const normalizedType = type || "transaction";

  const isCredit =
    normalizedType === "credit" ||
    normalizedType === "payment" ||
    normalizedType === "received";

  const isDebit =
    normalizedType === "debit" || normalizedType === "delivery";

  const styles = isCredit
    ? "bg-emerald-50 text-emerald-700 ring-emerald-200/80"
    : isDebit
    ? "bg-rose-50 text-rose-700 ring-rose-200/80"
    : "bg-slate-100 text-slate-600 ring-slate-200";

  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-0.5 text-[10px] font-bold capitalize ring-1 ring-inset ${styles}`}
    >
      {isCredit ? (
        <ArrowDownLeft size={10} />
      ) : isDebit ? (
        <ArrowUpRight size={10} />
      ) : null}
      <span>{normalizedType.replaceAll("_", " ")}</span>
    </span>
  );
}

function EmptyState({ search, onClear }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <div className="flex flex-col items-center px-5 py-12 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5]">
        <BookOpen size={22} />
      </div>

      <h3 className="mt-3 text-sm font-extrabold text-[#20223A]">
        {search ? amritStaticT("No matching transactions") : amritStaticT("No transactions available")}
      </h3>

      <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
        {search
          ? "Try another search term or clear your search."
          : "Ledger transactions will appear here when records are available."}
      </p>

      {search && onClear && (
        <button
          type="button"
          onClick={onClear}
          className="mt-3.5 inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-white px-3.5 text-xs font-bold text-[#20223A] hover:bg-[#FAF9F5]"
        >
          <X size={13} />
          <span>Clear Search</span>
        </button>
      )}
    </div>
  );
}

export default function LedgerTable({
  transactions = [],
  loading = false,
  error = "",
  onRetry,
  onViewTransaction,
  pageSize = PAGE_SIZE,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const safeTransactions = Array.isArray(transactions) ? transactions : [];

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return safeTransactions;

    return safeTransactions.filter((transaction) => {
      const searchableValues = [
        getDescription(transaction),
        getTransactionType(transaction),
        transaction.reference,
        transaction.reference_number,
        transaction.customer_name,
        transaction.customerName,
      ];

      return searchableValues.some((value) =>
        String(value ?? "").toLowerCase().includes(query)
      );
    });
  }, [safeTransactions, search]);

  const safePageSize =
    Number.isFinite(Number(pageSize)) && Number(pageSize) > 0
      ? Math.floor(Number(pageSize))
      : PAGE_SIZE;

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTransactions.length / safePageSize)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleTransactions = filteredTransactions.slice(
    (currentPage - 1) * safePageSize,
    currentPage * safePageSize
  );

  const totals = useMemo(
    () =>
      filteredTransactions.reduce(
        (result, transaction) => ({
          debit: result.debit + getDebit(transaction),
          credit: result.credit + getCredit(transaction),
        }),
        { debit: 0, credit: 0 }
      ),
    [filteredTransactions]
  );

  function updateSearch(value) {
    setSearch(value);
    setPage(1);
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white text-[#20223A] shadow-2xs">
      {/* COMPACT TOOLBAR + TOTALS STRIP */}
      <div className="border-b border-[#E6E3DC] bg-[#FAF9F5]/75 p-3 sm:px-5 sm:py-3.5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <h2 className="text-sm font-extrabold text-[#20223A] sm:text-base">{amritStaticT("Ledger Entries")}</h2>
            <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-[#4F46E5] ring-1 ring-indigo-200/70">
              {filteredTransactions.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1 sm:w-64">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => updateSearch(event.target.value)}
                placeholder={amritStaticT("Quick filter list...")}
                aria-label={amritStaticT("Search ledger transactions")}
                className="h-9 w-full rounded-xl border border-[#E6E3DC] bg-white pl-8.5 pr-7 text-xs font-medium text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-100"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => updateSearch("")}
                  aria-label={amritStaticT("Clear quick filter")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#20223A]"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => exportTransactions(filteredTransactions)}
              disabled={filteredTransactions.length === 0}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-white px-3 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Download size={14} />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {/* Compact 2-Column Debit/Credit Totals Bar */}
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200/70 bg-rose-50/60 px-3 py-2">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-rose-700">
              <ArrowUpRight size={13} />
              <span>{amritStaticT("Debit")}</span>
            </span>
            <strong className="truncate text-xs font-extrabold tabular-nums text-rose-700 sm:text-sm">
              {formatMoney(totals.debit)}
            </strong>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200/70 bg-emerald-50/60 px-3 py-2">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              <ArrowDownLeft size={13} />
              <span>{amritStaticT("Credit")}</span>
            </span>
            <strong className="truncate text-xs font-extrabold tabular-nums text-emerald-700 sm:text-sm">
              {formatMoney(totals.credit)}
            </strong>
          </div>
        </div>
      </div>

      {error ? (
        <div className="p-4 sm:p-5">
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700 sm:text-sm"
          >
            <p className="font-bold">Unable to load ledger transactions</p>
            <p className="mt-1">{error}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-800"
              >
                <RefreshCw size={13} />
                <span>{amritStaticT("Try Again")}</span>
              </button>
            )}
          </div>
        </div>
      ) : loading ? (
        <div className="space-y-2.5 p-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-11 animate-pulse rounded-xl bg-[#FAF9F5]"
            />
          ))}
        </div>
      ) : filteredTransactions.length === 0 ? (
        <EmptyState search={search} onClear={() => updateSearch("")} />
      ) : (
        <>
          {/* MOBILE TRANSACTION CARDS */}
          <ResponsiveOnly at="md" wide={false}>{()=>(<div data-jv-motion-list="true" className="divide-y divide-[#E6E3DC]/70 md:hidden">
            {visibleTransactions.map((transaction, index) => {
              const transactionId =
                transaction.id ?? `${currentPage}-${index}`;
              const date =
                transaction.date || transaction.transaction_date;
              const balance = getBalance(transaction);
              const debit = getDebit(transaction);
              const credit = getCredit(transaction);
              const customerName =
                transaction.customerName || transaction.customer_name;

              return (
                <article key={transactionId} className="px-3.5 py-3">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      {customerName && (
                        <p className="truncate text-[13px] font-extrabold leading-tight text-[#20223A]">
                          {customerName}
                        </p>
                      )}

                      <p
                        className={`truncate ${
                          customerName
                            ? "mt-0.5 text-xs font-medium text-slate-600"
                            : "text-[13px] font-extrabold text-[#20223A]"
                        }`}
                      >
                        {getDescription(transaction)}
                      </p>

                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
                        <span>{formatDate(date)}</span>
                        <TypeBadge type={getTransactionType(transaction)} />
                      </div>
                    </div>

                    <div className="flex shrink-0 items-start gap-2">
                      <div className="text-right">
                        {debit > 0 ? (
                          <p className="text-xs font-extrabold tabular-nums text-rose-600">
                            +{formatMoney(debit)}
                          </p>
                        ) : credit > 0 ? (
                          <p className="text-xs font-extrabold tabular-nums text-emerald-700">
                            −{formatMoney(credit)}
                          </p>
                        ) : (
                          <p className="text-xs font-bold text-slate-400">—</p>
                        )}

                        <p className="mt-0.5 text-[10px] font-bold tabular-nums text-[#20223A]">
                          {balance === null ? "—" : `Bal: ${formatMoney(balance)}`}
                        </p>
                      </div>

                      {onViewTransaction && (
                        <button
                          type="button"
                          onClick={() => onViewTransaction(transaction)}
                          aria-label={amritStaticT("View transaction")}
                          className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] text-slate-600"
                        >
                          <Eye size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>)}</ResponsiveOnly>

          {/* DESKTOP TRANSACTION TABLE */}
          <ResponsiveOnly at="md" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-[#E6E3DC] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">{amritStaticT("Date")}</th>
                  <th className="px-4 py-3">{amritStaticT("Description")}</th>
                  <th className="px-4 py-3">{amritStaticT("Type")}</th>
                  <th className="px-4 py-3 text-right">{amritStaticT("Debit")}</th>
                  <th className="px-4 py-3 text-right">{amritStaticT("Credit")}</th>
                  <th className="px-4 py-3 text-right">{amritStaticT("Balance")}</th>
                  <th className="px-4 py-3 text-right" />
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E6E3DC]/70">
                {visibleTransactions.map((transaction, index) => {
                  const transactionId =
                    transaction.id ?? `${currentPage}-${index}`;
                  const balance = getBalance(transaction);
                  const debit = getDebit(transaction);
                  const credit = getCredit(transaction);
                  const customerName =
                    transaction.customerName || transaction.customer_name;

                  return (
                    <tr
                      key={transactionId}
                      className="transition hover:bg-[#FAF9F5]/80"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                        {formatDate(
                          transaction.date || transaction.transaction_date
                        )}
                      </td>

                      <td className="max-w-xs px-4 py-3">
                        {customerName && (
                          <p className="text-xs font-extrabold text-[#4F46E5]">
                            {customerName}
                          </p>
                        )}
                        <p className="break-words font-bold text-[#20223A]">
                          {getDescription(transaction)}
                        </p>

                        {(transaction.reference ||
                          transaction.reference_number) && (
                          <p className="mt-0.5 text-[11px] text-slate-400">{amritStaticT("Ref:")}{" "}
                            {transaction.reference ||
                              transaction.reference_number}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <TypeBadge type={getTransactionType(transaction)} />
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums text-rose-600">
                        {debit > 0 ? formatMoney(debit) : "—"}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums text-emerald-700">
                        {credit > 0 ? formatMoney(credit) : "—"}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right font-extrabold tabular-nums text-[#20223A]">
                        {balance === null ? "—" : formatMoney(balance)}
                      </td>

                      <td className="px-4 py-3 text-right">
                        {onViewTransaction && (
                          <button
                            type="button"
                            onClick={() => onViewTransaction(transaction)}
                            aria-label={amritStaticT("View transaction details")}
                            className="inline-flex size-8 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5]"
                          >
                            <Eye size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>)}</ResponsiveOnly>

          {/* COMPACT PAGINATION FOOTER */}
          <div className="flex items-center justify-between gap-2 border-t border-[#E6E3DC] bg-[#FAF9F5] px-3.5 py-2.5 text-xs text-slate-500 sm:px-5">
            <p className="font-medium">
              <strong className="text-[#20223A]">
                {(currentPage - 1) * safePageSize + 1}–
                {Math.min(
                  currentPage * safePageSize,
                  filteredTransactions.length
                )}
              </strong>{" "}{amritStaticT("of") + " "}{filteredTransactions.length}
            </p>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={currentPage === 1}
                className="inline-flex h-8.5 items-center gap-1 rounded-xl border border-[#E6E3DC] bg-white px-2.5 text-xs font-bold text-[#20223A] hover:bg-indigo-50 hover:text-[#4F46E5] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={14} />
                <span className="hidden sm:inline">{amritStaticT("Prev")}</span>
              </button>

              <span className="px-2 text-xs font-extrabold tabular-nums text-[#20223A]">
                {currentPage} / {totalPages}
              </span>

              <button
                type="button"
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
                disabled={currentPage === totalPages}
                className="inline-flex h-8.5 items-center gap-1 rounded-xl border border-[#E6E3DC] bg-white px-2.5 text-xs font-bold text-[#20223A] hover:bg-indigo-50 hover:text-[#4F46E5] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="hidden sm:inline">{amritStaticT("Next")}</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
