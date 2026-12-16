import {
  Activity,
  ArrowDownLeft,
  ArrowDownToLine,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  ReceiptText,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

function SummaryCard({ label, value, helper, icon: Icon, tone = "indigo" }) {
  const tones = {
    indigo: "bg-indigo-50 text-indigo-700 ring-indigo-100",
    rose: "bg-rose-50 text-rose-700 ring-rose-100",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    amber: "bg-amber-50 text-amber-800 ring-amber-100",
  };

  return (
    <article className="rounded-2xl border border-[#E6E4DD] bg-white p-3.5 shadow-[0_6px_20px_rgba(32,34,58,0.035)] transition-all duration-200 hover:border-indigo-200/80 sm:p-4">
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {label}
          </p>
          <p className="mt-1.5 truncate text-base sm:text-xl lg:text-2xl font-extrabold tracking-tight text-[#20223A] tabular-nums">
            {value}
          </p>
          {helper && (
            <p className="mt-0.5 truncate text-[10px] sm:text-xs text-slate-500">
              {helper}
            </p>
          )}
        </div>
        <span
          className={`flex size-8 sm:size-9 shrink-0 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}
        >
          <Icon size={17} aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}

function EmptyState({ searching, onReset }) {
  return (
    <div className="flex flex-col items-center px-5 py-14 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
        <BookOpen size={25} aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-extrabold tracking-tight text-[#20223A]">
        {searching ? "No matching transactions" : "Your ledger is clear"}
      </h3>
      <p className="mt-1.5 max-w-sm text-xs sm:text-sm leading-6 text-slate-500">
        {searching
          ? "Try another keyword or switch the entry filter."
          : "Customer debit and credit entries will appear here automatically once recorded."}
      </p>
      {searching && onReset && (
        <button
          type="button"
          onClick={onReset}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-4 py-2 text-xs font-bold text-[#20223A] transition hover:bg-slate-100 active:scale-95"
        >
          <X size={14} aria-hidden="true" />
          Clear filters
        </button>
      )}
    </div>
  );
}

function TransactionAmount({ value, kind }) {
  const positive = kind === "credit";
  return (
    <span
      className={`whitespace-nowrap text-xs sm:text-sm font-extrabold tabular-nums ${
        positive ? "text-emerald-700" : "text-rose-600"
      }`}
    >
      {positive ? "+" : "−"}
      {money(value)}
    </span>
  );
}

export default function CustomerLedgerTable({
  transactions = [],
  loading = false,
  error = "",
  onRetry,
}) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const records = Array.isArray(transactions) ? transactions : [];

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...records]
      .filter((item) => {
        const matchesSearch =
          !query ||
          [item.date, item.description, item.type, item.reference]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(query));

        const debit = Number(item.debit) || 0;
        const credit = Number(item.credit) || 0;
        const matchesType =
          typeFilter === "all" ||
          (typeFilter === "debit" && debit > 0) ||
          (typeFilter === "credit" && credit > 0);

        return matchesSearch && matchesType;
      })
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  }, [records, search, typeFilter]);

  const totals = useMemo(
    () =>
      filteredTransactions.reduce(
        (result, item) => ({
          debit: result.debit + (Number(item.debit) || 0),
          credit: result.credit + (Number(item.credit) || 0),
        }),
        { debit: 0, credit: 0 }
      ),
    [filteredTransactions]
  );

  const netMovement = totals.credit - totals.debit;

  const exportCsv = () => {
    if (!filteredTransactions.length) return;

    const headers = [
      "Date",
      "Description",
      "Type",
      "Debit",
      "Credit",
      "Running Balance",
      "Reference",
    ];
    const rows = filteredTransactions.map((item) => [
      item.date ?? "",
      item.description ?? "",
      item.type ?? "",
      item.debit ?? 0,
      item.credit ?? 0,
      item.balance ?? "",
      item.reference ?? "",
    ]);

    const escapeCsv = (value) => {
      let text = String(value ?? "");
      if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
      return `"${text.replace(/"/g, '""')}"`;
    };

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "customer-ledger.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="Customer account ledger"
      className="space-y-3.5 sm:space-y-5 font-sans text-[#20223A]"
    >
      {/* EXECUTIVE LEDGER HEADER */}
      <div className="relative overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#2E3154] bg-gradient-to-br from-[#20223A] via-[#282B4A] to-[#1A1C30] p-4 text-white shadow-[0_12px_32px_rgba(32,34,58,0.12)] sm:p-6">
        <div className="pointer-events-none absolute -right-12 -top-12 size-48 rounded-full bg-indigo-500/20 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 size-44 rounded-full bg-violet-500/10 blur-2xl" />

        <div className="relative flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-indigo-500/25 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
              <Activity size={12} aria-hidden="true" />
              Account Statement
            </span>
            <h2 className="mt-2 text-lg sm:text-2xl font-extrabold tracking-tight text-white">
              Customer Ledger
            </h2>
            <p className="mt-1 max-w-xl text-xs sm:text-sm leading-5 text-slate-300">
              Chronological register of recorded debits, credits, and running balances.
            </p>
          </div>

          <button
            type="button"
            onClick={exportCsv}
            disabled={loading || filteredTransactions.length === 0}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 text-xs sm:text-sm font-bold text-[#20223A] shadow-xs transition hover:bg-indigo-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ArrowDownToLine size={16} aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="relative mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-white/10 pt-3 text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <ReceiptText size={13} className="text-indigo-300" aria-hidden="true" />
            <strong className="font-bold text-white">{records.length}</strong> total entries
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <CheckCircle2 size={13} className="text-emerald-400" aria-hidden="true" />
            Live summary synced with filters
          </span>
        </div>
      </div>

      {/* DERIVED SUMMARY CARDS (2x2 on Mobile, 4-col on Desktop) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 xl:grid-cols-4">
        <SummaryCard
          label="Total debit"
          value={money(totals.debit)}
          helper="Charged / deliveries"
          icon={ArrowUpRight}
          tone="rose"
        />
        <SummaryCard
          label="Total credit"
          value={money(totals.credit)}
          helper="Received / payments"
          icon={ArrowDownLeft}
          tone="emerald"
        />
        <SummaryCard
          label="Net movement"
          value={money(Math.abs(netMovement))}
          helper={netMovement >= 0 ? "Credit ahead" : "Debit ahead"}
          icon={Wallet}
          tone="indigo"
        />
        <SummaryCard
          label="Entries shown"
          value={filteredTransactions.length.toLocaleString("en-IN")}
          helper="Matching current view"
          icon={CircleDollarSign}
          tone="amber"
        />
      </div>

      {/* TRANSACTION REGISTER */}
      <div className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]">
        {/* Filter & Search Toolbar */}
        <div className="border-b border-[#F1EFEA] p-3 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
                <ReceiptText size={17} aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-extrabold tracking-tight text-[#20223A]">
                  Transaction Activity
                </h3>
                <p className="text-[11px] text-slate-500">
                  Showing {filteredTransactions.length} of {records.length} entries · newest first
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              {/* Pill Filter Switcher */}
              <div
                role="group"
                aria-label="Filter ledger entries by type"
                className="grid grid-cols-3 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] p-1 sm:inline-flex"
              >
                {[
                  { key: "all", label: "All" },
                  { key: "debit", label: "Debit" },
                  { key: "credit", label: "Credit" },
                ].map((tab) => {
                  const active = typeFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTypeFilter(tab.key)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                        active
                          ? "bg-[#20223A] text-white shadow-2xs"
                          : "text-slate-600 hover:text-[#20223A]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Search Input */}
              <div className="relative min-w-0 sm:w-64">
                <Search
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search description, ref..."
                  aria-label="Search ledger transactions"
                  className="h-9 sm:h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] pl-9 pr-8 text-xs sm:text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/60 hover:text-[#20223A]"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ERROR BANNER */}
        {error && (
          <div
            role="alert"
            className="m-3 sm:m-4 flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 p-3.5 text-xs sm:text-sm text-rose-900 sm:flex-row sm:items-center"
          >
            <div className="flex flex-1 items-start gap-2.5">
              <BookOpen size={18} className="mt-0.5 shrink-0 text-rose-600" />
              <div>
                <p className="font-bold">Unable to load ledger</p>
                <p className="mt-0.5 text-rose-800">{error}</p>
              </div>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="self-start rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-rose-700 sm:self-center"
              >
                Try again
              </button>
            )}
          </div>
        )}

        {/* LOADING SKELETON */}
        {loading ? (
          <div className="space-y-2.5 p-3.5 sm:p-5">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="flex animate-pulse items-center gap-3 rounded-2xl border border-[#F1EFEA] bg-[#FAF9F5]/60 p-3.5"
              >
                <div className="size-10 rounded-xl bg-slate-200/70" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/3 rounded bg-slate-200/70" />
                  <div className="h-2.5 w-1/2 rounded bg-slate-200/70" />
                </div>
                <div className="h-4 w-20 rounded bg-slate-200/70" />
              </div>
            ))}
          </div>
        ) : filteredTransactions.length === 0 ? (
          <EmptyState
            searching={Boolean(search.trim()) || typeFilter !== "all"}
            onReset={() => {
              setSearch("");
              setTypeFilter("all");
            }}
          />
        ) : (
          <>
            {/* =====================================
                MOBILE TIMELINE CARDS (< 768px)
            ===================================== */}
            <div className="space-y-2 bg-[#FAF9F5] p-2.5 md:hidden">
              {filteredTransactions.map((item, index) => {
                const debit = Number(item.debit) || 0;
                const credit = Number(item.credit) || 0;
                const isCredit = credit > 0;

                return (
                  <article
                    key={item.id ?? `${item.date}-${index}`}
                    className="rounded-2xl border border-[#E6E4DD] bg-white p-3 shadow-2xs"
                  >
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ring-1 ${
                          isCredit
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-100"
                            : "bg-rose-50 text-rose-600 ring-rose-100"
                        }`}
                      >
                        {isCredit ? (
                          <ArrowDownLeft size={17} aria-hidden="true" />
                        ) : (
                          <ArrowUpRight size={17} aria-hidden="true" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="break-words text-[13px] font-bold leading-5 text-[#20223A]">
                              {item.description || "Ledger transaction"}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-slate-500">
                              <CalendarDays size={11} aria-hidden="true" />
                              {formatDate(item.date)}
                            </p>
                          </div>
                          <TransactionAmount
                            value={isCredit ? credit : debit}
                            kind={isCredit ? "credit" : "debit"}
                          />
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1EFEA] pt-2">
                          <span className="rounded-md border border-[#ECEAE2] bg-[#FAF9F5] px-2 py-0.5 text-[10px] font-bold capitalize text-slate-600">
                            {item.type || (isCredit ? "Credit" : "Debit")}
                          </span>
                          <span className="text-[11px] text-slate-500 tabular-nums">
                            Balance:{" "}
                            <strong className="font-extrabold text-[#20223A]">
                              {item.balance == null ? "—" : money(item.balance)}
                            </strong>
                          </span>
                        </div>

                        {item.reference && (
                          <p className="mt-1.5 break-all text-[10px] text-slate-400">
                            Ref: {item.reference}
                          </p>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* =====================================
                DESKTOP LEDGER TABLE (>= 768px)
            ===================================== */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[850px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#ECEAE2] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Particulars</th>
                    <th className="px-5 py-3.5">Entry Type</th>
                    <th className="px-5 py-3.5 text-right">Debit</th>
                    <th className="px-5 py-3.5 text-right">Credit</th>
                    <th className="px-5 py-3.5 text-right">Balance</th>
                    <th className="px-5 py-3.5">Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EFEA]">
                  {filteredTransactions.map((item, index) => (
                    <tr
                      key={item.id ?? `${item.date}-${index}`}
                      className="transition-colors duration-150 hover:bg-[#FAF9F5]"
                    >
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs font-medium text-slate-600">
                        {formatDate(item.date)}
                      </td>
                      <td className="max-w-[260px] px-5 py-3.5">
                        <p className="break-words text-[13px] font-bold text-[#20223A]">
                          {item.description || "Ledger transaction"}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex rounded-lg border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-1 text-xs font-bold capitalize text-slate-600">
                          {item.type || "Entry"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        {Number(item.debit) > 0 ? (
                          <TransactionAmount value={item.debit} kind="debit" />
                        ) : (
                          <span className="text-sm text-slate-300">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        {Number(item.credit) > 0 ? (
                          <TransactionAmount
                            value={item.credit}
                            kind="credit"
                          />
                        ) : (
                          <span className="text-sm text-slate-300">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right text-sm font-extrabold tabular-nums text-[#20223A]">
                        {item.balance == null ? "—" : money(item.balance)}
                      </td>
                      <td className="max-w-[170px] px-5 py-3.5 text-xs text-slate-500">
                        <span className="break-all">
                          {item.reference || "—"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-[#E6E4DD] bg-[#FAF9F5]">
                    <td
                      colSpan={3}
                      className="px-5 py-3.5 text-xs font-extrabold uppercase tracking-wider text-slate-600"
                    >
                      Filtered totals
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <TransactionAmount value={totals.debit} kind="debit" />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <TransactionAmount value={totals.credit} kind="credit" />
                    </td>
                    <td
                      colSpan={2}
                      className="px-5 py-3.5 text-right text-xs text-slate-500"
                    >
                      Net movement:{" "}
                      <strong className="font-extrabold text-[#20223A]">
                        {money(netMovement)}
                      </strong>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}
      </div>

      <p className="px-1 text-[11px] leading-5 text-slate-400">
        Debit and credit totals are calculated from the currently filtered entries. Running balances reflect recorded ledger snapshots.
      </p>
    </section>
  );
}
