
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  Plus,
  Receipt,
  Search,
  Trash2,
  RefreshCw,
  Wallet,
  CalendarDays,
  TrendingUp,
  Download,
  X,
} from "lucide-react";

import expenseService from "../services/expenseService";

const categories = [
  { value: "fuel", label: "Fuel" },
  { value: "salary", label: "Salary" },
  { value: "rent", label: "Rent" },
  { value: "maintenance", label: "Maintenance" },
  { value: "supplies", label: "Supplies" },
  { value: "utilities", label: "Utilities" },
  { value: "transport", label: "Transport" },
  { value: "other", label: "Other" },
];

const categoryLabels = Object.fromEntries(
  categories.map((item) => [item.value, item.label])
);

const paymentLabels = {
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

  const [year, month, day] = String(value)
    .slice(0, 10)
    .split("-");

  if (!year || !month || !day) return "—";

  return `${day}/${month}/${year}`;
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

    // Protect against spreadsheet formula injection.
    if (/^[=+\-@\t\r]/.test(text)) {
      text = `'${text}`;
    }

    return `"${text.replaceAll('"', '""')}"`;
  };

  const csv = [
    columns.join(","),
    ...rows.map((row) =>
      columns.map((key) => escapeCSV(row[key])).join(",")
    ),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `business-expenses-${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;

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

  const [deletingId, setDeletingId] = useState(null);
  const [showQuickActions, setShowQuickActions] = useState(false);

  // LOAD EXPENSES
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

  // SUCCESS MESSAGE FROM CREATE PAGE
  useEffect(() => {
    const message = location.state?.success;

    if (!message) return;

    setSuccess(message);

    navigate(location.pathname, {
      replace: true,
      state: null,
    });
  }, [location.pathname, location.state, navigate]);

  // FILTER EXPENSES
  const filteredExpenses = useMemo(() => {
    const query = search.trim().toLowerCase();

    return expenses.filter((expense) => {
      const matchesCategory =
        categoryFilter === "all" ||
        expense.category === categoryFilter;

      const matchesPayment =
        paymentFilter === "all" ||
        expense.payment_method === paymentFilter;

      const matchesSearch =
        !query ||
        [
          expense.title,
          expense.notes,
          expense.category,
          categoryLabels[expense.category],
          paymentLabels[expense.payment_method],
        ].some((value) =>
          String(value ?? "").toLowerCase().includes(query)
        );

      const expenseDate = String(
        expense.expense_date || ""
      ).slice(0, 10);

      const matchesFrom =
        !fromDate || expenseDate >= fromDate;

      const matchesTo =
        !toDate || expenseDate <= toDate;

      return (
        matchesCategory &&
        matchesPayment &&
        matchesSearch &&
        matchesFrom &&
        matchesTo
      );
    });
  }, [
    expenses,
    search,
    categoryFilter,
    paymentFilter,
    fromDate,
    toDate,
  ]);

  // TOTAL EXPENDITURE
  const totalExpense = useMemo(
    () =>
      filteredExpenses.reduce(
        (sum, expense) =>
          sum + (Number(expense.amount) || 0),
        0
      ),
    [filteredExpenses]
  );

  const allExpenseTotal = useMemo(
    () =>
      expenses.reduce(
        (sum, expense) =>
          sum + (Number(expense.amount) || 0),
        0
      ),
    [expenses]
  );

  // CATEGORY SUMMARY
  const categorySummary = useMemo(
    () =>
      categories
        .map((category) => {
          const matching = filteredExpenses.filter(
            (expense) => expense.category === category.value
          );

          return {
            ...category,
            count: matching.length,
            total: matching.reduce(
              (sum, expense) =>
                sum + (Number(expense.amount) || 0),
              0
            ),
          };
        })
        .filter((item) => item.count > 0)
        .sort((a, b) => b.total - a.total),
    [filteredExpenses]
  );

  // CLEAR FILTERS
  const clearFilters = () => {
    setSearch("");
    setCategoryFilter("all");
    setPaymentFilter("all");
    setFromDate("");
    setToDate("");
  };

  const hasFilters =
    Boolean(search) ||
    categoryFilter !== "all" ||
    paymentFilter !== "all" ||
    Boolean(fromDate) ||
    Boolean(toDate);

  // DELETE EXPENSE
  const handleDelete = async (expense) => {
    if (deletingId) return;

    const confirmed = window.confirm(
      `Delete "${expense.title}" expense? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setDeletingId(expense.id);
      setError("");
      setSuccess("");

      await expenseService.delete(expense.id);

      setExpenses((previous) =>
        previous.filter((item) => item.id !== expense.id)
      );

      setSuccess("Expense deleted successfully.");
    } catch (err) {
      setError(
        err?.message || "Unable to delete the expense."
      );
    } finally {
      setDeletingId(null);
    }
  };

  
  // SEO: Expenses page
  useEffect(() => {
    const previousTitle = document.title;

    document.title = "Expenses | Amrit Jal";

    const setMeta = (name, content) => {
      let element = document.head.querySelector(
        `meta[name="${name}"]`
      );

      if (!element) {
        element = document.createElement("meta");
        element.setAttribute("name", name);
        document.head.appendChild(element);
      }

      const previousContent = element.getAttribute("content");

      element.setAttribute("content", content);

      return () => {
        if (previousContent === null) {
          element.remove();
        } else {
          element.setAttribute("content", previousContent);
        }
      };
    };

    const cleanups = [
      setMeta(
        "description",
        "Manage business expenses, track payments, review expenditure and maintain expense records with Amrit Jal."
      ),
      setMeta("robots", "noindex, nofollow"),
      setMeta("googlebot", "noindex, nofollow"),
    ];

    return () => {
      document.title = previousTitle;
      cleanups.forEach((cleanup) => cleanup());
    };
  }, []);



  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 px-3 pb-28 pt-3 sm:space-y-5 sm:px-5 sm:pb-24 sm:pt-5 lg:px-7">
      {success && (
        <div role="status" className="flex items-center justify-between gap-3 border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-700">
          <span>{success}</span>
          <button type="button" onClick={() => setSuccess("")} aria-label="Dismiss success">
            <X size={16} />
          </button>
        </div>
      )}
      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
          <span>{error}</span>
          <button type="button" onClick={() => setError("")} aria-label="Dismiss error">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Summary cards */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:gap-4">
        <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-medium text-slate-500 sm:text-xs">Total expenditure</p>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 sm:h-9 sm:w-9">
              <Wallet size={16} />
            </span>
          </div>
          <p className="mt-2 truncate text-lg font-bold tracking-tight text-slate-900 sm:mt-3 sm:text-xl">
            {loading ? "—" : formatCurrency(allExpenseTotal)}
          </p>
          <p className="mt-1 text-[10px] text-slate-400 sm:text-[11px]">All recorded expenses</p>
        </article>

        <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-medium text-slate-500 sm:text-xs">Filtered total</p>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 sm:h-9 sm:w-9">
              <TrendingUp size={16} />
            </span>
          </div>
          <p className="mt-2 truncate text-lg font-bold tracking-tight text-slate-900 sm:mt-3 sm:text-xl">
            {loading ? "—" : formatCurrency(totalExpense)}
          </p>
          <p className="mt-1 text-[10px] text-slate-400 sm:text-[11px]">{filteredExpenses.length} matching records</p>
        </article>

        <article className="col-span-2 flex min-w-0 items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:col-span-1 sm:block sm:p-4">
          <div className="flex items-center gap-2 sm:justify-between">
            <div>
              <p className="text-[11px] font-medium text-slate-500 sm:text-xs">Total records</p>
              <p className="mt-1 text-lg font-bold tracking-tight text-slate-900 sm:mt-3 sm:text-xl">
                {loading ? "—" : expenses.length}
              </p>
              <p className="mt-0.5 text-[10px] text-slate-400 sm:text-[11px]">Across all dates</p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700 sm:hidden">
              <Receipt size={16} />
            </span>
          </div>
          <span className="hidden h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-700 sm:flex">
            <Receipt size={17} />
          </span>
        </article>
      </section>

      {/* Search and filters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
        <div className="flex items-center gap-2.5">
          <div className="relative min-w-0 flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search expenses or notes..."
              aria-label="Search expenses"
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:bg-white sm:h-11 sm:text-sm"
            />
          </div>

          <details className="group relative shrink-0">
            <summary className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:h-11 sm:px-4 sm:text-sm">
              <span>Filter</span>
              {hasFilters && <span className="h-1.5 w-1.5 rounded-full bg-cyan-600" />}
              <span className="text-slate-400 transition group-open:rotate-180">⌄</span>
            </summary>
            <div className="absolute right-0 top-12 z-30 w-[min(19rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl sm:top-14 sm:w-80 sm:p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-bold text-slate-800 sm:text-sm">Filter expenses</p>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-[11px] font-semibold text-cyan-700 hover:text-cyan-800"
                  >
                    Clear all
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="text-[10px] font-medium text-slate-500 sm:text-xs">
                  Category
                  <select
                    value={categoryFilter}
                    onChange={(event) => setCategoryFilter(event.target.value)}
                    aria-label="Filter category"
                    className="mt-1.5 h-9 w-full rounded-xl border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-cyan-600"
                  >
                    <option value="all">All categories</option>
                    {categories.map((category) => (
                      <option key={category.value} value={category.value}>{category.label}</option>
                    ))}
                  </select>
                </label>
                <label className="text-[10px] font-medium text-slate-500 sm:text-xs">
                  Payment
                  <select
                    value={paymentFilter}
                    onChange={(event) => setPaymentFilter(event.target.value)}
                    aria-label="Filter payment method"
                    className="mt-1.5 h-9 w-full rounded-xl border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-cyan-600"
                  >
                    <option value="all">All payments</option>
                    {Object.entries(paymentLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>
                <label className="text-[10px] font-medium text-slate-500 sm:text-xs">
                  From date
                  <input
                    type="date"
                    value={fromDate}
                    max={toDate || undefined}
                    onChange={(event) => setFromDate(event.target.value)}
                    className="mt-1.5 h-9 w-full rounded-xl border border-slate-200 px-2 text-xs text-slate-700"
                  />
                </label>
                <label className="text-[10px] font-medium text-slate-500 sm:text-xs">
                  To date
                  <input
                    type="date"
                    value={toDate}
                    min={fromDate || undefined}
                    onChange={(event) => setToDate(event.target.value)}
                    className="mt-1.5 h-9 w-full rounded-xl border border-slate-200 px-2 text-xs text-slate-700"
                  />
                </label>
              </div>
            </div>
          </details>
        </div>
      </section>

      {/* Category breakdown */}
      {!loading && categorySummary.length > 0 && (
        <details className="group rounded-2xl border border-slate-200 bg-white">
          <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-3 text-xs font-semibold text-slate-800">
            <span>Category breakdown <span className="ml-1 font-normal text-slate-400">({categorySummary.length})</span></span>
            <span className="text-slate-400 transition group-open:rotate-180">⌄</span>
          </summary>
          <div className="grid grid-cols-2 gap-2 border-t border-slate-100 p-2 sm:grid-cols-4">
            {categorySummary.map((item) => (
              <button
                type="button"
                key={item.value}
                onClick={() => setCategoryFilter(categoryFilter === item.value ? "all" : item.value)}
                className={`border p-2.5 text-left transition ${
                  categoryFilter === item.value
                    ? "border-cyan-500 bg-cyan-50"
                    : "border-slate-200 bg-slate-50 hover:border-slate-300"
                }`}
              >
                <p className="text-[10px] text-slate-500">{item.label}</p>
                <p className="mt-1 text-sm font-bold text-slate-900">{formatCurrency(item.total)}</p>
                <p className="mt-0.5 text-[10px] text-slate-400">{item.count} record(s)</p>
              </button>
            ))}
          </div>
        </details>
      )}

      {/* Expense history */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-3.5 py-3.5 sm:px-5">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Expense history</h2>
            <p className="mt-0.5 text-[10px] text-slate-500">{filteredExpenses.length} records</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-slate-400">Filtered amount</p>
            <p className="text-sm font-bold tabular-nums text-slate-900">{loading ? "—" : formatCurrency(totalExpense)}</p>
          </div>
        </div>

        {loading ? (
          <div className="px-4 py-12 text-center text-xs text-slate-500">
            <RefreshCw size={20} className="mx-auto mb-2 animate-spin text-cyan-700" />
            Loading expenses...
          </div>
        ) : error && expenses.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm font-semibold text-slate-800">Unable to load expense records.</p>
            <button type="button" onClick={loadExpenses} className="mt-3 bg-cyan-700 px-4 py-2 text-xs font-semibold text-white">Try again</button>
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <Receipt size={30} className="mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-semibold text-slate-800">
              {expenses.length === 0 ? "No expenses recorded yet" : "No matching expenses found"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {expenses.length === 0 ? "Record your first business expense to get started." : "Try changing your search or filters."}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile app-style list */}
            <div className="divide-y divide-slate-100 md:hidden">
              {filteredExpenses.map((expense) => (
                <article key={expense.id} className="flex items-start gap-3 px-3.5 py-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
                    <Receipt size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-slate-900">{expense.title}</p>
                        <p className="mt-0.5 text-[10px] text-slate-500">{formatDate(expense.expense_date)} · {paymentLabels[expense.payment_method] || "Other"}</p>
                      </div>
                      <p className="shrink-0 text-[13px] font-bold tabular-nums text-slate-900">{formatCurrency(expense.amount)}</p>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-600">
                        {categoryLabels[expense.category] || "Other"}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDelete(expense)}
                        disabled={Boolean(deletingId)}
                        aria-label={`Delete ${expense.title}`}
                        className="inline-flex h-7 w-7 items-center justify-center text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                      >
                        {deletingId === expense.id ? <RefreshCw size={14} className="animate-spin" /> : <Trash2 size={14} />}
                      </button>
                    </div>
                    {expense.notes && <p className="mt-1 truncate text-[10px] text-slate-400">{expense.notes}</p>}
                  </div>
                </article>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Expense</th>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Payment</th>
                    <th className="px-4 py-3 text-right font-semibold">Amount</th>
                    <th className="px-4 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredExpenses.map((expense) => (
                    <tr key={expense.id} className="transition hover:bg-slate-50">
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDate(expense.expense_date)}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{expense.title}</p>
                        {expense.notes && <p className="mt-0.5 max-w-xs truncate text-[10px] text-slate-500">{expense.notes}</p>}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{categoryLabels[expense.category] || "Other"}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{paymentLabels[expense.payment_method] || "Other"}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums text-slate-900">{formatCurrency(expense.amount)}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(expense)}
                          disabled={Boolean(deletingId)}
                          title="Delete expense"
                          aria-label={`Delete ${expense.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                        >
                          {deletingId === expense.id ? <RefreshCw size={15} className="animate-spin" /> : <Trash2 size={15} />}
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

      {/* Floating quick-action popup */}
      {showQuickActions && (
        <button
          type="button"
          aria-label="Close quick actions"
          className="fixed inset-0 z-30 cursor-default bg-slate-900/10"
          onClick={() => setShowQuickActions(false)}
        />
      )}

      {showQuickActions && (
        <div className="fixed bottom-[5.25rem] right-5 z-40 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
          <button
            type="button"
            onClick={() => {
              setShowQuickActions(false);
              navigate("/expenses/new");
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-slate-700 transition hover:bg-cyan-50 hover:text-cyan-800"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
              <Plus size={17} />
            </span>
            <span>
              Record expense
              <span className="mt-0.5 block text-[10px] font-normal text-slate-400">Add a new business expense</span>
            </span>
          </button>
          <button
            type="button"
            disabled={!filteredExpenses.length || loading}
            onClick={() => {
              exportCSV(filteredExpenses);
              setShowQuickActions(false);
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <Download size={16} />
            </span>
            <span>
              Export filtered CSV
              <span className="mt-0.5 block text-[10px] font-normal text-slate-400">Download visible records</span>
            </span>
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => setShowQuickActions((value) => !value)}
        aria-expanded={showQuickActions}
        aria-label={showQuickActions ? "Close quick actions" : "Open quick actions"}
        className="fixed bottom-5 right-5 z-40 inline-flex h-12 w-12 sm:bottom-7 sm:right-7 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-cyan-700 text-white shadow-lg shadow-cyan-900/25 transition hover:scale-105 hover:bg-cyan-800 focus:outline-none focus:ring-4 focus:ring-cyan-100"
      >
        {showQuickActions ? <X size={22} /> : <Plus size={23} />}
      </button>
    </div>
  );
}
