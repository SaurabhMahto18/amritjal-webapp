import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Boxes,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Download,
  FileText,
  Filter,
  LoaderCircle,
  Package,
  PackagePlus,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { jarService } from "../services/jarService";
import JarTransactionForm from "../components/JarTransactionForm";

const META = {
  opening: ["Opening Stock", "bg-emerald-50 text-emerald-700 ring-emerald-200/70"],
  loaded: ["Loaded to Employee", "bg-sky-50 text-sky-700 ring-sky-200/70"],
  unloaded: ["Unloaded to Warehouse", "bg-cyan-50 text-cyan-800 ring-cyan-200/70"],
  delivered: ["Customer Delivery", "bg-indigo-50 text-[#4F46E5] ring-indigo-200/70"],
  returned: ["Customer Return", "bg-teal-50 text-teal-700 ring-teal-200/70"],
  damaged: ["Damaged", "bg-amber-50 text-amber-700 ring-amber-200/70"],
  lost: ["Lost", "bg-rose-50 text-rose-700 ring-rose-200/70"],
  adjustment: ["Adjustment", "bg-violet-50 text-violet-700 ring-violet-200/70"],
};

const dateLabel = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

function Stat({ label, mobileLabel, value, detail, icon: Icon, tone = "indigo" }) {
  const isAccent = tone === "ink";

  const tones = {
    ink: "bg-white/10 text-indigo-200",
    indigo: "bg-indigo-50 text-[#4F46E5]",
    sky: "bg-sky-50 text-sky-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div
      className={`min-w-0 rounded-2xl border p-2.5 transition sm:p-4 ${
        isAccent
          ? "border-[#20223A] bg-[#20223A] text-white shadow-sm"
          : "border-[#E6E3DC] bg-white text-[#20223A] shadow-2xs"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p
            className={`truncate text-[10px] font-bold uppercase tracking-wide sm:text-[11px] ${
              isAccent ? "text-indigo-200" : "text-slate-500"
            }`}
          >
            <span className="sm:hidden">{mobileLabel || label}</span>
            <span className="hidden sm:inline">{label}</span>
          </p>
          <p
            className={`mt-1 text-lg font-extrabold tabular-nums tracking-tight sm:mt-1.5 sm:text-2xl ${
              isAccent ? "text-white" : "text-[#20223A]"
            }`}
          >
            {value ?? "—"}
          </p>
          <p
            className={`mt-0.5 truncate text-[10px] sm:mt-1 sm:text-[11px] ${
              isAccent ? "text-slate-300" : "text-slate-400"
            }`}
          >
            {detail}
          </p>
        </div>

        <span
          className={`flex size-8 shrink-0 items-center justify-center rounded-xl sm:size-10 ${tones[tone]}`}
        >
          <Icon size={16} className="sm:size-[18px]" />
        </span>
      </div>
    </div>
  );
}

function Badge({ type }) {
  const [label, classes] = META[type] || [
    type || "Unknown",
    "bg-slate-100 text-slate-600 ring-slate-200/70",
  ];
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-lg px-2 py-0.5 text-[10px] font-semibold ring-1 sm:px-2.5 sm:py-1 sm:text-[11px] ${classes}`}
    >
      {label}
    </span>
  );
}

