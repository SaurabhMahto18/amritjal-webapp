import {
  Activity,
  ArrowDownLeft,
  ArrowDownToLine,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Filter,
  LoaderCircle,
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

const getType = (item) => String(item.type || "Entry").toLowerCase();

function SummaryCard({ label, value, helper, icon: Icon, tone = "slate" }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700",
    rose: "bg-rose-100 text-rose-700",
    emerald: "bg-emerald-100 text-emerald-700",
    blue: "bg-sky-100 text-sky-700",
  };

  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
            {label}
          </p>
          <p className="mt-2 break-words text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
            {value}
          </p>
          {helper && <p className="mt-1 text-xs text-slate-500">{helper}</p>}
        </div>
        <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon size={19} />
        </span>
      </div>
    </article>
  );
}

function EmptyState({ searching }) {
  return (
    <div className="flex flex-col items-center px-5 py-14 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
        <BookOpen size={26} />
      </div>
      <h3 className="mt-4 font-semibold text-slate-900">
        {searching ? "No matching transactions" : "Your ledger is clear"}
      </h3>
      <p className="mt-1 max-w-sm text-sm leading-6 text-slate-500">
        {searching
          ? "Try another keyword or change the transaction filter."
          : "Customer debit and credit entries will appear here automatically when they are available."}
      </p>
    </div>
  );
}

