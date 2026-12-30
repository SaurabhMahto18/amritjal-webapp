
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Wallet,
  X,
} from "lucide-react";

import WalletFilters from "../components/WalletFilters";
import WalletTransactionList from "../components/WalletTransactionList";
import useWalletTransactions from "../hooks/useWalletTransactions";

const EMPTY_FILTERS = {
  min: "",
  max: "",
  from: "",
  to: "",
  key: "",
  type: "",
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

export default function WalletTransactionsPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { transactions, loading, error, refresh } = useWalletTransactions();
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  // SEO: Private Wallet Transactions Page
  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Wallet Transactions | Amrit Jal";

    const setMeta = (name, content) => {
      let element = document.head.querySelector(`meta[name="${name}"]`);
      const existed = Boolean(element);
      const previousContent = element?.getAttribute("content");

      if (!element) {
        element = document.createElement("meta");
        element.setAttribute("name", name);
        document.head.appendChild(element);
      }

      element.setAttribute("content", content);

      return () => {
        if (!existed) {
          element.remove();
        } else {
          element.setAttribute("content", previousContent ?? "");
        }
      };
    };

    const cleanups = [
      setMeta(
        "description",
        "View and manage wallet transactions, filter payments and review transaction history in Amrit Jal."
      ),
      setMeta("robots", "noindex, nofollow"),
      setMeta("googlebot", "noindex, nofollow"),
    ];

    return () => {
      document.title = previousTitle;
      cleanups.forEach((cleanup) => cleanup());
    };
  }, []);

  // FILTER TRANSACTIONS
  const filteredTransactions = useMemo(() => {
    const list = Array.isArray(transactions) ? transactions : [];

    return list.filter((item) => {
      const amount = Number(item.amount) || 0;

      if (filters.min !== "" && amount < Number(filters.min)) {
        return false;
      }

      if (filters.max !== "" && amount > Number(filters.max)) {
        return false;
      }

      if (filters.from && item.date) {
        const itemDate = String(item.date).slice(0, 10);
        if (itemDate < filters.from) return false;
      }

      if (filters.to && item.date) {
        const itemDate = String(item.date).slice(0, 10);
        if (itemDate > filters.to) return false;
      }

      if (filters.key) {
        const query = filters.key.trim().toLowerCase();
        const searchText = [
          item.key,
          item.description,
          item.reference,
          item.title,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!searchText.includes(query)) return false;
      }

      if (filters.type && item.type !== filters.type) {
        return false;
      }

      return true;
    });
  }, [transactions, filters]);

  // LIVE WALLET METRICS
  const summary = useMemo(() => {
    return filteredTransactions.reduce(
      (acc, item) => {
        const amt = Number(item.amount) || 0;
        const kind = String(item.type || "").toLowerCase();

        if (
          kind === "in" ||
          kind === "credit" ||
          kind === "inflow" ||
          kind === "received"
        ) {
          acc.credit += amt;
        } else if (
          kind === "out" ||
          kind === "debit" ||
          kind === "outflow" ||
          kind === "spent"
        ) {
          acc.debit += amt;
        } else {
          acc.total += amt;
        }
        return acc;
      },
      { credit: 0, debit: 0, total: 0 }
    );
  }, [filteredTransactions]);

  const netVolume =
    summary.credit > 0 || summary.debit > 0
      ? summary.credit - summary.debit
      : summary.total;

  const activeFilterCount = Object.values(filters).filter(
    (val) => val !== ""
  ).length;

  return (
    <div className="min-h-screen bg-[#faf8f5] text-slate-900">
      <div className="mx-auto w-full max-w-5xl space-y-3 px-3 pb-16 pt-3.5 sm:space-y-4 sm:px-6 sm:pt-5">
        {/* Compact 3-Card Summary Row */}
        <section data-aj-mobile-summary className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
          {/* Money In / Credit */}
          <article className="flex items-start justify-between rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Money In
              </p>
              <p className="mt-1.5 truncate text-base font-extrabold tabular-nums text-emerald-600 sm:text-xl">
                {loading ? "—" : formatCurrency(summary.credit)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Total incoming
              </p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ArrowDownLeft size={16} />
            </span>
          </article>

          {/* Money Out / Debit */}
          <article className="flex items-start justify-between rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Money Out
              </p>
              <p className="mt-1.5 truncate text-base font-extrabold tabular-nums text-rose-600 sm:text-xl">
                {loading ? "—" : formatCurrency(summary.debit)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Total outgoing
              </p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <ArrowUpRight size={16} />
            </span>
          </article>

          {/* Dark Slate Highlight Card (#161822) */}
          <article className="col-span-2 flex items-start justify-between rounded-2xl bg-[#161822] p-3.5 text-white shadow-sm sm:col-span-1 sm:p-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {activeFilterCount > 0 ? "Filtered Net" : "Net Wallet Balance"}
              </p>
              <p className="mt-1.5 truncate text-base font-extrabold tabular-nums text-amber-400 sm:text-xl">
                {loading ? "—" : formatCurrency(netVolume)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {filteredTransactions.length}{" " + amritStaticT("of") + " "}{transactions?.length || 0}{" " + amritStaticT("entries")}</p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={refresh}
                disabled={loading}
                aria-label={amritStaticT("Refresh wallet transactions")}
                title={amritStaticT("Refresh")}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-slate-300 transition hover:bg-white/20 hover:text-white disabled:opacity-50"
              >
                <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              </button>
              <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-indigo-300 sm:flex">
                <Wallet size={15} />
              </span>
            </div>
          </article>
        </section>

        {/* Single-Row Filters Card */}
        <section data-aj-mobile-toolbar className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs sm:p-3.5">
          <WalletFilters onSearch={setFilters} />
        </section>

        {/* Active Filter Banner */}
        {activeFilterCount > 0 && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3.5 py-2 text-xs text-indigo-900">
            <span>{amritStaticT("Showing") + " "}<strong>{filteredTransactions.length}</strong> filtered{" "}
              {filteredTransactions.length === 1 ? amritStaticT("entry") : amritStaticT("entries")}
            </span>
            <button
              type="button"
              onClick={() => setFilters(EMPTY_FILTERS)}
              className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
            >
              <X size={13} />
              <span>{amritStaticT("Clear filters")}</span>
            </button>
          </div>
        )}

        {/* Transactions Feed Card */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
          <WalletTransactionList
            transactions={filteredTransactions}
            loading={loading}
            error={error}
            onRetry={refresh}
          />
        </section>
      </div>
    </div>
  );
}
