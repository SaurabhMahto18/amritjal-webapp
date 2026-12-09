
import { useMemo, useState } from "react";
import {
  Filter,
  ChevronDown,
  RotateCcw,
  Wallet,
  TrendingDown,
  ReceiptText,
  Scale,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";

/* ----------------------------------
   Helpers
---------------------------------- */

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const getArray = (value) => {
  if (Array.isArray(value)) return value;

  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.entries)) return value.entries;
  if (Array.isArray(value?.transactions)) return value.transactions;
  if (Array.isArray(value?.payments)) return value.payments;
  if (Array.isArray(value?.ledgerEntries)) return value.ledgerEntries;

  return [];
};

const getRawDate = (entry) =>
  entry.date ||
  entry.transactionDate ||
  entry.transaction_date ||
  entry.paymentDate ||
  entry.payment_date ||
  entry.invoiceDate ||
  entry.invoice_date ||
  entry.createdAt ||
  entry.created_at;

const getDateKey = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value).slice(0, 10);
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getType = (entry) =>
  String(
    entry.type ||
      entry.transactionType ||
      entry.transaction_type ||
      entry.entryType ||
      entry.entry_type ||
      entry.paymentType ||
      entry.payment_type ||
      ""
  )
    .toLowerCase()
    .replaceAll("_", " ")
    .trim();

const getDebit = (entry) =>
  Number(
    entry.debit ??
      entry.debitAmount ??
      entry.debit_amount ??
      entry.invoiceAmount ??
      entry.invoice_amount ??
      0
  );

const getCredit = (entry) =>
  Number(
    entry.credit ??
      entry.creditAmount ??
      entry.credit_amount ??
      entry.paidAmount ??
      entry.paid_amount ??
      entry.amountPaid ??
      entry.amount_paid ??
      0
  );

const getBalance = (entry) =>
  entry.balance ??
  entry.runningBalance ??
  entry.running_balance ??
  entry.closingBalance ??
  entry.closing_balance;

const getDescription = (entry) =>
  entry.description ||
  entry.particulars ||
  entry.notes ||
  entry.reason ||
  entry.reference ||
  entry.invoiceNumber ||
  entry.invoice_number ||
  entry.paymentMethod ||
  entry.payment_method ||
  "Transaction";

const getReference = (entry) =>
  entry.referenceNumber ||
  entry.reference_number ||
  entry.invoiceNumber ||
  entry.invoice_number ||
  entry.paymentReference ||
  entry.payment_reference;

const typeStyle = (type) => {
  if (type.includes("payment")) return "bg-emerald-50 text-emerald-700";
  if (type.includes("invoice")) return "bg-blue-50 text-blue-700";
  if (type.includes("opening")) return "bg-violet-50 text-violet-700";
  if (type.includes("adjustment")) return "bg-amber-50 text-amber-700";
  return "bg-slate-100 text-slate-600";
};

/* ----------------------------------
   Summary Card
---------------------------------- */

function SummaryCard({ label, value, icon: Icon, tone }) {
  const tones = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    rose: "bg-rose-50 text-rose-700",
  };

  return (
    <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-2.5 sm:rounded-2xl sm:p-3.5">
      <div className="flex min-w-0 items-center justify-between gap-1.5">
        <p className="truncate text-[10px] font-medium text-slate-500 sm:text-xs">
          {label}
        </p>

        <span className={`shrink-0 rounded-lg p-1.5 ${tones[tone]}`}>
          <Icon size={14} />
        </span>
      </div>

      <p className="mt-2 break-words text-sm font-bold text-slate-900 tabular-nums sm:text-lg">
        {currency(value)}
      </p>
    </article>
  );
}

/* ----------------------------------
   Loading State
---------------------------------- */

function LoadingState() {
  return (
    <div className="space-y-2 p-3">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-xl border border-slate-100 p-3"
        >
          <div className="h-3 w-24 rounded bg-slate-100" />
          <div className="mt-3 h-4 w-2/3 rounded bg-slate-100" />
          <div className="mt-3 h-10 rounded-lg bg-slate-50" />
        </div>
      ))}
    </div>
  );
}

/* ----------------------------------
   Empty State
---------------------------------- */

function EmptyState({ filtered }) {
  return (
    <div className="px-4 py-10 text-center">
      <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
        <Scale size={19} />
      </span>

      <p className="mt-2 text-sm font-semibold text-slate-700">
        {filtered
          ? "No matching transactions"
          : "No ledger entries yet"}
      </p>

      <p className="mt-1 text-xs text-slate-400">
        {filtered
          ? "Try changing the date range or transaction type."
          : "Invoices and payments will appear here."}
      </p>
    </div>
  );
}

/* ----------------------------------
   Transaction Card
---------------------------------- */

