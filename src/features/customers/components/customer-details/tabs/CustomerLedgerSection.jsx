import ResponsiveOnly from "../../../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../../../i18n/LanguageProvider";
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
  ArrowDownToLine,
  Search,
  Sparkles,
  X,
  AlertCircle,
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
  if (type.includes("payment")) {
    return "border border-emerald-200/80 bg-emerald-50 text-emerald-700";
  }
  if (type.includes("invoice")) {
    return "border border-indigo-200/80 bg-indigo-50 text-indigo-700";
  }
  if (type.includes("opening")) {
    return "border border-violet-200/80 bg-violet-50 text-violet-700";
  }
  if (type.includes("adjustment")) {
    return "border border-amber-200/80 bg-amber-50 text-amber-800";
  }
  return "border border-[#ECEAE2] bg-[#FAF9F5] text-slate-600";
};

/* ----------------------------------
   Summary Card
---------------------------------- */

function SummaryCard({ label, value, icon: Icon, tone }) {
  const tones = {
    indigo: "bg-indigo-50 text-indigo-700 ring-indigo-100",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    rose: "bg-rose-50 text-rose-700 ring-rose-100",
  };

  return (
    <article className="min-w-0 rounded-2xl border border-[#E6E4DD] bg-white p-3 shadow-[0_6px_20px_rgba(32,34,58,0.035)] transition-all hover:border-indigo-200/80 sm:p-4">
      <div className="flex min-w-0 items-center justify-between gap-1.5">
        <p className="truncate text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {label}
        </p>

        <span
          className={`flex size-7 sm:size-8 shrink-0 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}
        >
          <Icon size={15} aria-hidden="true" />
        </span>
      </div>

      <p className="mt-1.5 truncate text-xs sm:text-lg lg:text-xl font-extrabold text-[#20223A] tabular-nums">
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
    <div className="space-y-2.5 p-3.5 sm:p-5">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-3.5"
        >
          <div className="h-3 w-24 rounded bg-slate-200/70" />
          <div className="mt-2.5 h-4 w-2/3 rounded bg-slate-200/70" />
          <div className="mt-3 h-10 rounded-xl bg-white" />
        </div>
      ))}
    </div>
  );
}

/* ----------------------------------
   Empty State
---------------------------------- */

function EmptyState({ filtered, onReset }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <div className="px-4 py-12 text-center">
      <span className="mx-auto flex size-13 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
        <Scale size={24} aria-hidden="true" />
      </span>

      <p className="mt-3.5 text-sm sm:text-base font-extrabold text-[#20223A]">
        {filtered ? amritStaticT("No matching transactions") : "No ledger entries yet"}
      </p>

      <p className="mx-auto mt-1 max-w-xs text-xs text-slate-500">
        {filtered
          ? "Try changing the date range, search keyword, or transaction type."
          : "Invoices, payments, and opening balances will appear here automatically."}
      </p>

      {filtered && onReset && (
        <button
          type="button"
          onClick={onReset}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700"
        >
          <RotateCcw size={13} aria-hidden="true" />
          <span>{amritStaticT("Reset Filters")}</span>
        </button>
      )}
    </div>
  );
}

/* ----------------------------------
   Transaction Card (Mobile)
---------------------------------- */

function TransactionCard({ entry }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const debit = getDebit(entry);
  const credit = getCredit(entry);
  const balance = getBalance(entry);
  const rawDate = getRawDate(entry);
  const type = getType(entry);

  return (
    <article className="rounded-2xl border border-[#E6E4DD] bg-white p-3.5 shadow-2xs">
      <div className="flex min-w-0 items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold text-slate-400">
            {formatDate(rawDate)}
          </p>

          <p className="mt-0.5 break-words text-xs sm:text-sm font-extrabold text-[#20223A]">
            {getDescription(entry)}
          </p>

          {getReference(entry) && (
            <p className="mt-0.5 break-all text-[10px] font-medium text-slate-500">{amritStaticT("Ref:") + " "}{getReference(entry)}
            </p>
          )}
        </div>

        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold capitalize ${typeStyle(
            type
          )}`}
        >
          {type || "Other"}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-3 divide-x divide-[#ECEAE2] rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] py-2 text-center">
        <div className="min-w-0 px-1.5">
          <p className="flex items-center justify-center gap-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-400">
            <ArrowUpRight size={10} className="text-rose-500" aria-hidden="true" />
            <span>{amritStaticT("Debit")}</span>
          </p>

          <p className="mt-0.5 truncate text-[11px] font-extrabold text-rose-600 tabular-nums">
            {debit ? currency(debit) : "—"}
          </p>
        </div>

        <div className="min-w-0 px-1.5">
          <p className="flex items-center justify-center gap-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-400">
            <ArrowDownLeft
              size={10}
              className="text-emerald-600"
              aria-hidden="true"
            />
            <span>{amritStaticT("Credit")}</span>
          </p>

          <p className="mt-0.5 truncate text-[11px] font-extrabold text-emerald-700 tabular-nums">
            {credit ? currency(credit) : "—"}
          </p>
        </div>

        <div className="min-w-0 px-1.5">
          <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Balance")}</p>

          <p className="mt-0.5 truncate text-[11px] font-extrabold text-[#20223A] tabular-nums">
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
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full min-w-[850px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-[#ECEAE2] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <th className="px-5 py-3.5">{amritStaticT("Date")}</th>
            <th className="px-5 py-3.5">{amritStaticT("Particulars")}</th>
            <th className="px-5 py-3.5">{amritStaticT("Type")}</th>
            <th className="px-5 py-3.5 text-right">{amritStaticT("Debit")}</th>
            <th className="px-5 py-3.5 text-right">{amritStaticT("Credit")}</th>
            <th className="px-5 py-3.5 text-right">{amritStaticT("Balance")}</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-[#F1EFEA]">
          {entries.map((entry, index) => {
            const debit = getDebit(entry);
            const credit = getCredit(entry);
            const balance = getBalance(entry);
            const rawDate = getRawDate(entry);
            const type = getType(entry);

            return (
              <tr
                key={entry.id || `${rawDate}-${index}`}
                className="transition-colors hover:bg-[#FAF9F5]"
              >
                <td className="whitespace-nowrap px-5 py-3.5 text-xs font-medium text-slate-500">
                  {formatDate(rawDate)}
                </td>

                <td className="max-w-sm px-5 py-3.5">
                  <p className="truncate text-[13px] font-bold text-[#20223A]">
                    {getDescription(entry)}
                  </p>

                  {getReference(entry) && (
                    <p className="mt-0.5 text-[11px] text-slate-400">{amritStaticT("Ref:") + " "}{getReference(entry)}
                    </p>
                  )}
                </td>

                <td className="px-5 py-3.5">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${typeStyle(
                      type
                    )}`}
                  >
                    {type || "Other"}
                  </span>
                </td>

                <td className="whitespace-nowrap px-5 py-3.5 text-right text-xs font-extrabold text-rose-600 tabular-nums">
                  {debit ? currency(debit) : "—"}
                </td>

                <td className="whitespace-nowrap px-5 py-3.5 text-right text-xs font-extrabold text-emerald-700 tabular-nums">
                  {credit ? currency(credit) : "—"}
                </td>

                <td className="whitespace-nowrap px-5 py-3.5 text-right text-xs font-extrabold text-[#20223A] tabular-nums">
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
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [showFilters, setShowFilters] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");

  const safeEntries = useMemo(() => {
    const source =
      ledgerEntries ?? entries ?? transactions ?? payments ?? [];

    return getArray(source);
  }, [ledgerEntries, entries, transactions, payments]);

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();

    return safeEntries
      .filter((entry) => {
        const date = getDateKey(getRawDate(entry));
        const type = getType(entry);
        const desc = String(getDescription(entry)).toLowerCase();
        const ref = String(getReference(entry) || "").toLowerCase();

        const matchesFrom = !fromDate || (date && date >= fromDate);
        const matchesTo = !toDate || (date && date <= toDate);
        const matchesType =
          typeFilter === "all" || type.includes(typeFilter);
        const matchesSearch =
          !query || desc.includes(query) || ref.includes(query);

        return matchesFrom && matchesTo && matchesType && matchesSearch;
      })
      .sort((a, b) => {
        const dateA = new Date(getRawDate(a) || 0).getTime();
        const dateB = new Date(getRawDate(b) || 0).getTime();

        return dateB - dateA;
      });
  }, [safeEntries, fromDate, toDate, typeFilter, search]);

  const resetFilters = () => {
    setFromDate("");
    setToDate("");
    setTypeFilter("all");
    setSearch("");
  };

  const hasActiveFilters = Boolean(
    fromDate || toDate || typeFilter !== "all" || search.trim()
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
    summary?.totalInvoice ?? summary?.total_invoice ?? totalDebit
  );

  const totalPaid = Number(
    summary?.totalPaid ?? summary?.total_paid ?? totalCredit
  );

  const totalDue = Number(
    summary?.totalDue ??
      summary?.total_due ??
      Math.max(0, totalInvoice - totalPaid)
  );

  const exportCsv = () => {
    if (!filteredEntries.length) return;

    const headers = [
      "Date",
      "Particulars",
      "Reference",
      "Type",
      "Debit",
      "Credit",
      "Balance",
    ];
    const rows = filteredEntries.map((entry) => [
      getDateKey(getRawDate(entry)),
      getDescription(entry),
      getReference(entry) ?? "",
      getType(entry) || "other",
      getDebit(entry),
      getCredit(entry),
      getBalance(entry) ?? "",
    ]);

    const escapeCsv = (val) => {
      let text = String(val ?? "");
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

  const summaryCards = [
    {
      label: "Total Billed",
      value: totalInvoice,
      icon: ReceiptText,
      tone: "indigo",
    },
    {
      label: "Total Paid",
      value: totalPaid,
      icon: TrendingDown,
      tone: "emerald",
    },
    {
      label: "Net Due",
      value: totalDue,
      icon: Wallet,
      tone: "rose",
    },
  ];

  return (
    <section
      aria-labelledby="customer-ledger-heading"
      className="min-w-0 space-y-3.5 sm:space-y-5 font-sans text-[#20223A]"
    >
      {/* EXECUTIVE DARK HERO HEADER */}
      <header className="relative overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#2E3154] bg-gradient-to-br from-[#20223A] via-[#282B4A] to-[#1A1C30] p-4 text-white shadow-[0_12px_32px_rgba(32,34,58,0.12)] sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-indigo-500/20 blur-2xl" />

        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex size-10 sm:size-11 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-indigo-200">
              <Scale size={20} aria-hidden="true" />
            </span>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
                  <Sparkles size={10} aria-hidden="true" />
                  Account Statement
                </span>

                <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-200 tabular-nums">
                  {filteredEntries.length}{" " + amritStaticT("Entries")}</span>
              </div>

              <h2
                id="customer-ledger-heading"
                className="mt-1.5 text-base sm:text-xl font-extrabold tracking-tight text-white"
              >{amritStaticT("Customer Ledger")}</h2>

              <p className="mt-0.5 text-[11px] sm:text-xs text-slate-300">
                {customer?.name
                  ? `Complete debit & credit statement for ${customer.name}`
                  : "Complete chronological debit & credit statement"}
              </p>
            </div>
          </div>

          {filteredEntries.length > 0 && (
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex h-9 sm:h-10 shrink-0 items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-bold text-[#20223A] shadow-2xs transition hover:bg-indigo-50 active:scale-95"
            >
              <ArrowDownToLine size={14} aria-hidden="true" />
              <span>{amritStaticT("Export CSV")}</span>
            </button>
          )}
        </div>
      </header>

      {/* 3-COLUMN SUMMARY METRICS */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3.5">
        {summaryCards.map((card) => (
          <SummaryCard key={card.label} {...card} />
        ))}
      </div>

      {/* FILTER & SEARCH TOOLBAR */}
      <section className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Type Pill Tabs */}
          <div
            role="group"
            aria-label={amritStaticT("Filter ledger by transaction type")}
            className="flex items-center gap-1 overflow-x-auto rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {[
              { key: "all", label: "All" },
              { key: "invoice", label: "Invoices" },
              { key: "payment", label: "Payments" },
              { key: "opening", label: "Opening" },
              { key: "adjustment", label: "Adjustments" },
            ].map((tab) => {
              const active = typeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTypeFilter(tab.key)}
                  className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${
                    active
                      ? "bg-[#20223A] text-white shadow-2xs"
                      : "text-slate-600 hover:text-[#20223A]"
                  }`}
                >
                  {amritStaticT(tab.label)}
                </button>
              );
            })}
          </div>

          {/* Search & Date Drawer Toggle */}
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1 sm:w-56">
              <Search
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={amritStaticT("Search particulars or ref...")}
                aria-label={amritStaticT("Search ledger entries")}
                className="h-10 w-full min-w-0 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] pl-9 pr-8 text-xs sm:text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label={amritStaticT("Clear search")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/60 hover:text-[#20223A]"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowFilters((value) => !value)}
              aria-expanded={showFilters}
              className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                showFilters || fromDate || toDate
                  ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                  : "border-[#E6E4DD] bg-[#FAF9F5] text-[#20223A] hover:bg-white"
              }`}
            >
              <Filter size={14} aria-hidden="true" />
              <span>Dates</span>
              <ChevronDown
                size={14}
                className={`transition-transform ${
                  showFilters ? "rotate-180" : ""
                }`}
              />
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                title={amritStaticT("Reset filters")}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-xl px-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100 hover:text-[#20223A]"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span className="hidden sm:inline">{amritStaticT("Reset")}</span>
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Date Range Drawer */}
        {showFilters && (
          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-[#F1EFEA] pt-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[11px] font-bold text-slate-600">{amritStaticT("From Date")}</label>

              <input
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) => setFromDate(event.target.value)}
                className="h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs sm:text-sm font-bold text-[#20223A] outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold text-slate-600">{amritStaticT("To Date")}</label>

              <input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) => setToDate(event.target.value)}
                className="h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs sm:text-sm font-bold text-[#20223A] outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>
          </div>
        )}
      </section>

      {/* LEDGER REGISTER */}
      <section className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]">
        <div className="flex items-center justify-between gap-2 border-b border-[#F1EFEA] px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-[#20223A]">{amritStaticT("Payment & Ledger History")}</h3>

            <p className="mt-0.5 text-[11px] text-slate-500">
              {customer?.name
                ? `Account activity · ${customer.name}`
                : "Chronological account activity"}
            </p>
          </div>

          <span className="shrink-0 rounded-full border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-0.5 text-[11px] font-bold text-slate-600 tabular-nums">
            {loading ? amritStaticT("Loading") : `${filteredEntries.length} entries`}
          </span>
        </div>

        {loading ? (
          <LoadingState />
        ) : error ? (
          <div role="alert" className="px-4 py-10 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
              <AlertCircle size={22} aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-extrabold text-[#20223A]">{amritStaticT("Unable to load ledger")}</p>
            <p className="mt-1 text-xs text-rose-600">{error}</p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <EmptyState filtered={hasActiveFilters} onReset={resetFilters} />
        ) : (
          <>
            {/* Mobile Cards (< 768px) */}
            <ResponsiveOnly at="md" wide={false}>{()=>(<div data-jv-motion-list="true" className="space-y-2.5 bg-[#FAF9F5] p-2.5 sm:p-4 md:hidden">
              {filteredEntries.map((entry, index) => (
                <TransactionCard
                  key={entry.id || `${getRawDate(entry)}-${index}`}
                  entry={entry}
                />
              ))}
            </div>)}</ResponsiveOnly>

            {/* Desktop Table (>= 768px) */}
            <ResponsiveOnly at="md" wide={true}>{()=>(<DesktopLedgerTable entries={filteredEntries} />)}</ResponsiveOnly>
          </>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-[#F1EFEA] bg-[#FAF9F5] px-4 py-2.5 text-[11px] font-medium text-slate-500 sm:px-5">
          <span>{amritStaticT("Showing") + " "}{loading ? "—" : filteredEntries.length}{" " + amritStaticT("of")}{" "}
            {safeEntries.length}{" " + amritStaticT("entries")}</span>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-bold text-indigo-700 hover:underline"
            >{amritStaticT("Clear filters")}</button>
          )}
        </div>
      </section>
    </section>
  );
}