export default function JarManagementPage() {
  const [transactions, setTransactions] = useState([]);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showReconcile, setShowReconcile] = useState(false);
  const [showTxFilters, setShowTxFilters] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState("all");
  const [physicalStock, setPhysicalStock] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [tx, productRows, customerRows, employeeRows, inventory] =
        await Promise.all([
          jarService.getTransactions(),
          jarService.getProducts(),
          jarService.getCustomers(),
          jarService.getEmployees(),
          jarService.getInventorySummary(),
        ]);
      setTransactions(tx);
      setProducts(productRows);
      setCustomers(customerRows);
      setEmployees(employeeRows);
      setSummary(inventory);
      setSelectedProduct((current) =>
        current !== "all" && !productRows.some((p) => p.id === current)
          ? "all"
          : current
      );
    } catch (err) {
      setError(err?.message || "Unable to load jar inventory.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
    const onUpdate = () => void loadData();
    window.addEventListener("amrit-jal-jars-updated", onUpdate);
    return () => window.removeEventListener("amrit-jal-jars-updated", onUpdate);
  }, [loadData]);

  // Close popups on Escape & lock background scroll when modal is open
  useEffect(() => {
    if (!showForm && !showReconcile) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !submitting) {
        setShowForm(false);
        setShowReconcile(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showForm, showReconcile, submitting]);

  useEffect(() => {
    const previousTitle = document.title;
    const names = ["description", "robots", "googlebot"];
    const previous = Object.fromEntries(
      names.map((name) => [
        name,
        document.querySelector(`meta[name="${name}"]`)?.getAttribute("content") ??
          null,
      ])
    );
    const setMeta = (name, content) => {
      let node = document.querySelector(`meta[name="${name}"]`);
      if (!node) {
        node = document.createElement("meta");
        node.setAttribute("name", name);
        document.head.appendChild(node);
      }
      node.setAttribute("content", content);
    };
    document.title = "Jar Management | Amrit Jal";
    setMeta(
      "description",
      "Manage product-wise water jar inventory, opening stock, employee transfers, customer deliveries, returns and stock reconciliation."
    );
    setMeta("robots", "noindex, nofollow, noarchive");
    setMeta("googlebot", "noindex, nofollow, noarchive");
    return () => {
      document.title = previousTitle;
      names.forEach((name) => {
        const node = document.querySelector(`meta[name="${name}"]`);
        if (previous[name] === null) node?.remove();
        else if (node) node.setAttribute("content", previous[name]);
      });
    };
  }, []);

  const productSummary = summary?.products?.find(
    (row) => row.productId === selectedProduct
  );

  const visibleTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (selectedProduct !== "all" && tx.productId !== selectedProduct)
        return false;
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;
      const date = String(tx.transactionDate || "").slice(0, 10);
      if (fromDate && date < fromDate) return false;
      if (toDate && date > toDate) return false;
      return [
        tx.customerName,
        tx.employeeName,
        tx.productName,
        tx.notes,
        tx.type,
        tx.id,
      ].some((value) => String(value || "").toLowerCase().includes(q));
    });
  }, [transactions, selectedProduct, typeFilter, fromDate, toDate, search]);

  async function createTransaction(data) {
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await jarService.createTransaction(data);
      setShowForm(false);
      setSuccess("Jar movement saved successfully.");
      await loadData();
    } catch (err) {
      setError(err?.message || "Unable to save movement.");
      throw err;
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteTransaction(tx) {
    if (
      !window.confirm(
        "Delete this transaction? Inventory will be recalculated from the remaining history."
      )
    )
      return;
    setDeletingId(tx.id);
    setError("");
    setSuccess("");
    try {
      await jarService.deleteTransaction(tx.id);
      await loadData();
      setSuccess("Transaction deleted.");
    } catch (err) {
      setError(err?.message || "Unable to delete transaction.");
    } finally {
      setDeletingId("");
    }
  }

  async function reconcile(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (selectedProduct === "all")
      return setError("Select one product before reconciling stock.");
    const actual = Number(physicalStock);
    if (!Number.isFinite(actual) || actual < 0)
      return setError("Enter a valid physical stock quantity.");
    if (!Number.isInteger(actual))
      return setError("Physical jar count must be a whole number.");
    const recorded = Number(productSummary?.available || 0);
    const difference = actual - recorded;
    if (!difference) {
      setSuccess("Physical stock already matches recorded stock.");
      setShowReconcile(false);
      return;
    }
    const direction = difference > 0 ? "increase" : "decrease";
    if (
      !window.confirm(
        `Product: ${productSummary.productName}\nRecorded: ${recorded}\nPhysical: ${actual}\nAdjustment: ${direction} ${Math.abs(difference)} jar(s).\n\nContinue?`
      )
    )
      return;
    setSubmitting(true);
    try {
      await jarService.createTransaction({
        type: "adjustment",
        productId: selectedProduct,
        quantity: Math.abs(difference),
        adjustmentDirection: direction,
        transactionDate: new Date().toISOString().slice(0, 10),
        notes: `Physical stock reconciliation. Recorded: ${recorded}; physical: ${actual}; difference: ${difference}.`,
      });
      setShowReconcile(false);
      setPhysicalStock("");
      await loadData();
      setSuccess(
        `Stock reconciled. ${direction === "increase" ? "+" : "−"}${Math.abs(
          difference
        )} jar(s).`
      );
    } catch (err) {
      setError(err?.message || "Unable to reconcile stock.");
    } finally {
      setSubmitting(false);
    }
  }

  const handleExportCsv = () => {
    if (!visibleTransactions.length) return;
    const headers = [
      "Date",
      "Movement Type",
      "Product",
      "Customer / Employee",
      "Quantity",
      "Notes",
    ];
    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const rows = visibleTransactions.map((tx) => [
      dateLabel(tx.transactionDate),
      META[tx.type]?.[0] || tx.type || "",
      tx.productName || "",
      tx.customerName || tx.employeeName || "Warehouse",
      tx.quantity ?? 0,
      tx.notes || "",
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `amrit-jal-jar-movements-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const clearFilters = () => {
    setSearch("");
    setTypeFilter("all");
    setFromDate("");
    setToDate("");
  };

  const activeTxFilterCount =
    Number(typeFilter !== "all") +
    Number(Boolean(fromDate)) +
    Number(Boolean(toDate));

  const hasFilters = Boolean(
    search || activeTxFilterCount > 0 || selectedProduct !== "all"
  );

  const reconcileDiff =
    productSummary &&
    physicalStock !== "" &&
    Number.isFinite(Number(physicalStock))
      ? Number(physicalStock) - Number(productSummary.available || 0)
      : null;

  return (
    <main className="min-h-full bg-[#FAF9F5] px-2.5 py-3 pb-24 text-[#20223A] sm:px-5 sm:py-5 md:pb-8 lg:px-8">
      <div className="mx-auto max-w-[1600px] space-y-3.5 sm:space-y-4">
        {/* Compact Action Bar */}
        <header className="flex flex-col gap-2.5 rounded-2xl border border-[#E6E3DC] bg-white p-3 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9.5 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5] ring-1 ring-indigo-100 sm:size-11">
              <Package size={20} />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-base font-extrabold tracking-tight text-[#20223A] sm:text-xl">
                Jar Management
              </h1>
              <p className="truncate text-[11px] text-slate-500 sm:text-xs">
                Warehouse stock, employee transfers & customer jar tracking
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedProduct}
              onChange={(e) => {
                setSelectedProduct(e.target.value);
                setShowReconcile(false);
              }}
              aria-label="Filter by product"
              className="min-h-[42px] min-w-0 flex-1 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5]/80 px-2.5 text-xs font-bold text-[#20223A] outline-none transition focus:border-[#4F46E5] focus:bg-white sm:w-48 sm:flex-initial sm:text-sm"
            >
              <option value="all">All products ({products.length})</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loading}
              aria-label="Refresh inventory"
              title="Refresh"
              className="flex size-[42px] shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white text-[#20223A] transition hover:bg-[#FAF9F5] disabled:opacity-50 touch-manipulation"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin text-[#4F46E5]" : ""}
              />
            </button>

            <button
              type="button"
              onClick={() => {
                setShowReconcile(true);
                setShowForm(false);
                setPhysicalStock(
                  productSummary
                    ? String(Math.max(0, productSummary.available))
                    : ""
                );
              }}
              className={`inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition touch-manipulation sm:px-3.5 sm:text-sm ${
                showReconcile
                  ? "border-indigo-200 bg-indigo-50 text-[#4F46E5]"
                  : "border-[#E6E3DC] bg-white text-[#20223A] hover:bg-[#FAF9F5]"
              }`}
            >
              <SlidersHorizontal size={15} />
              <span>Reconcile</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowForm(true);
                setShowReconcile(false);
              }}
              className="hidden min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#4338CA] md:inline-flex"
            >
              <PackagePlus size={16} />
              <span>Record Movement</span>
            </button>
          </div>
        </header>

        {/* Alerts */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800 sm:p-3.5 sm:text-sm"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span className="flex-1">{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
              className="text-rose-700 hover:text-rose-900"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800 sm:p-3.5 sm:text-sm"
          >
            <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-600" />
            <span className="flex-1">{success}</span>
            <button
              type="button"
              onClick={() => setSuccess("")}
              aria-label="Dismiss success"
              className="text-emerald-700 hover:text-emerald-900"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* 4-Card KPI Strip (2x2 on mobile, 4-col on desktop) */}
        <section className="grid grid-cols-2 gap-2 sm:gap-3.5 xl:grid-cols-4">
          <Stat
            label="Available in Warehouse"
            mobileLabel="In Warehouse"
            value={
              selectedProduct === "all"
                ? summary?.available
                : productSummary?.available
            }
            detail="Current warehouse stock"
            icon={Package}
            tone="ink"
          />
          <Stat
            label="With Customers"
            mobileLabel="With Customers"
            value={
              selectedProduct === "all"
                ? summary?.totalWithCustomers
                : productSummary?.totalWithCustomers
            }
            detail="Delivered minus returned"
            icon={Truck}
            tone="sky"
          />
          <Stat
            label="Total Delivered"
            mobileLabel="Delivered"
            value={
              selectedProduct === "all"
                ? summary?.totalDelivered
                : productSummary?.totalDelivered
            }
            detail="Cumulative deliveries"
            icon={PackagePlus}
            tone="emerald"
          />
          <Stat
            label="Total Returned"
            mobileLabel="Returned"
            value={
              selectedProduct === "all"
                ? summary?.totalReturned
                : productSummary?.totalReturned
            }
            detail="Cumulative returns"
            icon={RotateCcw}
            tone="amber"
          />
        </section>

        {/* Product Stock Cards (Swipeable Carousel on Mobile, Grid on Desktop) */}
        <section className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-[#E6E3DC] bg-[#FAF9F5] px-3.5 py-3 sm:px-5 sm:py-3.5">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wide text-[#20223A] sm:text-sm">
                Product-wise Warehouse Stock
              </h2>
              {(summary?.products?.length || 0) > 1 && (
                <span className="text-[10px] font-medium text-slate-400 sm:hidden">
                  Swipe →
                </span>
              )}
            </div>

            {selectedProduct !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedProduct("all")}
                className="text-xs font-bold text-[#4F46E5] hover:underline"
              >
                Show All
              </button>
            )}
          </div>

          <div
            className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto p-3 overscroll-x-contain touch-pan-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:grid-cols-2 sm:gap-3 sm:overflow-visible sm:p-4 xl:grid-cols-3"
            style={{ WebkitOverflowScrolling: "touch" }}
          >
            {(summary?.products || []).map((p) => {
              const isSelected = selectedProduct === p.productId;
              return (
                <button
                  type="button"
                  key={p.productId}
                  onClick={() =>
                    setSelectedProduct((prev) =>
                      prev === p.productId ? "all" : p.productId
                    )
                  }
                  className={`w-[240px] shrink-0 snap-start rounded-2xl border p-3.5 text-left transition touch-manipulation sm:w-auto sm:p-4 ${
                    isSelected
                      ? "border-[#4F46E5] bg-indigo-50/40 ring-2 ring-indigo-100"
                      : "border-[#E6E3DC] bg-white hover:border-indigo-200 hover:bg-[#FAF9F5]/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-bold text-[#20223A]">
                      {p.productName}
                    </p>
                    <span
                      className={`flex size-7.5 shrink-0 items-center justify-center rounded-xl ${
                        isSelected
                          ? "bg-[#4F46E5] text-white"
                          : "bg-indigo-50 text-[#4F46E5]"
                      }`}
                    >
                      <Boxes size={15} />
                    </span>
                  </div>

                  <p className="mt-2 text-2xl font-extrabold tabular-nums text-[#20223A] sm:text-3xl">
                    {p.available}{" "}
                    <span className="text-xs font-semibold text-slate-500">
                      in stock
                    </span>
                  </p>

                  <p className="mt-1 text-xs font-medium text-slate-600">
                    With customers:{" "}
                    <strong className="text-[#20223A]">
                      {p.totalWithCustomers}
                    </strong>
                  </p>

                  <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[#E6E3DC] pt-2 text-[10px] text-slate-500 sm:text-[11px]">
                    <span>Open: {p.totalOpening}</span>
                    <span>•</span>
                    <span>Load: {p.totalLoaded}</span>
                    <span>•</span>
                    <span>Unload: {p.totalUnloaded}</span>
                  </div>
                </button>
              );
            })}

            {!loading && !products.length && (
              <p className="w-full py-6 text-center text-xs text-slate-500 sm:col-span-full sm:text-sm">
                No products found. Add jar products first.
              </p>
            )}
          </div>
        </section>

        {/* Transaction History */}
        <section className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs">
          <div className="space-y-3 border-b border-[#E6E3DC] p-3.5 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#20223A] sm:text-base">
                  Transaction History
                </h2>
                <p className="hidden text-xs text-slate-500 sm:block">
                  Search and audit all product-wise jar movements.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowTxFilters((prev) => !prev)}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition md:hidden ${
                    showTxFilters || activeTxFilterCount > 0
                      ? "border-indigo-200 bg-indigo-50 text-[#4F46E5]"
                      : "border-[#E6E3DC] bg-white text-[#20223A]"
                  }`}
                >
                  <Filter size={13} />
                  <span>Filters</span>
                  {activeTxFilterCount > 0 && (
                    <span className="rounded-full bg-[#4F46E5] px-1.5 py-0.2 text-[10px] font-bold text-white">
                      {activeTxFilterCount}
                    </span>
                  )}
                  <ChevronDown
                    size={13}
                    className={`transition-transform ${
                      showTxFilters ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={!visibleTransactions.length}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-white px-3 text-xs font-semibold text-[#20223A] transition hover:bg-[#FAF9F5] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Download size={14} />
                  <span className="hidden sm:inline">Export CSV</span>
                  <span className="sm:hidden">CSV</span>
                </button>
              </div>
            </div>

            {/* Search & Collapsible Mobile Filters */}
            <div className="grid gap-2.5 md:grid-cols-5">
              <div className="relative md:col-span-2">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search product, customer, driver..."
                  className="min-h-[42px] w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F5]/60 pl-9.5 pr-3 text-xs text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-indigo-50 sm:text-sm"
                />
              </div>

              <div
                className={`${
                  showTxFilters ? "grid" : "hidden"
                } grid-cols-1 gap-2 sm:grid-cols-3 md:col-span-3 md:grid`}
              >
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  aria-label="Filter by movement type"
                  className="min-h-[42px] rounded-xl border border-[#E6E3DC] bg-white px-3 text-xs font-medium text-[#20223A] outline-none focus:border-[#4F46E5] sm:text-sm"
                >
                  <option value="all">All movement types</option>
                  {Object.entries(META).map(([key, value]) => (
                    <option key={key} value={key}>
                      {value[0]}
                    </option>
                  ))}
                </select>

                <label className="relative">
                  <span className="sr-only">From date</span>
                  <CalendarDays
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-[#E6E3DC] bg-white pl-8.5 pr-2 text-xs text-[#20223A] outline-none focus:border-[#4F46E5] sm:text-sm"
                  />
                </label>

                <label className="relative">
                  <span className="sr-only">To date</span>
                  <CalendarDays
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="date"
                    min={fromDate || undefined}
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-[#E6E3DC] bg-white pl-8.5 pr-2 text-xs text-[#20223A] outline-none focus:border-[#4F46E5] sm:text-sm"
                  />
                </label>
              </div>
            </div>

            {hasFilters && (
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  Showing{" "}
                  <strong className="text-[#20223A]">
                    {visibleTransactions.length}
                  </strong>{" "}
                  of {transactions.length} movements
                </span>
                <button
                  type="button"
                  onClick={() => {
                    clearFilters();
                    setSelectedProduct("all");
                  }}
                  className="font-bold text-[#4F46E5] hover:underline"
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-14 text-xs font-medium text-slate-500 sm:text-sm">
              <LoaderCircle size={20} className="animate-spin text-[#4F46E5]" />
              Loading inventory...
            </div>
          ) : !visibleTransactions.length ? (
            <div className="px-5 py-14 text-center">
              <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5]">
                <Package size={24} />
              </div>
              <p className="text-sm font-bold text-[#20223A]">
                No transactions found
              </p>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Try changing filters or record a new jar movement.
              </p>
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="mt-4 min-h-[42px] rounded-xl bg-[#4F46E5] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#4338CA] sm:text-sm"
              >
                Record Movement
              </button>
            </div>
          ) : (
            <>
              {/* Mobile Transaction Cards */}
              <div className="divide-y divide-[#E6E3DC]/70 md:hidden">
                {visibleTransactions.map((tx) => (
                  <article key={tx.id} className="space-y-1.5 p-3">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <Badge type={tx.type} />
                        <p className="mt-1.5 truncate text-sm font-bold text-[#20223A]">
                          {tx.productName || "Unknown product"}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {dateLabel(tx.transactionDate)}
                          {(tx.customerName || tx.employeeName) && (
                            <>
                              {" · "}
                              <span className="font-medium text-slate-700">
                                {tx.customerName || tx.employeeName}
                              </span>
                            </>
                          )}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <div className="text-right">
                          <p className="text-base font-extrabold tabular-nums text-[#20223A]">
                            {tx.quantity}
                          </p>
                          <p className="text-[9px] font-bold uppercase text-slate-400">
                            jars
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => void deleteTransaction(tx)}
                          disabled={!!tx.deliveryId || deletingId === tx.id}
                          aria-label="Delete transaction"
                          title={
                            tx.deliveryId
                              ? "Manage from Deliveries"
                              : "Delete transaction"
                          }
                          className="flex size-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50/70 text-rose-700 disabled:cursor-not-allowed disabled:opacity-35 touch-manipulation"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {tx.type === "adjustment" && (
                      <p className="text-[11px] font-semibold text-violet-700">
                        Direction: {tx.adjustmentDirection || "Not recorded"}
                      </p>
                    )}

                    {tx.notes && (
                      <p className="flex items-start gap-1.5 text-[11px] text-slate-500">
                        <FileText size={12} className="mt-0.5 shrink-0" />
                        <span className="line-clamp-2">{tx.notes}</span>
                      </p>
                    )}
                  </article>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[920px] text-left text-sm">
                  <thead className="border-b border-[#E6E3DC] bg-[#FAF9F5] text-xs font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3.5">Date</th>
                      <th className="px-4 py-3.5">Movement</th>
                      <th className="px-4 py-3.5">Product</th>
                      <th className="px-4 py-3.5">Customer / Employee</th>
                      <th className="px-4 py-3.5">Quantity</th>
                      <th className="px-4 py-3.5">Notes</th>
                      <th className="px-4 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E3DC]/70">
                    {visibleTransactions.map((tx) => (
                      <tr
                        key={tx.id}
                        className="transition hover:bg-[#FAF9F5]/80"
                      >
                        <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-600">
                          {dateLabel(tx.transactionDate)}
                        </td>
                        <td className="px-4 py-3">
                          <Badge type={tx.type} />
                          {tx.type === "adjustment" && (
                            <p className="mt-1 text-[11px] font-medium text-violet-700">
                              {tx.adjustmentDirection || "Direction missing"}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#20223A]">
                          {tx.productName}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {tx.customerName || tx.employeeName || "Warehouse"}
                        </td>
                        <td className="px-4 py-3 font-bold tabular-nums text-[#20223A]">
                          {tx.quantity}
                        </td>
                        <td className="max-w-xs truncate px-4 py-3 text-xs text-slate-500">
                          {tx.notes || "—"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => void deleteTransaction(tx)}
                            disabled={!!tx.deliveryId || deletingId === tx.id}
                            title={
                              tx.deliveryId
                                ? "Manage from Deliveries"
                                : "Delete transaction"
                            }
                            className="rounded-lg p-2 text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <div className="border-t border-[#E6E3DC] bg-[#FAF9F5] px-4 py-3 text-xs font-medium text-slate-500">
            Showing{" "}
            <strong className="text-[#20223A]">
              {visibleTransactions.length}
            </strong>{" "}
            movement(s)
          </div>
        </section>
      </div>

      {/* Mobile Floating Action Button */}
      <button
        type="button"
        onClick={() => {
          setShowForm(true);
          setShowReconcile(false);
        }}
        className="fixed bottom-5 right-4 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-[#4F46E5] px-5 text-sm font-bold text-white shadow-lg shadow-indigo-950/25 transition hover:bg-[#4338CA] active:scale-95 touch-manipulation md:hidden"
      >
        <Plus size={18} /> Record Movement
      </button>

      {/* POPUP MODAL: RECORD JAR MOVEMENT */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#20223A]/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Record Jar Movement"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !submitting) {
              setShowForm(false);
            }
          }}
        >
          <div className="max-h-[94dvh] w-full overflow-y-auto rounded-t-2xl shadow-2xl sm:max-h-[90vh] sm:max-w-3xl sm:rounded-2xl">
            <JarTransactionForm
              products={products}
              customers={customers}
              employees={employees}
              onSubmit={createTransaction}
              onCancel={() => !submitting && setShowForm(false)}
              submitting={submitting}
            />
          </div>
        </div>
      )}

      {/* POPUP MODAL: PHYSICAL STOCK RECONCILIATION */}
      {showReconcile && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#20223A]/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Physical Stock Reconciliation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !submitting) {
              setShowReconcile(false);
            }
          }}
        >
          <section className="w-full overflow-hidden rounded-t-2xl border border-[#E6E3DC] bg-white shadow-2xl sm:max-w-lg sm:rounded-2xl">
            <header className="flex items-center justify-between bg-[#20223A] px-4 py-3.5 text-white sm:px-5">
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 items-center justify-center rounded-xl bg-[#4F46E5] text-white">
                  <SlidersHorizontal size={17} />
                </div>
                <div>
                  <h2 className="text-sm font-bold sm:text-base">
                    Physical Stock Reconciliation
                  </h2>
                  <p className="text-[11px] text-indigo-200">
                    Match system count with warehouse stock
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !submitting && setShowReconcile(false)}
                aria-label="Close reconcile"
                className="rounded-xl p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>
            </header>

            <div className="p-4 sm:p-5">
              {selectedProduct === "all" ? (
                <div className="space-y-3">
                  <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800 sm:text-sm">
                    Select a specific product below to reconcile its physical stock.
                  </p>
                  <select
                    value={selectedProduct}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedProduct(nextId);
                      const found = summary?.products?.find(
                        (row) => row.productId === nextId
                      );
                      setPhysicalStock(
                        found ? String(Math.max(0, found.available)) : ""
                      );
                    }}
                    className="min-h-[44px] w-full rounded-xl border border-[#E6E3DC] bg-white px-3 text-sm font-bold text-[#20223A] outline-none focus:border-[#4F46E5]"
                  >
                    <option value="all">Choose a product...</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <form onSubmit={reconcile} className="space-y-4">
                  <div className="rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] p-3">
                    <p className="text-xs font-bold text-[#20223A]">
                      {productSummary?.productName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Recorded warehouse stock:{" "}
                      <strong className="text-[#20223A]">
                        {productSummary?.available ?? 0} jars
                      </strong>
                    </p>
                  </div>

                  <label className="block text-xs font-bold uppercase tracking-wide text-[#20223A]">
                    <span>Physical Warehouse Count *</span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      required
                      autoFocus
                      value={physicalStock}
                      onChange={(e) => setPhysicalStock(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E6E3DC] bg-white px-3.5 text-base font-extrabold tabular-nums text-[#20223A] outline-none focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50"
                    />
                  </label>

                  {reconcileDiff !== null && reconcileDiff !== 0 && (
                    <div
                      className={`rounded-xl px-3.5 py-2.5 text-xs font-bold ${
                        reconcileDiff > 0
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      Stock Adjustment:{" "}
                      {reconcileDiff > 0 ? `+${reconcileDiff}` : reconcileDiff}{" "}
                      jar(s)
                    </div>
                  )}

                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowReconcile(false)}
                      disabled={submitting}
                      className="min-h-[44px] flex-1 rounded-xl border border-[#E6E3DC] bg-white px-4 text-xs font-semibold text-[#20223A] hover:bg-[#FAF9F5] sm:text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting || loading || physicalStock === ""}
                      className="min-h-[44px] flex-[1.5] rounded-xl bg-[#4F46E5] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#4338CA] disabled:opacity-50 sm:text-sm"
                    >
                      {submitting ? "Reconciling..." : "Confirm Count"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
