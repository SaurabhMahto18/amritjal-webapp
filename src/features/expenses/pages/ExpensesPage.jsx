import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Plus,
  Receipt,
  Search,
  Trash2,
  RefreshCw,
  Download,
  SlidersHorizontal,
  X,
  Wallet,
  TrendingUp,
  Layers,
  ArrowLeft,
} from "lucide-react";

import expenseService from "../services/expenseService";

const CATEGORIES = [
  { value: "fuel", label: "Fuel" },
  { value: "salary", label: "Salary" },
  { value: "rent", label: "Rent" },
  { value: "maintenance", label: "Maintenance" },
  { value: "supplies", label: "Supplies" },
  { value: "utilities", label: "Utilities" },
  { value: "transport", label: "Transport" },
  { value: "other", label: "Other" },
];

const CATEGORY_LABELS = Object.fromEntries(
  CATEGORIES.map((item) => [item.value, item.label])
);

const PAYMENT_LABELS = {
  cash: "Cash",
  upi: "UPI",
  bank_transfer: "Bank Transfer",
  other: "Other",
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatDate = (value) => {
  if (!value) return "—";
  const dateObj = new Date(value);
  if (Number.isNaN(dateObj.getTime())) {
    const [year, month, day] = String(value).slice(0, 10).split("-");
    return year && month && day ? `${day}/${month}/${year}` : "—";
  }
  return dateObj.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function exportCSV(rows) {
  const columns = [
    "expense_date",
    "title",
    "category",
    "payment_method",
    "amount",
    "notes",
  ];

  const escapeCSV = (value) => {
    let text = String(value ?? "");
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };

  const csv = [
    columns.join(","),
    ...rows.map((row) => columns.map((key) => escapeCSV(row[key])).join(",")),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `business-expenses-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ExpensesPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);

  const [deletingId, setDeletingId] = useState(null);

  const loadExpenses = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await expenseService.getAll();
      setExpenses(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.message || "Unable to load expenses.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  useEffect(() => {
    const message = location.state?.success;
    if (!message) return;
    setSuccess(message);
    navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Expenses | Amrit Jal";
    return () => {
      document.title = prevTitle;
    };
  }, []);

  const filteredExpenses = useMemo(() => {
    const query = search.trim().toLowerCase();

    return expenses.filter((expense) => {
      if (categoryFilter !== "all" && expense.category !== categoryFilter) {
        return false;
      }
      if (paymentFilter !== "all" && expense.payment_method !== paymentFilter) {
        return false;
      }

      const expenseDate = String(expense.expense_date || "").slice(0, 10);
      if (fromDate && expenseDate < fromDate) return false;
      if (toDate && expenseDate > toDate) return false;

      if (!query) return true;

      return [
        expense.title,
        expense.notes,
        CATEGORY_LABELS[expense.category],
        PAYMENT_LABELS[expense.payment_method],
      ].some((val) => String(val ?? "").toLowerCase().includes(query));
    });
  }, [expenses, search, categoryFilter, paymentFilter, fromDate, toDate]);

  const { allTotal, filteredTotal } = useMemo(() => {
    const sum = (list) =>
      list.reduce((acc, item) => acc + (Number(item.amount) || 0), 0);
    return {
      allTotal: sum(expenses),
      filteredTotal: sum(filteredExpenses),
    };
  }, [expenses, filteredExpenses]);

  const categorySummary = useMemo(
    () =>
      CATEGORIES.map((cat) => {
        const items = expenses.filter((e) => e.category === cat.value);
        return {
          ...cat,
          count: items.length,
          total: items.reduce((s, e) => s + (Number(e.amount) || 0), 0),
        };
      })
        .filter((item) => item.count > 0)
        .sort((a, b) => b.total - a.total),
    [expenses]
  );

  const activeFilterCount = [
    categoryFilter !== "all",
    paymentFilter !== "all",
    Boolean(fromDate),
    Boolean(toDate),
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch("");
    setCategoryFilter("all");
    setPaymentFilter("all");
    setFromDate("");
    setToDate("");
  };

  const handleDelete = async (expense) => {
    if (deletingId) return;
    if (!window.confirm(`Delete "${expense.title}"? This cannot be undone.`)) {
      return;
    }

    try {
      setDeletingId(expense.id);
      setError("");
      setSuccess("");
      await expenseService.delete(expense.id);
      setExpenses((prev) => prev.filter((item) => item.id !== expense.id));
      setSuccess("Expense deleted.");
    } catch (err) {
      setError(err?.message || "Unable to delete expense.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf8f5] text-slate-900">
      <div className="mx-auto w-full max-w-[1380px] space-y-3.5 px-3 pb-24 pt-3.5 sm:space-y-4 sm:px-6 sm:pt-5">
        {/* Top Header Bar (Matching Ledger Header) */}
        <header className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-indigo-600 shadow-2xs transition hover:bg-indigo-50/50"
            >
              <ArrowLeft size={14} />
              <span>Dashboard</span>
            </button>

            <div className="flex items-center gap-2">
              <span className="hidden h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 sm:flex">
                <Receipt size={17} />
              </span>
              <div>
                <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  Business Expenses
                </h1>
                <p className="text-[11px] text-slate-500">
                  {categorySummary.length} categories · {expenses.length} total entries
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadExpenses}
              disabled={loading}
              aria-label="Refresh expenses"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            </button>

            <button
              type="button"
              onClick={() => exportCSV(filteredExpenses)}
              disabled={!filteredExpenses.length || loading}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-40"
            >
              <Download size={14} />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={() => navigate("/expenses/new")}
              className="hidden h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 sm:inline-flex"
            >
              <Plus size={15} />
              <span>Add Expense</span>
            </button>
          </div>
        </header>

        {/* Status Alerts */}
        {success && (
          <div
            role="status"
            className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2 text-xs font-medium text-emerald-800"
          >
            <span>{success}</span>
            <button type="button" onClick={() => setSuccess("")} aria-label="Dismiss">
              <X size={14} />
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2 text-xs font-medium text-rose-800"
          >
            <span>{error}</span>
            <button type="button" onClick={() => setError("")} aria-label="Dismiss">
              <X size={14} />
            </button>
          </div>
        )}

        {/* KPI Cards Row (Matching Ledger 3/4 Card Style with Dark Highlight Card) */}
        <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
          {/* Filtered Expenditure */}
          <article className="flex items-start justify-between rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Filtered Spend
              </p>
              <p className="mt-1.5 truncate text-lg font-extrabold tabular-nums text-rose-600 sm:text-2xl">
                {loading ? "—" : formatCurrency(filteredTotal)}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                {filteredExpenses.length} matching records
              </p>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
              <TrendingUp size={16} />
            </span>
          </article>

          {/* Total Records */}
          <article className="flex items-start justify-between rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Total Records
              </p>
              <p className="mt-1.5 truncate text-lg font-extrabold tabular-nums text-slate-900 sm:text-2xl">
                {loading ? "—" : expenses.length}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Across {categorySummary.length} active categories
              </p>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Layers size={16} />
            </span>
          </article>

          {/* Dark Highlight Card: Total Expenditure (Matching Closing Balance Card) */}
          <article className="col-span-2 flex items-start justify-between rounded-2xl bg-[#161822] p-3.5 text-white shadow-sm sm:col-span-1 sm:p-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Total Expenditure
              </p>
              <p className="mt-1.5 truncate text-lg font-extrabold tabular-nums text-amber-400 sm:text-2xl">
                {loading ? "—" : formatCurrency(allTotal)}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                All recorded outflow
              </p>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-indigo-300">
              <Wallet size={16} />
            </span>
          </article>
        </section>

        {/* Search + Filter Bar & Category Pill Strip (Matching Ledger Filter Card) */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs sm:p-3.5">
          <div className="relative flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, category, payment method, notes..."
                aria-label="Search expenses"
                className="h-10 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 pl-9 pr-3 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 sm:text-sm"
              />
            </div>

            <button
              type="button"
              onClick={() => setFilterOpen((v) => !v)}
              className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition ${
                filterOpen || activeFilterCount > 0
                  ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                  : "border-slate-200/90 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <SlidersHorizontal size={14} />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-[10px] text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Filter Popover */}
            {filterOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setFilterOpen(false)}
                />
                <div className="absolute right-0 top-11 z-30 w-[min(20rem,calc(100vw-1.5rem))] rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      Filter Expenses
                    </span>
                    {(activeFilterCount > 0 || search) && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="text-[11px] font-semibold text-indigo-600 hover:underline"
                      >
                        Reset all
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="text-[11px] font-medium text-slate-600">
                      Category
                      <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="mt-1 h-9 w-full rounded-xl border border-slate-200 bg-white px-2 text-xs text-slate-800 outline-none focus:border-indigo-600"
                      >
                        <option value="all">All</option>
                        {CATEGORIES.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="text-[11px] font-medium text-slate-600">
                      Payment
                      <select
                        value={paymentFilter}
                        onChange={(e) => setPaymentFilter(e.target.value)}
                        className="mt-1 h-9 w-full rounded-xl border border-slate-200 bg-white px-2 text-xs text-slate-800 outline-none focus:border-indigo-600"
                      >
                        <option value="all">All</option>
                        {Object.entries(PAYMENT_LABELS).map(([val, label]) => (
                          <option key={val} value={val}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="text-[11px] font-medium text-slate-600">
                      From Date
                      <input
                        type="date"
                        value={fromDate}
                        max={toDate || undefined}
                        onChange={(e) => setFromDate(e.target.value)}
                        className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-2 text-xs text-slate-800 outline-none focus:border-indigo-600"
                      />
                    </label>

                    <label className="text-[11px] font-medium text-slate-600">
                      To Date
                      <input
                        type="date"
                        value={toDate}
                        min={fromDate || undefined}
                        onChange={(e) => setToDate(e.target.value)}
                        className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-2 text-xs text-slate-800 outline-none focus:border-indigo-600"
                      />
                    </label>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Pill Filter Bar + Entry Count */}
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                onClick={() => setCategoryFilter("all")}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  categoryFilter === "all"
                    ? "bg-indigo-600 text-white shadow-2xs"
                    : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                All
              </button>

              {categorySummary.map((item) => {
                const active = categoryFilter === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() =>
                      setCategoryFilter(active ? "all" : item.value)
                    }
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition ${
                      active
                        ? "bg-indigo-600 font-semibold text-white shadow-2xs"
                        : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <span className="shrink-0 text-[11px] font-medium text-slate-400">
              {filteredExpenses.length} entries
            </span>
          </div>
        </section>

        {/* Expense Entries Card (Matching Ledger Entries Table Card) */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
          {/* Section Sub-Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                Expense Entries
              </h2>
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-600">
                {filteredExpenses.length}
              </span>
            </div>

            {/* Pastel Summary Strip (Matching Debit/Credit Strip in Ledger) */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 rounded-xl bg-rose-50/80 px-3 py-1.5 text-xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
                  Filtered Outflow
                </span>
                <span className="font-extrabold tabular-nums text-rose-600">
                  {loading ? "—" : formatCurrency(filteredTotal)}
                </span>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
              <RefreshCw size={16} className="animate-spin text-indigo-600" />
              <span>Loading expense entries...</span>
            </div>
          ) : error && expenses.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-xs font-semibold text-slate-800">
                Unable to load expense records
              </p>
              <button
                type="button"
                onClick={loadExpenses}
                className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Retry
              </button>
            </div>
          ) : filteredExpenses.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <Receipt size={26} className="mx-auto mb-2 text-slate-300" />
              <p className="text-xs font-semibold text-slate-800">
                {expenses.length === 0
                  ? "No expenses recorded yet"
                  : "No matching entries found"}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {expenses.length === 0
                  ? "Record your first business expense to get started."
                  : "Try adjusting your search or filter pills."}
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Compact List */}
              <div className="divide-y divide-slate-100 md:hidden">
                {filteredExpenses.map((expense) => (
                  <article
                    key={expense.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold text-indigo-600">
                        {CATEGORY_LABELS[expense.category] || "Other"}
                      </p>
                      <p className="truncate text-xs font-bold text-slate-900">
                        {expense.title}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-400">
                        {formatDate(expense.expense_date)} ·{" "}
                        {PAYMENT_LABELS[expense.payment_method] || "Other"}
                        {expense.notes ? ` · ${expense.notes}` : ""}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-xs font-extrabold tabular-nums text-rose-600">
                        {formatCurrency(expense.amount)}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleDelete(expense)}
                        disabled={Boolean(deletingId)}
                        aria-label={`Delete ${expense.title}`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                      >
                        {deletingId === expense.id ? (
                          <RefreshCw size={13} className="animate-spin" />
                        ) : (
                          <Trash2 size={14} />
                        )}
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {/* Desktop Ledger-Style Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-100 bg-[#faf8f5]/70 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Description</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Payment Mode</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="w-12 px-4 py-3 text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredExpenses.map((expense) => (
                      <tr
                        key={expense.id}
                        className="transition hover:bg-[#faf8f5]/60"
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                          {formatDate(expense.expense_date)}
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-[11px] font-bold text-indigo-600">
                            {CATEGORY_LABELS[expense.category] || "Other"}
                          </p>
                          <p className="font-semibold text-slate-900">
                            {expense.title}
                          </p>
                          {expense.notes && (
                            <p className="max-w-md truncate text-[11px] text-slate-400">
                              {expense.notes}
                            </p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-600">
                            {CATEGORY_LABELS[expense.category] || "Other"}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            {PAYMENT_LABELS[expense.payment_method] || "Other"}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-extrabold tabular-nums text-rose-600">
                          {formatCurrency(expense.amount)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete(expense)}
                            disabled={Boolean(deletingId)}
                            title="Delete expense"
                            aria-label={`Delete ${expense.title}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                          >
                            {deletingId === expense.id ? (
                              <RefreshCw size={14} className="animate-spin" />
                            ) : (
                              <Trash2 size={14} />
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Mobile Floating Action Button (Indigo Theme) */}
      <button
        type="button"
        onClick={() => navigate("/expenses/new")}
        aria-label="Add new expense"
        className="fixed bottom-5 right-4 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-indigo-600 px-4 text-xs font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-700 active:scale-95 sm:hidden"
      >
        <Plus size={18} />
        <span>Add Expense</span>
      </button>
    </div>
  );
}
