import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  LoaderCircle,
  Package,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Pencil,
  Boxes,
  Wallet,
  X,
  Filter,
  ArrowDownToLine,
  ShieldAlert,
} from "lucide-react";

import productService from "../services/productService";
import ProductForm from "../components/ProductForm";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const categoryLabels = {
  water: "Water",
  jar: "Jars and Containers",
  accessories: "Accessories",
  other: "Other",
};

function getStockStatus(quantity) {
  const stock = Number(quantity) || 0;

  if (stock <= 0) {
    return {
      label: "Out of Stock",
      className: "border-rose-200/80 bg-rose-50 text-rose-700",
      dot: "bg-rose-500",
    };
  }

  if (stock <= 10) {
    return {
      label: "Low Stock",
      className: "border-amber-200/80 bg-amber-50 text-amber-800",
      dot: "bg-amber-500",
    };
  }

  return {
    label: "In Stock",
    className: "border-emerald-200/80 bg-emerald-50 text-emerald-700",
    dot: "bg-emerald-500",
  };
}

function StatCard({ title, value, subtitle, icon: Icon, tone = "indigo" }) {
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
        <Icon size={18} aria-hidden="true" />
      </div>

      <div className="min-w-0">
        <p className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-[11px]">
          {title}
        </p>

        <p className="mt-0.5 truncate text-base font-extrabold leading-5 text-[#20223A] tabular-nums sm:text-lg">
          {value}
        </p>

        <p className="mt-0.5 hidden truncate text-[10px] leading-3.5 text-slate-400 sm:block">
          {subtitle}
        </p>
      </div>
    </article>
  );
}

function ProductImage() {
  return (
    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700">
      <Package size={21} aria-hidden="true" />
    </div>
  );
}

