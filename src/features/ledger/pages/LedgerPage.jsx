import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Download,
  RefreshCw,
  Users,
} from "lucide-react";

import LedgerSummaryCards from "../components/LedgerSummaryCards";
import LedgerFilters from "../components/LedgerFilters";
import LedgerTable from "../components/LedgerTable";
import ledgerService from "../services/ledgerService";

// ========================================
// CONSTANTS & HELPERS
// ========================================

const INITIAL_FILTERS = {
  search: "",
  type: "all",
  fromDate: "",
  toDate: "",
};

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const compactCurrency = (value) => {
  const num = Number(value) || 0;
  if (Math.abs(num) >= 100000) {
    return `₹${(num / 100000).toFixed(2)}L`;
  }
  return currency(num);
};

function getTransactionDate(transaction) {
  return String(
    transaction.date || transaction.transaction_date || ""
  ).slice(0, 10);
}

function getTransactionType(transaction) {
  return String(transaction.type || transaction.transaction_type || "")
    .trim()
    .toLowerCase();
}

function getDebit(transaction) {
  return Number(transaction.debit ?? 0) || 0;
}

function getCredit(transaction) {
  return Number(transaction.credit ?? 0) || 0;
}

function getDescription(transaction) {
  return (
    transaction.description ||
    transaction.notes ||
    transaction.reference ||
    "Ledger transaction"
  );
}

function matchesType(transaction, selectedType) {
  if (selectedType === "all") return true;
  const type = getTransactionType(transaction);

  if (selectedType === "delivery") return type === "delivery";
  if (selectedType === "payment") return type === "payment" || type === "credit";
  if (selectedType === "debit") return getDebit(transaction) > 0;
  if (selectedType === "credit") return getCredit(transaction) > 0;

  return type === selectedType;
}

function matchesSearch(transaction, search) {
  if (!search) return true;
  const query = search.trim().toLowerCase();
  if (!query) return true;

  const fields = [
    getDescription(transaction),
    getTransactionType(transaction),
    transaction.reference,
    transaction.reference_number,
    transaction.customerName,
    transaction.customer_name,
    transaction.customerPhone,
    transaction.customerCode,
  ];

  return fields.some((value) =>
    String(value ?? "").toLowerCase().includes(query)
  );
}

function upsertMeta(name, content) {
  const existing = document.head.querySelector(`meta[name="${name}"]`);
  const tag = existing || document.createElement("meta");
  const prevContent = existing?.getAttribute("content") ?? null;

  tag.setAttribute("name", name);
  tag.setAttribute("content", content);
  if (!existing) document.head.appendChild(tag);

  return { tag, existed: Boolean(existing), prevContent };
}

// ========================================
// SUB-COMPONENTS
// ========================================

