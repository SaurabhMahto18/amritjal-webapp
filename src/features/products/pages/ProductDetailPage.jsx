import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import BrandedLoadingState from "../../../components/common/LoadingState";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  ArrowLeft,
  AlertTriangle,
  Boxes,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  LoaderCircle,
  Package,
  Plus,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Wallet,
  ArrowDownToLine,
  SlidersHorizontal,
} from "lucide-react";

import productService from "../services/productService";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const dateFormat = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const movementLabels = {
  opening: "Opening Stock",
  loaded: "Stock Added",
  unloaded: "Stock Unloaded",
  delivered: "Delivered",
  returned: "Customer Return",
  damaged: "Damaged",
  lost: "Lost",
  adjustment: "Stock Adjustment",
};

function getMovementDisplay(transaction) {
  const type = transaction.movementType;
  const quantity = Number(transaction.quantity) || 0;

  if (type === "adjustment") {
    return {
      label: quantity >= 0 ? "Stock Increased" : "Stock Reduced",
      quantityLabel: `${quantity > 0 ? "+" : ""}${quantity}`,
      isIncrease: quantity >= 0,
      className:
        quantity >= 0
          ? "border-emerald-200/80 bg-emerald-50 text-emerald-700"
          : "border-rose-200/80 bg-rose-50 text-rose-700",
    };
  }

  const increase = ["opening", "loaded", "returned"].includes(type);

  return {
    label: movementLabels[type] || type,
    quantityLabel: `${increase ? "+" : "-"}${quantity}`,
    isIncrease: increase,
    className: increase
      ? "border-emerald-200/80 bg-emerald-50 text-emerald-700"
      : "border-rose-200/80 bg-rose-50 text-rose-700",
  };
}