function ActionButton({
  children,
  onClick,
  variant = "default",
  disabled,
}) {
  const styles = {
    default:
      "border border-[#E6E4DD] bg-[#FAF9F5] text-[#20223A] hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700",
    primary:
      "bg-indigo-600 text-white hover:bg-indigo-700",
    danger:
      "border border-rose-200/80 bg-rose-50/70 text-rose-700 hover:bg-rose-600 hover:text-white",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]}`}
    >
      {children}
    </button>
  );
}

export default function ProductsPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");

  const [showFilters, setShowFilters] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await productService.getAll();
      setProducts(Array.isArray(result) ? result : []);
    } catch (err) {
      console.error("Products loading error:", err);
      setError(err.message || "Unable to load products.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Close popup modal on Escape key
  useEffect(() => {
    if (!showForm) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !saving) {
        setShowForm(false);
        setEditingProduct(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showForm, saving]);

  const visibleProducts = useMemo(() => {
    const term = search.trim().toLowerCase();

    return products.filter((product) => {
      const name = (product.name || "").toLowerCase();
      const sku = (product.sku || "").toLowerCase();
      const productCategory = (product.category || "other").toLowerCase();

      const matchesSearch =
        !term ||
        name.includes(term) ||
        sku.includes(term) ||
        productCategory.includes(term);

      const matchesCategory =
        category === "all" || productCategory === category;

      const stock = Number(product.stockQuantity) || 0;

      const matchesStock =
        stockFilter === "all" ||
        (stockFilter === "out" && stock <= 0) ||
        (stockFilter === "low" && stock > 0 && stock <= 10) ||
        (stockFilter === "available" && stock > 10);

      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [products, search, category, stockFilter]);

  const totalStock = products.reduce(
    (sum, product) => sum + (Number(product.stockQuantity) || 0),
    0
  );

  const inventoryCost = products.reduce((sum, product) => {
    return (
      sum +
      (Number(product.costPrice) || 0) * (Number(product.stockQuantity) || 0)
    );
  }, 0);

  const lowStockCount = products.filter(
    (product) => (Number(product.stockQuantity) || 0) <= 10
  ).length;

  async function handleSave(formData) {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      if (editingProduct) {
        await productService.update(editingProduct.id, formData);
        setSuccess("Product updated successfully.");
      } else {
        await productService.create(formData);
        setSuccess("Product created successfully.");
      }

      setShowForm(false);
      setEditingProduct(null);

      await loadProducts();
    } catch (err) {
      console.error("Product save error:", err);
      setError(err.message || "Unable to save product.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeleteProduct() {
    if (!deleteTarget?.id || deletingId) return;

    setDeletingId(deleteTarget.id);
    setError("");
    setSuccess("");

    try {
      await productService.delete(deleteTarget.id);

      setProducts((current) =>
        current.filter((item) => item.id !== deleteTarget.id)
      );

      setSuccess(`"${deleteTarget.name}" deleted successfully.`);
      setDeleteTarget(null);
    } catch (err) {
      console.error("Product delete error:", err);
      setError(
        err.message ||
          "Unable to delete product. It may be linked to existing records."
      );
      setDeleteTarget(null);
    } finally {
      setDeletingId("");
    }
  }

  function exportCsv() {
    if (!visibleProducts.length) return;

    const headers = [
      "Product Name",
      "SKU",
      "Category",
      "Cost Price",
      "Selling Price",
      "Stock Quantity",
      "Unit",
      "Status",
    ];

    const rows = visibleProducts.map((product) => {
      const stock = Number(product.stockQuantity) || 0;
      return [
        product.name || "",
        product.sku || "",
        categoryLabels[product.category] || product.category || "Other",
        Number(product.costPrice) || 0,
        Number(product.sellingPrice) || 0,
        stock,
        product.unit || "jar",
        getStockStatus(stock).label,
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
    link.download = "products-inventory.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function startCreate() {
    setEditingProduct(null);
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  function startEdit(product) {
    setEditingProduct(product);
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setEditingProduct(null);
  }

  function openProductDetails(product) {
    navigate(`/products/${product.id}`);
  }

  function clearFilters() {
    setSearch("");
    setCategory("all");
    setStockFilter("all");
  }

  const hasFilters =
    search.trim() !== "" || category !== "all" || stockFilter !== "all";

  // SEO METADATA
  useEffect(() => {
    const previousTitle = document.title;

    const descriptionMeta = document.querySelector('meta[name="description"]');
    const robotsMeta = document.querySelector('meta[name="robots"]');

    const previousDescription = descriptionMeta?.getAttribute("content");
    const previousRobots = robotsMeta?.getAttribute("content");

    const description = descriptionMeta || document.createElement("meta");
    const robots = robotsMeta || document.createElement("meta");

    document.title = "Products & Inventory | JalVyapar";

    description.setAttribute("name", "description");
    description.setAttribute(
      "content",
      "Manage your JalVyapar product catalog, product categories, jar pricing, inventory, stock availability and product records."
    );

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
  }, []);

  return (
    <main className="min-h-screen bg-[#FAF9F5] px-3 pb-12 pt-3.5 font-sans text-[#20223A] sm:px-5 sm:py-5 lg:px-7">
      <div className="mx-auto max-w-[1500px] space-y-3.5 sm:space-y-4">
        {/* ALERTS */}
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-xs sm:text-sm font-medium text-rose-900"
          >
            <div className="flex items-center gap-2">
              <AlertCircle size={17} className="shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label={amritStaticT("Dismiss error")}
            >
              <X size={15} />
            </button>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-900"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 size={17} className="shrink-0 text-emerald-600" />
              <span>{success}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccess("")}
              aria-label={amritStaticT("Dismiss message")}
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* SUMMARY METRICS */}
        <section data-aj-mobile-summary className="grid grid-cols-2 gap-2.5 sm:gap-3.5 xl:grid-cols-4">
          <StatCard
            title={amritStaticT("Total Products")}
            value={products.length}
            subtitle={amritStaticT("Products in catalog")}
            icon={Boxes}
            tone="indigo"
          />

          <StatCard
            title={amritStaticT("Total Stock")}
            value={totalStock}
            subtitle={amritStaticT("Units across products")}
            icon={Package}
            tone="sky"
          />

          <StatCard
            title={amritStaticT("Low / Out of Stock")}
            value={lowStockCount}
            subtitle={amritStaticT("Products with 10 units or fewer")}
            icon={AlertCircle}
            tone="amber"
          />

          <StatCard
            title={amritStaticT("Inventory Cost")}
            value={currency(inventoryCost)}
            subtitle={amritStaticT("Estimated cost of current stock")}
            icon={Wallet}
            tone="emerald"
          />
        </section>

        {/* ADD / EDIT PRODUCT POPUP MODAL */}
        {showForm && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-[#20223A]/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !saving) {
                closeForm();
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="product-modal-title"
              className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[24px] border border-[#E6E4DD] bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-[24px]"
            >
              <div className="flex shrink-0 items-center justify-between gap-3 bg-gradient-to-r from-[#20223A] via-[#282B4A] to-[#1A1C30] px-5 py-4 text-white sm:px-6">
                <div>
                  <h2
                    id="product-modal-title"
                    className="text-sm font-extrabold text-white sm:text-base"
                  >
                    {editingProduct ? amritStaticT("Edit Product") : amritStaticT("Add New Product")}
                  </h2>

                  <p className="mt-0.5 text-[11px] text-slate-300 sm:text-xs">
                    Configure product details, unit pricing, and stock levels.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="flex size-8 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-slate-200 transition hover:bg-white/20 disabled:opacity-50"
                  aria-label={amritStaticT("Close product form")}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
                <ProductForm
                  initialData={editingProduct}
                  onSubmit={handleSave}
                  onCancel={closeForm}
                  saving={saving}
                />
              </div>
            </section>
          </div>
        )}

        {/* DELETE CONFIRMATION MODAL */}
        {deleteTarget && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#20223A]/60 p-4 backdrop-blur-xs"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !deletingId) {
                setDeleteTarget(null);
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-2xl"
            >
              <div className="flex items-start gap-3 border-b border-[#F1EFEA] bg-[#FAF9F5] p-4 sm:p-5">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
                  <ShieldAlert size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-extrabold text-[#20223A]">
                    Delete "{deleteTarget.name}"?
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    If this product has existing stock transactions or delivery
                    records, deletion may be blocked to protect historical
                    records.
                  </p>
                </div>
              </div>

              <div className="flex gap-2.5 bg-white p-4">
                <button
                  type="button"
                  disabled={Boolean(deletingId)}
                  onClick={() => setDeleteTarget(null)}
                  className="h-10 flex-1 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-xs sm:text-sm font-bold text-[#20223A] hover:bg-slate-100 disabled:opacity-50"
                >{amritStaticT("Cancel")}</button>
                <button
                  type="button"
                  disabled={Boolean(deletingId)}
                  onClick={confirmDeleteProduct}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-rose-700 disabled:opacity-60"
                >
                  {deletingId ? (
                    <LoaderCircle size={15} className="animate-spin" />
                  ) : (
                    <Trash2 size={15} />
                  )}
                  <span>{deletingId ? amritStaticT("Deleting...") : amritStaticT("Delete Product")}</span>
                </button>
              </div>
            </section>
          </div>
        )}

        {/* SEARCH, STOCK PILLS & CATEGORY TOOLBAR */}
        <section data-aj-mobile-toolbar className="rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Quick Stock Filter Pills */}
            <div
              role="group"
              aria-label={amritStaticT("Filter by stock status")}
              className="flex items-center gap-1 overflow-x-auto rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {[
                { key: "all", label: "All Products" },
                { key: "available", label: "In Stock" },
                { key: "low", label: "Low Stock" },
                { key: "out", label: "Out of Stock" },
              ].map((tab) => {
                const active = stockFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStockFilter(tab.key)}
                    className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${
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

            {/* Search & Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-0 flex-1 sm:w-56">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={amritStaticT("Search product or SKU...")}
                  aria-label={amritStaticT("Search products")}
                  className="h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] pl-9 pr-8 text-xs sm:text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label={amritStaticT("Clear search")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-[#20223A]"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowFilters((current) => !current)}
                aria-expanded={showFilters}
                className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs sm:text-sm font-bold transition ${
                  showFilters || category !== "all"
                    ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                    : "border-[#E6E4DD] bg-[#FAF9F5] text-[#20223A] hover:bg-white"
                }`}
              >
                <Filter size={15} />
                <span>{amritStaticT("Category")}</span>
                {category !== "all" && (
                  <span className="size-1.5 rounded-full bg-indigo-600" />
                )}
              </button>

              <button
                type="button"
                onClick={startCreate}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-95"
              >
                <Plus size={16} strokeWidth={2.5} />
                <span>{amritStaticT("Add Product")}</span>
              </button>

              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-xl px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
                >{amritStaticT("Reset")}</button>
              )}
            </div>
          </div>

          {showFilters && (
            <div className="mt-3 grid grid-cols-1 gap-3 border-t border-[#F1EFEA] pt-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-slate-600">{amritStaticT("Product Category")}</label>

                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs sm:text-sm font-bold text-[#20223A] outline-none focus:border-indigo-500 focus:bg-white"
                >
                  <option value="all">{amritStaticT("All Categories")}</option>

                  {Object.entries(categoryLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-slate-600">{amritStaticT("Stock Status")}</label>

                <select
                  value={stockFilter}
                  onChange={(event) => setStockFilter(event.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs sm:text-sm font-bold text-[#20223A] outline-none focus:border-indigo-500 focus:bg-white"
                >
                  <option value="all">All Stock Statuses</option>
                  <option value="available">Available (More than 10)</option>
                  <option value="low">Low Stock (1–10)</option>
                  <option value="out">Out of Stock</option>
                </select>
              </div>
            </div>
          )}
        </section>

        {/* PRODUCT INVENTORY REGISTER */}
        <section className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[#20223A]">{amritStaticT("Product Inventory")}</h2>

              <p className="mt-0.5 text-[11px] text-slate-500">
                Manage your products, pricing, and available stock.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {visibleProducts.length > 0 && (
                <button
                  type="button"
                  onClick={exportCsv}
                  className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  <ArrowDownToLine size={13} />
                  <span>{amritStaticT("Export CSV")}</span>
                </button>
              )}

              <button
                type="button"
                onClick={loadProducts}
                disabled={loading}
                aria-label={amritStaticT("Refresh products")}
                className="flex size-8 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
              >
                <RefreshCw
                  size={14}
                  className={loading ? "animate-spin" : ""}
                />
              </button>

              <span className="rounded-full border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-0.5 text-[11px] font-bold text-slate-600 tabular-nums">
                {visibleProducts.length}{" " + amritStaticT("of") + " "}{products.length}
              </span>
            </div>
          </div>

          {/* LOADING */}
          {loading ? (
            <div className="flex flex-col items-center gap-3 py-16 text-slate-500">
              <LoaderCircle
                size={28}
                className="animate-spin text-indigo-600"
              />
              <p className="text-sm font-bold text-[#20223A]">{amritStaticT("Loading products...")}</p>
            </div>
          ) : visibleProducts.length === 0 ? (
            <div className="flex flex-col items-center px-4 py-16 text-center">
              <div className="mb-4 flex size-14 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-700">
                <Package size={26} />
              </div>

              <h3 className="text-base font-extrabold text-[#20223A]">{amritStaticT("No products found")}</h3>

              <p className="mt-1 max-w-sm text-xs sm:text-sm text-slate-500">
                {hasFilters
                  ? "Try changing your search or filters."
                  : "Start by adding your first product to the catalog."}
              </p>

              {hasFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-indigo-700"
                >{amritStaticT("Clear Filters")}</button>
              ) : (
                <button
                  type="button"
                  onClick={startCreate}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-indigo-700"
                >
                  <Plus size={16} />
                  <span>{amritStaticT("Add Product")}</span>
                </button>
              )}
            </div>
          ) : (
            <>
              {/* MOBILE PRODUCT CARDS */}
              <ResponsiveOnly at="sm" wide={false}>{()=>(<div data-jv-motion-list="true" className="space-y-2.5 bg-[#FAF9F5] p-2.5 sm:hidden">
                {visibleProducts.map((product) => {
                  const stock = Number(product.stockQuantity) || 0;
                  const status = getStockStatus(stock);

                  return (
                    <article
                      key={product.id}
                      className="rounded-2xl border border-[#E6E4DD] bg-white p-3.5 shadow-2xs"
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700">
                          <Package size={19} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-[13px] font-extrabold leading-5 text-[#20223A]">
                            {product.name}
                          </h3>

                          <p className="mt-0.5 truncate text-[10px] font-medium text-slate-400">
                            SKU: {product.sku || "—"}
                          </p>

                          <p className="mt-1 inline-flex max-w-full truncate rounded-md border border-[#ECEAE2] bg-[#FAF9F5] px-2 py-0.5 text-[9px] font-bold text-slate-600">
                            {categoryLabels[product.category] ||
                              product.category ||
                              "Other"}
                          </p>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-extrabold ${status.className}`}
                        >
                          <span
                            className={`size-1.5 rounded-full ${status.dot}`}
                          />
                          {status.label}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-3 divide-x divide-[#ECEAE2] rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] py-2 text-center">
                        <div className="min-w-0 px-1.5">
                          <p className="text-[9px] font-semibold text-slate-500">{amritStaticT("Cost Price")}</p>

                          <p className="mt-0.5 truncate text-[11px] font-bold text-slate-600 tabular-nums">
                            {currency(product.costPrice)}
                          </p>
                        </div>

                        <div className="min-w-0 px-1.5">
                          <p className="text-[9px] font-semibold text-slate-500">{amritStaticT("Selling Price")}</p>

                          <p className="mt-0.5 truncate text-[11px] font-extrabold text-indigo-700 tabular-nums">
                            {currency(product.sellingPrice)}
                          </p>
                        </div>

                        <div className="min-w-0 px-1.5">
                          <p className="text-[9px] font-semibold text-slate-500">{amritStaticT("Stock")}</p>

                          <p className="mt-0.5 truncate text-[11px] font-extrabold text-[#20223A] tabular-nums">
                            {stock}{" "}
                            <span className="font-normal text-slate-400">
                              {product.unit || "jar"}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between border-t border-[#F1EFEA] pt-2.5">
                        <button
                          type="button"
                          onClick={() => openProductDetails(product)}
                          className="inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-[11px] font-extrabold text-indigo-700 transition hover:bg-indigo-50"
                        >
                          <Eye size={14} />
                          <span>{amritStaticT("View details")}</span>
                        </button>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEdit(product)}
                            aria-label={`Edit ${product.name}`}
                            className="flex size-8 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                          >
                            <Pencil size={14} />
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(product)}
                            disabled={deletingId === product.id}
                            aria-label={`Delete ${product.name}`}
                            className="flex size-8 items-center justify-center rounded-xl border border-rose-200/80 bg-rose-50/70 text-rose-600 transition hover:bg-rose-600 hover:text-white disabled:opacity-50"
                          >
                            {deletingId === product.id ? (
                              <LoaderCircle
                                size={14}
                                className="animate-spin"
                              />
                            ) : (
                              <Trash2 size={14} />
                            )}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>)}</ResponsiveOnly>

              {/* DESKTOP INVENTORY TABLE */}
              <ResponsiveOnly at="sm" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#ECEAE2] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3.5">{amritStaticT("Product")}</th>
                      <th className="px-5 py-3.5">{amritStaticT("Category")}</th>
                      <th className="px-5 py-3.5 text-right">{amritStaticT("Cost Price")}</th>
                      <th className="px-5 py-3.5 text-right">{amritStaticT("Price / Unit")}</th>
                      <th className="px-5 py-3.5 text-right">{amritStaticT("Stock")}</th>
                      <th className="px-5 py-3.5">{amritStaticT("Status")}</th>
                      <th className="px-5 py-3.5 text-right">{amritStaticT("Actions")}</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#F1EFEA]">
                    {visibleProducts.map((product) => {
                      const stock = Number(product.stockQuantity) || 0;
                      const status = getStockStatus(stock);

                      return (
                        <tr
                          key={product.id}
                          className="group transition-colors hover:bg-[#FAF9F5]"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <ProductImage />

                              <div className="min-w-0">
                                <p className="text-[13px] font-extrabold text-[#20223A] group-hover:text-indigo-700">
                                  {product.name}
                                </p>

                                <p className="mt-0.5 text-[11px] text-slate-400">
                                  SKU: {product.sku || "—"}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-3.5">
                            <span className="inline-flex rounded-full border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                              {categoryLabels[product.category] ||
                                product.category ||
                                "Other"}
                            </span>
                          </td>

                          <td className="px-5 py-3.5 text-right text-xs font-semibold text-slate-600 tabular-nums">
                            {currency(product.costPrice)}
                          </td>

                          <td className="px-5 py-3.5 text-right text-xs font-extrabold text-[#20223A] tabular-nums">
                            {currency(product.sellingPrice)}
                          </td>

                          <td className="px-5 py-3.5 text-right tabular-nums">
                            <span className="text-xs font-extrabold text-[#20223A]">
                              {stock}
                            </span>

                            <span className="ml-1 text-[11px] text-slate-400">
                              {product.unit || "jar"}
                            </span>
                          </td>

                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${status.className}`}
                            >
                              <span
                                className={`size-1.5 rounded-full ${status.dot}`}
                              />
                              {status.label}
                            </span>
                          </td>

                          <td className="px-5 py-3.5">
                            <div className="flex justify-end gap-1.5">
                              <ActionButton
                                onClick={() => openProductDetails(product)}
                              >
                                <Eye size={14} />
                                <span>{amritStaticT("View")}</span>
                              </ActionButton>

                              <ActionButton
                                onClick={() => startEdit(product)}
                              >
                                <Pencil size={13} />
                                <span>{amritStaticT("Edit")}</span>
                              </ActionButton>

                              <button
                                type="button"
                                onClick={() => setDeleteTarget(product)}
                                disabled={deletingId === product.id}
                                aria-label={`Delete ${product.name}`}
                                title={amritStaticT("Delete product")}
                                className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                              >
                                {deletingId === product.id ? (
                                  <LoaderCircle
                                    size={16}
                                    className="animate-spin"
                                  />
                                ) : (
                                  <Trash2 size={16} />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>)}</ResponsiveOnly>
            </>
          )}

          {!loading && visibleProducts.length > 0 && (
            <div className="flex flex-col gap-1.5 border-t border-[#F1EFEA] bg-[#FAF9F5] px-4 py-2.5 text-[11px] font-medium text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <span>{amritStaticT("Showing") + " "}{visibleProducts.length}{" " + amritStaticT("of") + " "}{products.length} products
              </span>

              <span className="font-bold text-[#20223A] tabular-nums">
                Total inventory cost: {currency(inventoryCost)}
              </span>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