function TransactionCard({ entry }) {
  const debit = getDebit(entry);
  const credit = getCredit(entry);
  const balance = getBalance(entry);
  const rawDate = getRawDate(entry);
  const type = getType(entry);

  return (
    <article className="px-3 py-3">
      <div className="flex min-w-0 items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] text-slate-400">
            {formatDate(rawDate)}
          </p>

          <p className="mt-0.5 break-words text-xs font-semibold text-slate-800">
            {getDescription(entry)}
          </p>

          {getReference(entry) && (
            <p className="mt-0.5 break-all text-[10px] text-slate-400">
              Ref: {getReference(entry)}
            </p>
          )}
        </div>

        <span
          className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-semibold capitalize ${typeStyle(
            type
          )}`}
        >
          {type || "Other"}
        </span>
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 px-2.5 py-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1 text-[9px] text-slate-400">
            <ArrowUpRight size={10} />
            Debit
          </p>

          <p className="mt-0.5 break-words text-[11px] font-semibold text-rose-600 tabular-nums">
            {debit ? currency(debit) : "—"}
          </p>
        </div>

        <div className="min-w-0">
          <p className="flex items-center gap-1 text-[9px] text-slate-400">
            <ArrowDownLeft size={10} />
            Credit
          </p>

          <p className="mt-0.5 break-words text-[11px] font-semibold text-emerald-600 tabular-nums">
            {credit ? currency(credit) : "—"}
          </p>
        </div>

        <div className="min-w-0">
          <p className="text-[9px] text-slate-400">Balance</p>

          <p className="mt-0.5 break-words text-[11px] font-semibold text-slate-800 tabular-nums">
            {balance !== undefined && balance !== null
              ? currency(balance)
              : "—"}
          </p>
        </div>
      </div>
    </article>
  );
}

/* ----------------------------------
   Desktop Table
---------------------------------- */

function DesktopLedgerTable({ entries }) {
  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full min-w-[850px] text-left text-sm">
        <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3 font-semibold">Date</th>
            <th className="px-4 py-3 font-semibold">Particulars</th>
            <th className="px-4 py-3 font-semibold">Type</th>
            <th className="px-4 py-3 text-right font-semibold">Debit</th>
            <th className="px-4 py-3 text-right font-semibold">Credit</th>
            <th className="px-4 py-3 text-right font-semibold">Balance</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {entries.map((entry, index) => {
            const debit = getDebit(entry);
            const credit = getCredit(entry);
            const balance = getBalance(entry);
            const rawDate = getRawDate(entry);
            const type = getType(entry);

            return (
              <tr
                key={entry.id || `${rawDate}-${index}`}
                className="transition-colors hover:bg-slate-50/80"
              >
                <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                  {formatDate(rawDate)}
                </td>

                <td className="max-w-sm px-4 py-3">
                  <p className="truncate text-xs font-medium text-slate-800">
                    {getDescription(entry)}
                  </p>

                  {getReference(entry) && (
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      Ref: {getReference(entry)}
                    </p>
                  )}
                </td>

                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-1 text-[10px] font-semibold capitalize ${typeStyle(
                      type
                    )}`}
                  >
                    {type || "Other"}
                  </span>
                </td>

                <td className="whitespace-nowrap px-4 py-3 text-right text-xs font-medium text-rose-600 tabular-nums">
                  {debit ? currency(debit) : "—"}
                </td>

                <td className="whitespace-nowrap px-4 py-3 text-right text-xs font-medium text-emerald-600 tabular-nums">
                  {credit ? currency(credit) : "—"}
                </td>

                <td className="whitespace-nowrap px-4 py-3 text-right text-xs font-semibold text-slate-800 tabular-nums">
                  {balance !== undefined && balance !== null
                    ? currency(balance)
                    : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ----------------------------------
   Main Component
---------------------------------- */

export default function CustomerLedgerSection({
  customer,
  ledgerEntries,
  entries,
  transactions,
  payments,
  summary,
  loading = false,
  error = "",
}) {
  const [showFilters, setShowFilters] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  // Accept common API response shapes.
  const safeEntries = useMemo(() => {
    const source =
      ledgerEntries ??
      entries ??
      transactions ??
      payments ??
      [];

    return getArray(source);
  }, [ledgerEntries, entries, transactions, payments]);

  const filteredEntries = useMemo(() => {
    return safeEntries
      .filter((entry) => {
        const date = getDateKey(getRawDate(entry));
        const type = getType(entry);

        const matchesFrom =
          !fromDate || (date && date >= fromDate);

        const matchesTo =
          !toDate || (date && date <= toDate);

        const matchesType =
          typeFilter === "all" || type.includes(typeFilter);

        return matchesFrom && matchesTo && matchesType;
      })
      .sort((a, b) => {
        const dateA = new Date(getRawDate(a) || 0).getTime();
        const dateB = new Date(getRawDate(b) || 0).getTime();

        return dateB - dateA;
      });
  }, [safeEntries, fromDate, toDate, typeFilter]);

  const resetFilters = () => {
    setFromDate("");
    setToDate("");
    setTypeFilter("all");
  };

  const hasActiveFilters = Boolean(
    fromDate || toDate || typeFilter !== "all"
  );

  const totalDebit = safeEntries.reduce(
    (total, entry) => total + getDebit(entry),
    0
  );

  const totalCredit = safeEntries.reduce(
    (total, entry) => total + getCredit(entry),
    0
  );

  const totalInvoice = Number(
    summary?.totalInvoice ??
      summary?.total_invoice ??
      totalDebit
  );

  const totalPaid = Number(
    summary?.totalPaid ??
      summary?.total_paid ??
      totalCredit
  );

  const totalDue = Number(
    summary?.totalDue ??
      summary?.total_due ??
      Math.max(0, totalInvoice - totalPaid)
  );

  const summaryCards = [
    {
      label: "Total invoice",
      value: totalInvoice,
      icon: ReceiptText,
      tone: "blue",
    },
    {
      label: "Total paid",
      value: totalPaid,
      icon: TrendingDown,
      tone: "green",
    },
    {
      label: "Total due",
      value: totalDue,
      icon: Wallet,
      tone: "rose",
    },
  ];

  return (
    <div className="min-w-0 space-y-3 sm:space-y-4">
      {/* Account Summary */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {summaryCards.map((card) => (
          <SummaryCard key={card.label} {...card} />
        ))}
      </div>

      {/* Filters */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white sm:rounded-2xl">
        <button
          type="button"
          onClick={() => setShowFilters((value) => !value)}
          aria-expanded={showFilters}
          className="flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2.5 text-left sm:px-4"
        >
          <span className="flex min-w-0 items-center gap-2">
            <span className="rounded-lg bg-cyan-50 p-1.5 text-cyan-700">
              <Filter size={15} />
            </span>

            <span className="text-xs font-semibold text-slate-700 sm:text-sm">
              Filter transactions
            </span>

            {hasActiveFilters && (
              <span className="rounded-full bg-cyan-50 px-2 py-0.5 text-[10px] font-semibold text-cyan-700">
                Active
              </span>
            )}
          </span>

          <span className="flex items-center gap-2 text-[10px] text-slate-400">
            {filteredEntries.length} results

            <ChevronDown
              size={15}
              className={`transition-transform ${
                showFilters ? "rotate-180" : ""
              }`}
            />
          </span>
        </button>

        {showFilters && (
          <div className="grid grid-cols-2 gap-2.5 border-t border-slate-100 bg-slate-50/70 p-3 sm:grid-cols-4 sm:gap-3">
            <div>
              <label className="mb-1 block text-[10px] font-medium text-slate-500">
                From date
              </label>

              <input
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) =>
                  setFromDate(event.target.value)
                }
                className="min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-medium text-slate-500">
                To date
              </label>

              <input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) =>
                  setToDate(event.target.value)
                }
                className="min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-medium text-slate-500">
                Transaction type
              </label>

              <select
                value={typeFilter}
                onChange={(event) =>
                  setTypeFilter(event.target.value)
                }
                className="min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
              >
                <option value="all">All transactions</option>
                <option value="invoice">Invoice</option>
                <option value="payment">Payment</option>
                <option value="opening">Opening balance</option>
                <option value="adjustment">Adjustment</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={resetFilters}
                disabled={!hasActiveFilters}
                className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40"
              >
                <RotateCcw size={13} />
                Reset
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Ledger List */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white sm:rounded-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-3 sm:px-4">
          <div className="min-w-0">
            <h3 className="text-xs font-semibold text-slate-800 sm:text-sm">
              Payment & Ledger History
            </h3>

            <p className="mt-0.5 text-[10px] text-slate-400 sm:text-xs">
              {customer?.name
                ? `Account activity · ${customer.name}`
                : "Account activity"}
            </p>
          </div>

          <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
            {loading ? "Loading" : `${filteredEntries.length} entries`}
          </span>
        </div>

        {loading ? (
          <LoadingState />
        ) : error ? (
          <div className="px-4 py-8 text-center">
            <p className="text-sm font-semibold text-rose-600">
              Unable to load ledger
            </p>

            <p className="mt-1 text-xs text-slate-400">
              {error}
            </p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <EmptyState filtered={hasActiveFilters} />
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {filteredEntries.map((entry, index) => (
                <TransactionCard
                  key={entry.id || `${getRawDate(entry)}-${index}`}
                  entry={entry}
                />
              ))}
            </div>

            {/* Desktop Table */}
            <DesktopLedgerTable entries={filteredEntries} />
          </>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-3 py-2.5 text-[10px] text-slate-400 sm:px-4">
          <span>
            Showing {loading ? "—" : filteredEntries.length} of{" "}
            {safeEntries.length}
          </span>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-cyan-700"
            >
              Clear filters
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