export default function ProductDetailPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { productId } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [transactions, setTransactions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [stockMode, setStockMode] = useState("add");
  const [quantity, setQuantity] = useState("");
  const [notes, setNotes] = useState("");
  const [movementFilter, setMovementFilter] = useState("all");

  // LOAD PRODUCT AND STOCK TRANSACTIONS
  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [productData, transactionData] = await Promise.all([
        productService.getById(productId),
        productService.getStockTransactions(productId),
      ]);

      if (!productData) {
        setProduct(null);
        setTransactions([]);
        setError("Product not found.");
        return;
      }

      setProduct(productData);
      setTransactions(transactionData || []);
    } catch (err) {
      console.error("Product detail loading error:", err);

      setProduct(null);
      setTransactions([]);

      setError(err?.message || "Unable to load product details.");
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  // SEO METADATA
  useEffect(() => {
    const previousTitle = document.title;

    const descriptionMeta = document.querySelector('meta[name="description"]');
    const robotsMeta = document.querySelector('meta[name="robots"]');

    const previousDescription = descriptionMeta?.getAttribute("content");
    const previousRobots = robotsMeta?.getAttribute("content");

    const description = descriptionMeta || document.createElement("meta");
    const robots = robotsMeta || document.createElement("meta");

    const productName = product?.name || "Product";
    const pageTitle = `${productName} | Product Details | JalVyapar`;
    const pageDescription = product
      ? `View ${productName} product information, SKU, category, pricing, current stock, inventory value and stock transaction history in JalVyapar.`
      : "Manage product information, pricing, inventory and stock transactions in JalVyapar.";

    document.title = pageTitle;

    description.setAttribute("name", "description");
    description.setAttribute("content", pageDescription);

    robots.setAttribute("name", "robots");
    robots.setAttribute("content", "noindex, nofollow");

    if (!descriptionMeta) document.head.appendChild(description);
    if (!robotsMeta) document.head.appendChild(robots);

    return () => {
      document.title = previousTitle;

      if (descriptionMeta) {
        if (previousDescription === null) {
          description.removeAttribute("content");
        } else {
          description.setAttribute("content", previousDescription);
        }
      } else {
        description.remove();
      }

      if (robotsMeta) {
        if (previousRobots === null) {
          robots.removeAttribute("content");
        } else {
          robots.setAttribute("content", previousRobots);
        }
      } else {
        robots.remove();
      }
    };
  }, [product]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (movementFilter === "all") return true;
      const display = getMovementDisplay(tx);
      if (movementFilter === "in") return display.isIncrease;
      if (movementFilter === "out") return !display.isIncrease;
      if (movementFilter === "adjustment")
        return tx.movementType === "adjustment";
      return true;
    });
  }, [transactions, movementFilter]);

  // ADD STOCK OR ADJUST PHYSICAL STOCK
  async function handleStockSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const amount = Number(quantity);

    if (!Number.isFinite(amount) || amount < 0 || (stockMode === "add" && amount <= 0)) {
      setError(
        stockMode === "add"
          ? "Please enter a quantity greater than zero."
          : "Please enter a valid physical stock count."
      );
      return;
    }

    setSaving(true);

    try {
      if (stockMode === "add") {
        await productService.addStock(
          productId,
          amount,
          notes || "Stock added from product detail page"
        );

        setSuccess(`${amount} ${product.unit} added successfully.`);
      } else {
        await productService.adjustStock(
          productId,
          amount,
          notes || "Physical stock count adjustment"
        );

        setSuccess(
          `Physical stock updated to ${amount} ${product.unit}.`
        );
      }

      setQuantity("");
      setNotes("");

      await loadProduct();
    } catch (err) {
      console.error("Stock update error:", err);

      setError(err?.message || "Unable to update stock.");
    } finally {
      setSaving(false);
    }
  }

  function exportCsv() {
    if (!filteredTransactions.length) return;

    const headers = ["Date", "Movement", "Quantity", "Notes"];
    const rows = filteredTransactions.map((tx) => {
      const display = getMovementDisplay(tx);
      return [
        String(tx.transactionDate || "").slice(0, 10),
        display.label,
        display.quantityLabel,
        tx.notes || "",
      ];
    });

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
    link.download = `${(product?.name || "product").toLowerCase().replace(/\s+/g, "-")}-stock-history.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  // LOADING STATE
  if(loading)return <BrandedLoadingState message="Loading product details..."/>;

  // PRODUCT NOT FOUND
  if (!product) {
    return (
      <main className="min-h-screen bg-[#FAF9F5] p-4 font-sans sm:p-6">
        <div className="mx-auto max-w-3xl rounded-2xl border border-rose-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-rose-700">
            <AlertTriangle size={20} />
            <h1 className="font-extrabold">{amritStaticT("Product unavailable")}</h1>
          </div>

          <p className="mt-2 text-sm text-slate-600">
            {error || "This product could not be found."}
          </p>

          <button
            type="button"
            onClick={() => navigate("/products")}
            className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
          >{amritStaticT("Back to Products")}</button>
        </div>
      </main>
    );
  }

  const stock = Number(product.stockQuantity) || 0;
  const sellingPrice = Number(product.sellingPrice) || 0;
  const costPrice = Number(product.costPrice) || 0;
  const unitMargin = sellingPrice - costPrice;
  const stockValue = stock * costPrice;

  const stockStatus =
    stock <= 0
      ? {
          label: "Out of Stock",
          className: "border-rose-200/80 bg-rose-50 text-rose-700",
        }
      : stock <= 10
        ? {
            label: "Low Stock",
            className: "border-amber-200/80 bg-amber-50 text-amber-800",
          }
        : {
            label: "In Stock",
            className: "border-emerald-200/80 bg-emerald-50 text-emerald-700",
          };

  const parsedQty = Number(quantity);
  const previewStock =
    quantity !== "" && Number.isFinite(parsedQty) && parsedQty >= 0
      ? stockMode === "add"
        ? stock + parsedQty
        : parsedQty
      : null;

  return (
    <main className="min-h-screen bg-[#FAF9F5] px-3 pb-10 pt-3 font-sans text-[#20223A] sm:px-5 sm:py-5 lg:px-7">
      <div className="mx-auto max-w-7xl space-y-3.5 sm:space-y-4">
        {/* COMPACT EXECUTIVE PRODUCT BAR */}
        <header className="flex items-center gap-3 rounded-2xl border border-[#E6E4DD] bg-white px-3.5 py-3 shadow-[0_6px_20px_rgba(32,34,58,0.035)] sm:px-5">
          <button
            type="button"
            onClick={() => navigate("/products")}
            aria-label={amritStaticT("Back to Products")}
            className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 active:scale-95"
          >
            <ArrowLeft size={16} />
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-extrabold leading-5 text-[#20223A] sm:text-base">
              {product.name}
            </h1>
            <p className="mt-0.5 truncate text-[11px] text-slate-500">
              {product.sku ? `SKU: ${product.sku} · ` : ""}
              {product.category || "Other"} · {product.unit || "jar"}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => void loadProduct()}
              disabled={loading}
              aria-label={amritStaticT("Refresh product")}
              className="flex size-9 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin" : ""}
              />
            </button>

            <span
              className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] sm:text-xs font-extrabold ${stockStatus.className}`}
            >
              {stockStatus.label}
            </span>
          </div>
        </header>

        {/* FEEDBACK */}
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-xs sm:text-sm font-medium text-rose-900"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-900"
          >
            <CheckCircle2 size={17} className="text-emerald-600" />
            <span>{success}</span>
          </div>
        )}

        {/* PRODUCT SUMMARY METRICS */}
        <section data-aj-mobile-summary className="grid grid-cols-2 gap-2.5 sm:gap-3.5 xl:grid-cols-4">
          <StatCard
            title={amritStaticT("Current Stock")}
            value={`${stock} ${product.unit}`}
            subtitle={stockStatus.label}
            icon={<Boxes size={19} />}
            tone="indigo"
          />

          <StatCard
            title={amritStaticT("Selling Price")}
            value={currency(sellingPrice)}
            subtitle={`Margin: ${currency(unitMargin)} / ${product.unit || "unit"}`}
            icon={<CircleDollarSign size={19} />}
            tone="emerald"
          />

          <StatCard
            title={amritStaticT("Cost Price")}
            value={currency(costPrice)}
            subtitle={amritStaticT("Purchase / production cost")}
            icon={<Wallet size={19} />}
            tone="amber"
          />

          <StatCard
            title={amritStaticT("Inventory Value")}
            value={currency(stockValue)}
            subtitle={amritStaticT("Current stock × cost price")}
            icon={<Package size={19} />}
            tone="sky"
          />
        </section>

        {/* PRODUCT DETAILS & STOCK MANAGEMENT */}
        <section className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
          {/* PRODUCT SPECIFICATIONS */}
          <div className="rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-4 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-5 lg:col-span-2">
            <div className="flex items-center justify-between gap-3 border-b border-[#F1EFEA] pb-3.5">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-[#20223A]">{amritStaticT("Product Specifications")}</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  SKU, packaging details & unit pricing metadata
                </p>
              </div>

              <span
                className={`rounded-full border px-3 py-1 text-[11px] font-extrabold ${stockStatus.className}`}
              >
                {stockStatus.label}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5">
              <InfoItem label="Product Name" value={product.name} />
              <InfoItem label="SKU Code" value={product.sku || "—"} />
              <InfoItem
                label="Category"
                value={product.category || "Other"}
              />
              <InfoItem label="Unit" value={product.unit || "jar"} />

              <InfoItem
                label="Jar Size"
                value={
                  product.jarSizeL
                    ? `${product.jarSizeL} Litres`
                    : "Not specified"
                }
              />

              <InfoItem
                label="Returnable Jar"
                value={product.isReturnableJar ? "Yes" : "No"}
              />

              <InfoItem
                label="Unit Profit Margin"
                value={currency(unitMargin)}
              />

              <InfoItem
                label="Status"
                value={product.status || "active"}
              />

              <InfoItem
                label="Created On"
                value={dateFormat(product.createdAt)}
              />
            </div>

            {product.description && (
              <div className="mt-4 rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Description")}</p>

                <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#20223A]">
                  {product.description}
                </p>
              </div>
            )}
          </div>

          {/* STOCK MANAGEMENT PANEL */}
          <div className="rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-4 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-5">
            <div className="flex items-center gap-2.5 border-b border-[#F1EFEA] pb-3.5">
              <span className="flex size-9 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700">
                <Package size={18} />
              </span>
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-[#20223A]">{amritStaticT("Stock Management")}</h2>
                <p className="text-[11px] text-slate-500">
                  Add incoming stock or reconcile count
                </p>
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] p-1">
              <button
                type="button"
                onClick={() => setStockMode("add")}
                className={`rounded-lg px-3 py-2 text-xs font-extrabold transition-all ${
                  stockMode === "add"
                    ? "bg-[#20223A] text-white shadow-2xs"
                    : "text-slate-600 hover:text-[#20223A]"
                }`}
              >
                <span className="flex items-center justify-center gap-1.5">
                  <Plus size={14} />
                  <span>Add Stock</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => setStockMode("adjust")}
                className={`rounded-lg px-3 py-2 text-xs font-extrabold transition-all ${
                  stockMode === "adjust"
                    ? "bg-[#20223A] text-white shadow-2xs"
                    : "text-slate-600 hover:text-[#20223A]"
                }`}
              >
                <span className="flex items-center justify-center gap-1.5">
                  <SlidersHorizontal size={13} />
                  <span>Physical Count</span>
                </span>
              </button>
            </div>

            <form onSubmit={handleStockSubmit} className="mt-3.5 space-y-3">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-extrabold text-[#20223A]">
                    {stockMode === "add"
                      ? amritStaticT("Quantity to Add")
                      : amritStaticT("Actual Physical Stock")}
                  </label>
                  {previewStock !== null && (
                    <span className="text-[11px] font-extrabold text-indigo-700 tabular-nums">
                      New: {previewStock} {product.unit}
                    </span>
                  )}
                </div>

                <input
                  type="number"
                  min="0"
                  step="any"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  placeholder={
                    stockMode === "add"
                      ? "Enter quantity to add..."
                      : `Current stock: ${stock}`
                  }
                  required
                  className="h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs sm:text-sm font-extrabold text-[#20223A] tabular-nums outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                />

                {stockMode === "add" ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[10, 25, 50, 100].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          setQuantity(String((Number(quantity) || 0) + preset))
                        }
                        className="rounded-lg border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-1 text-[10px] font-bold text-slate-600 tabular-nums transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        +{preset}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1.5 text-[11px] leading-4 text-slate-500">
                    Enter the actual physical quantity on hand. The difference
                    will be logged automatically.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-[#20223A]">{amritStaticT("Notes (Optional)")}</label>

                <textarea
                  rows={2}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Reason for stock update..."
                  className="w-full resize-none rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 py-2 text-xs text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-95 disabled:opacity-50"
              >
                {saving ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : stockMode === "add" ? (
                  <TrendingUp size={16} />
                ) : (
                  <TrendingDown size={16} />
                )}

                <span>
                  {saving
                    ? amritStaticT("Saving...")
                    : stockMode === "add"
                      ? "Add Stock"
                      : amritStaticT("Update Physical Stock")}
                </span>
              </button>
            </form>
          </div>
        </section>

        {/* STOCK TRANSACTION HISTORY */}
        <section className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]">
          <div className="flex flex-col gap-3 border-b border-[#F1EFEA] px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[#20223A]">{amritStaticT("Stock Transaction History")}</h2>

              <p className="mt-0.5 text-[11px] text-slate-500">{amritStaticT("Showing") + " "}{filteredTransactions.length}{" " + amritStaticT("of") + " "}{transactions.length}{" "}
                stock movements
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label={amritStaticT("Filter stock movements")}
                className="flex items-center gap-1 overflow-x-auto rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {[
                  { key: "all", label: "All" },
                  { key: "in", label: "Stock In" },
                  { key: "out", label: "Stock Out" },
                  { key: "adjustment", label: "Adjustments" },
                ].map((tab) => {
                  const active = movementFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setMovementFilter(tab.key)}
                      className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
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

              {filteredTransactions.length > 0 && (
                <button
                  type="button"
                  onClick={exportCsv}
                  className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  <ArrowDownToLine size={13} />
                  <span>{amritStaticT("Export CSV")}</span>
                </button>
              )}
            </div>
          </div>

          {filteredTransactions.length === 0 ? (
            <div className="flex flex-col items-center px-4 py-12 text-center">
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-3.5 text-indigo-700">
                <CalendarDays size={24} />
              </div>

              <h3 className="mt-3 text-sm font-extrabold text-[#20223A]">{amritStaticT("No stock transactions found")}</h3>

              <p className="mt-1 text-xs text-slate-500">
                Stock additions, deliveries, and adjustments will appear here.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile cards */}
              <ResponsiveOnly at="sm" wide={false}>{()=>(<div data-jv-motion-list="true" className="space-y-2.5 bg-[#FAF9F5] p-2.5 sm:hidden">
                {filteredTransactions.map((transaction) => {
                  const display = getMovementDisplay(transaction);
                  return (
                    <article
                      key={transaction.id}
                      className="rounded-2xl border border-[#E6E4DD] bg-white p-3 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-[#20223A]">
                            {display.label}
                          </p>
                          <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                            {dateFormat(transaction.transactionDate)}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${display.className}`}
                        >
                          {display.quantityLabel}
                        </span>
                      </div>
                      {transaction.notes && (
                        <p className="mt-2 border-t border-[#F1EFEA] pt-1.5 text-[11px] leading-4 text-slate-500">
                          {transaction.notes}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>)}</ResponsiveOnly>

              {/* Desktop table */}
              <ResponsiveOnly at="sm" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[750px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#ECEAE2] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3.5">{amritStaticT("Date")}</th>
                      <th className="px-5 py-3.5">{amritStaticT("Movement")}</th>
                      <th className="px-5 py-3.5 text-right">{amritStaticT("Quantity")}</th>
                      <th className="px-5 py-3.5">{amritStaticT("Notes")}</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#F1EFEA]">
                    {filteredTransactions.map((transaction) => {
                      const display = getMovementDisplay(transaction);

                      return (
                        <tr
                          key={transaction.id}
                          className="transition-colors hover:bg-[#FAF9F5]"
                        >
                          <td className="whitespace-nowrap px-5 py-3.5 text-xs font-medium text-slate-500">
                            {dateFormat(transaction.transactionDate)}
                          </td>

                          <td className="px-5 py-3.5 text-xs font-extrabold text-[#20223A]">
                            {display.label}
                          </td>

                          <td className="px-5 py-3.5 text-right">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${display.className}`}
                            >
                              {display.quantityLabel}
                            </span>
                          </td>

                          <td className="max-w-sm px-5 py-3.5 text-xs text-slate-500">
                            {transaction.notes || "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>)}</ResponsiveOnly>
            </>
          )}
        </section>
      </div>
    </main>
  );
}

function StatCard({ title, value, subtitle, icon, tone = "indigo" }) {
  const tones = {
    indigo: "bg-indigo-50 text-indigo-700 ring-indigo-100",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    amber: "bg-amber-50 text-amber-800 ring-amber-100",
    sky: "bg-sky-50 text-sky-700 ring-sky-100",
  };

  return (
    <article className="flex min-w-0 items-center gap-3 rounded-2xl border border-[#E6E4DD] bg-white px-3.5 py-3 shadow-[0_6px_20px_rgba(32,34,58,0.035)] sm:px-4 sm:py-3.5">
      <div
        className={`flex size-9 shrink-0 items-center justify-center rounded-xl ring-1 sm:size-10 ${tones[tone]}`}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-[11px]">
          {title}
        </p>
        <p className="mt-0.5 truncate text-sm font-extrabold leading-5 tracking-tight text-[#20223A] tabular-nums sm:text-base">
          {value}
        </p>
        <p className="mt-0.5 hidden truncate text-[10px] leading-3.5 text-slate-400 sm:block">
          {subtitle}
        </p>
      </div>
    </article>
  );
}

function InfoItem({ label, value }) {
  return (
    <div className="rounded-xl border border-[#ECEAE2] bg-[#FAF9F5]/70 px-3 py-2.5">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
        {label}
      </p>

      <p className="mt-1 break-words text-xs font-extrabold capitalize text-[#20223A] sm:text-sm">
        {value}
      </p>
    </div>
  );
}