function TransactionAmount({ value, kind }) {
  const positive = kind === "credit";
  return (
    <span className={`whitespace-nowrap text-sm font-bold tabular-nums ${positive ? "text-emerald-700" : "text-rose-700"}`}>
      {positive ? "+" : "−"}{money(value)}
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

    const headers = ["Date", "Description", "Type", "Debit", "Credit", "Running Balance", "Reference"];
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

    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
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
    <section className="space-y-5">
      {/* Ledger identity header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-5 text-white shadow-lg sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-16 size-56 rounded-full border-[28px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-24 right-24 size-56 rounded-full bg-teal-400/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-teal-100">
              <Activity size={14} />
              Customer account statement
            </div>
            <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
              Customer Ledger
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
              A clear view of every recorded debit, credit and running balance.
            </p>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={loading || filteredTransactions.length === 0}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ArrowDownToLine size={17} />
            Export statement
          </button>
        </div>
        <div className="relative mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-4 text-xs text-slate-300">
          <span className="inline-flex items-center gap-2">
            <ReceiptText size={14} />
            {records.length} total entries
          </span>
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 size={14} className="text-teal-300" />
            Summary updates with ledger data
          </span>
        </div>
      </div>

      {/* Automatically derived summary */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total debit"
          value={money(totals.debit)}
          helper="Outgoing / amount charged"
          icon={ArrowUpRight}
          tone="rose"
        />
        <SummaryCard
          label="Total credit"
          value={money(totals.credit)}
          helper="Incoming / amount received"
          icon={ArrowDownLeft}
          tone="emerald"
        />
        <SummaryCard
          label="Net movement"
          value={money(Math.abs(netMovement))}
          helper={netMovement >= 0 ? "Credit exceeds debit" : "Debit exceeds credit"}
          icon={Wallet}
          tone="blue"
        />
        <SummaryCard
          label="Transactions"
          value={filteredTransactions.length.toLocaleString("en-IN")}
          helper="Based on current filters"
          icon={CircleDollarSign}
          tone="slate"
        />
      </div>

      {/* Register */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <div className="flex size-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <ReceiptText size={18} />
                </div>
                <h3 className="font-bold text-slate-900">Transaction activity</h3>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Showing {filteredTransactions.length} of {records.length} entries · newest first
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative block min-w-0 sm:w-64">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search ledger..."
                  aria-label="Search ledger transactions"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-100"
                />
              </label>

              <label className="relative block sm:w-40">
                <Filter
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <select
                  value={typeFilter}
                  onChange={(event) => setTypeFilter(event.target.value)}
                  aria-label="Filter ledger transactions"
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm font-medium text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                >
                  <option value="all">All entries</option>
                  <option value="debit">Debit only</option>
                  <option value="credit">Credit only</option>
                </select>
              </label>
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="m-4 flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center"
          >
            <div className="flex flex-1 items-start gap-2">
              <BookOpen size={18} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">Unable to load ledger</p>
                <p className="mt-1">{error}</p>
              </div>
            </div>
            {onRetry && (
              <button type="button" onClick={onRetry} className="self-start font-semibold underline sm:self-center">
                Try again
              </button>
            )}
          </div>
        )}

        {loading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="flex animate-pulse items-center gap-3 rounded-2xl border border-slate-100 p-4">
                <div className="size-10 rounded-xl bg-slate-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/3 rounded bg-slate-100" />
                  <div className="h-2.5 w-1/2 rounded bg-slate-100" />
                </div>
                <div className="h-4 w-20 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : filteredTransactions.length === 0 ? (
          <EmptyState searching={Boolean(search.trim()) || typeFilter !== "all"} />
        ) : (
          <>
            {/* Mobile transaction timeline */}
            <div className="divide-y divide-slate-100 md:hidden">
              {filteredTransactions.map((item, index) => {
                const debit = Number(item.debit) || 0;
                const credit = Number(item.credit) || 0;
                const isCredit = credit > 0;
                return (
                  <article key={item.id ?? `${item.date}-${index}`} className="p-4">
                    <div className="flex gap-3">
                      <div className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl ${isCredit ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
                        {isCredit ? <ArrowDownLeft size={19} /> : <ArrowUpRight size={19} />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="break-words text-sm font-semibold text-slate-900">
                              {item.description || "Ledger transaction"}
                            </p>
                            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                              <CalendarDays size={12} />
                              {formatDate(item.date)}
                            </p>
                          </div>
                          <TransactionAmount value={isCredit ? credit : debit} kind={isCredit ? "credit" : "debit"} />
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold capitalize text-slate-600">
                            {item.type || (isCredit ? "Credit" : "Debit")}
                          </span>
                          <span className="text-xs text-slate-500">
                            Balance: <strong className="font-semibold text-slate-800">{item.balance == null ? "—" : money(item.balance)}</strong>
                          </span>
                        </div>
                        {item.reference && (
                          <p className="mt-2 break-all text-xs text-slate-400">Ref: {item.reference}</p>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Desktop ledger table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[850px] text-left">
                <thead>
                  <tr className="bg-slate-50/80 text-[11px] uppercase tracking-[0.12em] text-slate-500">
                    <th className="px-5 py-4 font-semibold">Date</th>
                    <th className="px-5 py-4 font-semibold">Particulars</th>
                    <th className="px-5 py-4 font-semibold">Entry type</th>
                    <th className="px-5 py-4 text-right font-semibold">Debit</th>
                    <th className="px-5 py-4 text-right font-semibold">Credit</th>
                    <th className="px-5 py-4 text-right font-semibold">Balance</th>
                    <th className="px-5 py-4 font-semibold">Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTransactions.map((item, index) => (
                    <tr key={item.id ?? `${item.date}-${index}`} className="transition hover:bg-teal-50/40">
                      <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">{formatDate(item.date)}</td>
                      <td className="max-w-[260px] px-5 py-4">
                        <p className="break-words text-sm font-semibold text-slate-800">{item.description || "Ledger transaction"}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-600">
                          {item.type || "Entry"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        {Number(item.debit) > 0 ? <TransactionAmount value={item.debit} kind="debit" /> : <span className="text-sm text-slate-300">—</span>}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        {Number(item.credit) > 0 ? <TransactionAmount value={item.credit} kind="credit" /> : <span className="text-sm text-slate-300">—</span>}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-bold tabular-nums text-slate-900">
                        {item.balance == null ? "—" : money(item.balance)}
                      </td>
                      <td className="max-w-[170px] px-5 py-4 text-sm text-slate-500">
                        <span className="break-all">{item.reference || "—"}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-200 bg-slate-50">
                    <td colSpan={3} className="px-5 py-4 text-xs font-bold uppercase tracking-wide text-slate-600">
                      Filtered totals
                    </td>
                    <td className="px-5 py-4 text-right"><TransactionAmount value={totals.debit} kind="debit" /></td>
                    <td className="px-5 py-4 text-right"><TransactionAmount value={totals.credit} kind="credit" /></td>
                    <td colSpan={2} className="px-5 py-4 text-right text-xs text-slate-500">
                      Net movement: <strong className="text-slate-800">{money(netMovement)}</strong>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}
      </div>

      <p className="px-1 text-xs leading-5 text-slate-400">
        Debit and credit totals are calculated from the currently filtered entries. Running balances are displayed exactly as supplied by the ledger data.
      </p>
    </section>
  );
}