function ErrorPanel({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-rose-200 bg-white p-4 shadow-2xs sm:p-5"
    >
      <div className="flex items-start gap-3">
        <AlertCircle size={20} className="mt-0.5 shrink-0 text-rose-600" />

        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-extrabold text-[#20223A]">
            Unable to load ledger
          </h2>
          <p className="mt-1 break-words text-xs leading-5 text-rose-700 sm:text-sm">
            {message}
          </p>

          <button
            type="button"
            onClick={onRetry}
            className="mt-3.5 inline-flex min-h-9.5 items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 text-xs font-bold text-white transition hover:bg-[#4338CA]"
          >
            <RefreshCw size={14} />
            <span>Retry</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function MobileCompactLedgerSummary({
  openingBalance,
  totalDebit,
  totalCredit,
  closingBalance,
  loading,
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#20223A]/15 bg-[#20223A] text-white shadow-sm sm:hidden">
      <div className="flex items-center justify-between gap-2 px-3.5 py-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">
            Net Closing Balance
          </p>
          <p className="mt-0.5 truncate text-xl font-extrabold tabular-nums tracking-tight text-white">
            {loading ? "—" : compactCurrency(closingBalance)}
          </p>
        </div>

        <span className="shrink-0 rounded-xl border border-white/10 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-200">
          Account Ledger
        </span>
      </div>

      <div className="grid grid-cols-3 border-t border-white/10 bg-white/5 text-center">
        <div className="min-w-0 px-2 py-2">
          <p className="text-[9px] font-bold uppercase tracking-wider text-slate-300">
            Opening
          </p>
          <p className="mt-0.5 truncate text-xs font-extrabold tabular-nums text-white">
            {loading ? "—" : compactCurrency(openingBalance)}
          </p>
        </div>

        <div className="min-w-0 border-l border-white/10 px-2 py-2">
          <p className="text-[9px] font-bold uppercase tracking-wider text-amber-300">
            Total Debit
          </p>
          <p className="mt-0.5 truncate text-xs font-extrabold tabular-nums text-amber-400">
            {loading ? "—" : compactCurrency(totalDebit)}
          </p>
        </div>

        <div className="min-w-0 border-l border-white/10 px-2 py-2">
          <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-300">
            Total Credit
          </p>
          <p className="mt-0.5 truncate text-xs font-extrabold tabular-nums text-emerald-400">
            {loading ? "—" : compactCurrency(totalCredit)}
          </p>
        </div>
      </div>
    </section>
  );
}

// ========================================
// MAIN LEDGER PAGE
// ========================================

export default function LedgerPage() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const deferredSearch = useDeferredValue(filters.search);

  const [ledgerData, setLedgerData] = useState({
    customers: [],
    transactions: [],
    totalDebit: 0,
    totalCredit: 0,
    outstanding: 0,
    transactionCount: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // SEO Metadata
  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Account Ledger | Amrit Jal";

    const description = upsertMeta(
      "description",
      "Review customer ledger entries, debits, credits, and running balances in Amrit Jal."
    );
    const robots = upsertMeta("robots", "noindex, nofollow, noarchive");

    return () => {
      document.title = previousTitle;
      for (const item of [description, robots]) {
        if (item.existed) {
          if (item.prevContent === null) item.tag.removeAttribute("content");
          else item.tag.setAttribute("content", item.prevContent);
        } else {
          item.tag.remove();
        }
      }
    };
  }, []);

  // Load Ledger Data
  const loadLedger = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await ledgerService.getLedgerData();

      setLedgerData({
        customers: Array.isArray(result?.customers) ? result.customers : [],
        transactions: Array.isArray(result?.transactions)
          ? result.transactions
          : [],
        totalDebit: Number(result?.totalDebit) || 0,
        totalCredit: Number(result?.totalCredit) || 0,
        outstanding: Number(result?.outstanding) || 0,
        transactionCount: Number(result?.transactionCount) || 0,
      });
    } catch (err) {
      console.error("Failed to load ledger:", err);
      setError(
        err?.message ||
          "An unexpected error occurred while loading ledger data."
      );
      setLedgerData({
        customers: [],
        transactions: [],
        totalDebit: 0,
        totalCredit: 0,
        outstanding: 0,
        transactionCount: 0,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLedger();
  }, [loadLedger, reloadKey]);

  const openingBalance = useMemo(
    () =>
      ledgerData.customers.reduce(
        (sum, customer) => sum + (Number(customer.openingBalance) || 0),
        0
      ),
    [ledgerData.customers]
  );

  const filteredTransactions = useMemo(() => {
    return ledgerData.transactions.filter((transaction) => {
      const date = getTransactionDate(transaction);

      const matchesFromDate =
        !filters.fromDate || (date !== "" && date >= filters.fromDate);

      const matchesToDate =
        !filters.toDate || (date !== "" && date <= filters.toDate);

      return (
        matchesSearch(transaction, deferredSearch) &&
        matchesType(transaction, filters.type) &&
        matchesFromDate &&
        matchesToDate
      );
    });
  }, [
    ledgerData.transactions,
    deferredSearch,
    filters.type,
    filters.fromDate,
    filters.toDate,
  ]);

  const filteredTotals = useMemo(
    () =>
      filteredTransactions.reduce(
        (totals, transaction) => ({
          debit: totals.debit + getDebit(transaction),
          credit: totals.credit + getCredit(transaction),
        }),
        { debit: 0, credit: 0 }
      ),
    [filteredTransactions]
  );

  const hasActiveFilters =
    filters.search.trim() !== "" ||
    filters.type !== "all" ||
    Boolean(filters.fromDate) ||
    Boolean(filters.toDate);

  function handleExportCsv() {
    if (!filteredTransactions.length) return;

    const headers = [
      "Date",
      "Customer",
      "Type",
      "Description",
      "Debit (INR)",
      "Credit (INR)",
      "Balance (INR)",
    ];

    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

    const rows = filteredTransactions.map((tx) => [
      getTransactionDate(tx),
      tx.customerName || tx.customer_name || "",
      getTransactionType(tx).toUpperCase(),
      getDescription(tx),
      getDebit(tx),
      getCredit(tx),
      tx.balance ?? tx.runningBalance ?? "",
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `amrit-jal-ledger-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function resetFilters() {
    setFilters({ ...INITIAL_FILTERS });
  }

  function retryLoading() {
    setReloadKey((current) => current + 1);
  }

  return (
    <main className="min-h-screen bg-[#FAF9F5] px-2.5 pt-2.5 pb-12 text-[#20223A] sm:px-5 sm:py-6 lg:px-8">
      <div className="mx-auto max-w-[1600px] space-y-3 sm:space-y-4">
        {/* MINIMAL TOP ACTION BAR */}
        <header className="flex items-center justify-between gap-2 rounded-2xl border border-[#E6E3DC] bg-white px-3 py-2.5 shadow-2xs sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              to="/dashboard"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-3 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5]"
            >
              <ArrowLeft size={15} />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>

            <div className="flex min-w-0 items-center gap-2">
              <div className="hidden size-8.5 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5] sm:flex">
                <BookOpen size={16} />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-sm font-extrabold tracking-tight text-[#20223A] sm:text-base">
                  Account Ledger
                </h1>
                <p className="hidden text-[11px] text-slate-400 sm:block">
                  {ledgerData.customers.length} customers ·{" "}
                  {ledgerData.transactionCount} total entries
                </p>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={retryLoading}
              disabled={loading}
              aria-label="Refresh ledger"
              title="Refresh"
              className="flex size-9 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white text-[#20223A] transition hover:bg-[#FAF9F5] disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin text-[#4F46E5]" : ""}
              />
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!filteredTransactions.length}
              className="hidden h-9 items-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-white px-3 text-xs font-bold text-[#20223A] transition hover:bg-[#FAF9F5] disabled:opacity-45 sm:inline-flex"
            >
              <Download size={14} />
              <span>CSV</span>
            </button>

            <Link
              to="/customers"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#4F46E5] px-3.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#4338CA]"
            >
              <Users size={14} />
              <span>Customers</span>
            </Link>
          </div>
        </header>

        {error ? (
          <ErrorPanel message={error} onRetry={retryLoading} />
        ) : (
          <>
            {/* COMPACT MOBILE SUMMARY BANNER */}
            <MobileCompactLedgerSummary
              openingBalance={openingBalance}
              totalDebit={ledgerData.totalDebit}
              totalCredit={ledgerData.totalCredit}
              closingBalance={ledgerData.outstanding}
              loading={loading}
            />

            {/* DESKTOP SUMMARY CARDS */}
            <div className="hidden sm:block">
              <LedgerSummaryCards
                openingBalance={openingBalance}
                totalDebit={ledgerData.totalDebit}
                totalCredit={ledgerData.totalCredit}
                closingBalance={ledgerData.outstanding}
              />
            </div>

            {/* FILTERS */}
            <LedgerFilters
              filters={filters}
              onChange={setFilters}
              onReset={resetFilters}
              resultCount={filteredTransactions.length}
              loading={loading}
            />

            {/* FILTERED RANGE TOTALS STRIP (SHOWN WHEN FILTERING) */}
            {hasActiveFilters && !loading && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200/80 bg-indigo-50/60 px-3.5 py-2.5 text-xs">
                <span className="font-bold text-[#20223A]">
                  Filtered ({filteredTransactions.length} entries):
                </span>
                <div className="flex flex-wrap items-center gap-3 tabular-nums">
                  <span className="font-semibold text-amber-800">
                    Debit: <strong>{currency(filteredTotals.debit)}</strong>
                  </span>
                  <span className="font-semibold text-emerald-700">
                    Credit: <strong>{currency(filteredTotals.credit)}</strong>
                  </span>
                </div>
              </div>
            )}

            {/* LEDGER TABLE / MOBILE LIST */}
            <LedgerTable
              transactions={filteredTransactions}
              loading={loading}
              error=""
              onRetry={retryLoading}
            />
          </>
        )}
      </div>
    </main>
  );
}
