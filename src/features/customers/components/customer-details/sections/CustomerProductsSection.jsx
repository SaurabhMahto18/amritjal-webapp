import { useLanguage as useAmritStaticLanguage } from "../../../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
  Sparkles,
  Search,
  Minus,
} from "lucide-react";

const inputClass =
  "h-11 w-full min-w-0 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 text-xs sm:text-sm font-bold text-[#20223A] outline-none transition-all duration-200 placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

function ProductField({ label, children }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-[11px] sm:text-xs font-bold text-[#20223A]">
        {label}
      </span>
      {children}
    </label>
  );
}

function Message({ type = "error", children }) {
  const styles =
    type === "success"
      ? "border-emerald-200 bg-emerald-50/90 text-emerald-900"
      : "border-rose-200 bg-rose-50/90 text-rose-900";

  const Icon = type === "success" ? CheckCircle2 : AlertCircle;

  return (
    <div
      role={type === "success" ? "status" : "alert"}
      aria-live={type === "success" ? "polite" : "assertive"}
      className={`flex min-w-0 items-start gap-2.5 rounded-2xl border p-3.5 text-xs sm:text-sm font-medium ${styles}`}
    >
      <Icon
        size={17}
        aria-hidden="true"
        className={`mt-0.5 shrink-0 ${
          type === "success" ? "text-emerald-600" : "text-rose-600"
        }`}
      />
      <span className="min-w-0 break-words leading-5">{children}</span>
    </div>
  );
}

function QuantityControl({ value, onChange, disabled = false }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const quantity = Number(value) || 0;

  return (
    <div className="flex h-11 w-full max-w-[152px] items-center overflow-hidden rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] shadow-2xs">
      <button
        type="button"
        disabled={disabled || quantity <= 0}
        onClick={() => onChange(String(Math.max(0, quantity - 1)))}
        className="flex h-full w-10 shrink-0 items-center justify-center text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700 active:scale-90 disabled:cursor-not-allowed disabled:opacity-35"
        aria-label={amritStaticT("Decrease quantity")}
      >
        <Minus size={15} strokeWidth={2.3} aria-hidden="true" />
      </button>

      <input
        type="number"
        min="0"
        step="1"
        inputMode="numeric"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="h-full min-w-0 flex-1 border-x border-[#E6E4DD] bg-white text-center text-xs sm:text-sm font-extrabold text-[#20223A] tabular-nums outline-none disabled:bg-slate-50"
        aria-label={amritStaticT("Quantity")}
      />

      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange(String(quantity + 1))}
        className="flex h-full w-10 shrink-0 items-center justify-center text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700 active:scale-90 disabled:opacity-35"
        aria-label={amritStaticT("Increase quantity")}
      >
        <Plus size={15} strokeWidth={2.3} aria-hidden="true" />
      </button>
    </div>
  );
}

export default function CustomerProductsSection({
  customerId,
  customer,
  isArchived = false,
  customerServiceApi,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [assignments, setAssignments] = useState([]);
  const [availableProducts, setAvailableProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [search, setSearch] = useState("");

  const [selectedProductId, setSelectedProductId] = useState("");
  const [unitPrice, setUnitPrice] = useState("");
  const [defaultQuantity, setDefaultQuantity] = useState("1");

  const [editingId, setEditingId] = useState("");
  const [editingPrice, setEditingPrice] = useState("");
  const [editingQuantity, setEditingQuantity] = useState("1");
  const [confirmRemoveId, setConfirmRemoveId] = useState("");

  const loadProducts = useCallback(async () => {
    if (!customerId || !customerServiceApi) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [assigned, products] = await Promise.all([
        customerServiceApi.getAssignedProducts(customerId),
        customerServiceApi.getAvailableProducts(),
      ]);

      setAssignments(Array.isArray(assigned) ? assigned : []);
      setAvailableProducts(Array.isArray(products) ? products : []);
    } catch (err) {
      setError(err?.message || "Unable to load customer products.");
    } finally {
      setLoading(false);
    }
  }, [customerId, customerServiceApi]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const assignedProductIds = useMemo(
    () => new Set(assignments.map((item) => item.productId)),
    [assignments]
  );

  const unassignedProducts = useMemo(
    () =>
      availableProducts.filter(
        (product) => !assignedProductIds.has(product.id)
      ),
    [availableProducts, assignedProductIds]
  );

  const filteredAssignments = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return assignments;

    return assignments.filter((item) =>
      [item.productName, item.sku, item.unit]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [assignments, search]);

  const { totalDailyUnits, totalDailyValue } = useMemo(() => {
    return assignments.reduce(
      (acc, item) => {
        const qty = Number(item.defaultQuantity || 0);
        const rate = Number(item.unitPrice || 0);
        acc.totalDailyUnits += qty;
        acc.totalDailyValue += qty * rate;
        return acc;
      },
      { totalDailyUnits: 0, totalDailyValue: 0 }
    );
  }, [assignments]);

  function handleProductChange(productId) {
    setSelectedProductId(productId);

    const product = availableProducts.find((item) => item.id === productId);
    setUnitPrice(product ? String(product.salePrice ?? 0) : "");
  }

  function resetForm() {
    setShowForm(false);
    setSelectedProductId("");
    setUnitPrice("");
    setDefaultQuantity("1");
  }

  function validateNumbers(price, quantity) {
    if (
      price === "" ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0
    ) {
      setError("Please enter a valid product rate.");
      return false;
    }

    if (
      quantity === "" ||
      !Number.isFinite(Number(quantity)) ||
      Number(quantity) < 0
    ) {
      setError("Please enter a valid default quantity.");
      return false;
    }

    return true;
  }

  async function handleAssignProduct(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (isArchived || saving) return;

    if (!selectedProductId) {
      setError("Please select a product.");
      return;
    }

    if (!validateNumbers(unitPrice, defaultQuantity)) return;

    setSaving(true);

    try {
      await customerServiceApi.assignProduct(
        customerId,
        selectedProductId,
        Number(unitPrice),
        Number(defaultQuantity)
      );

      resetForm();
      await loadProducts();
      setSuccess("Product assigned successfully.");
    } catch (err) {
      setError(err?.message || "Unable to assign product.");
    } finally {
      setSaving(false);
    }
  }

  function startEditing(item) {
    setEditingId(item.id);
    setEditingPrice(String(item.unitPrice ?? 0));
    setEditingQuantity(String(item.defaultQuantity ?? 1));
    setExpandedId(item.id);
    setConfirmRemoveId("");
    setError("");
    setSuccess("");
  }

  async function handleUpdateAssignment(event) {
    event.preventDefault();

    if (isArchived || saving || !editingId) return;

    setError("");
    setSuccess("");

    if (!validateNumbers(editingPrice, editingQuantity)) return;

    setSaving(true);

    try {
      await customerServiceApi.updateProductAssignment(
        editingId,
        Number(editingPrice),
        Number(editingQuantity)
      );

      setEditingId("");
      await loadProducts();
      setSuccess("Product assignment updated successfully.");
    } catch (err) {
      setError(err?.message || "Unable to update product assignment.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(item) {
    if (isArchived || saving || !item?.id) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await customerServiceApi.deactivateProductAssignment(item.id);

      setConfirmRemoveId("");
      if (expandedId === item.id) setExpandedId(null);
      if (editingId === item.id) setEditingId("");

      await loadProducts();
      setSuccess(`${item.productName} assignment deactivated.`);
    } catch (err) {
      setError(err?.message || "Unable to deactivate assignment.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div
        role="status"
        className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-[20px] border border-[#E6E4DD] bg-white p-6 text-center shadow-2xs font-sans text-[#20223A]"
      >
        <div className="flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
          <RefreshCw size={22} className="animate-spin" aria-hidden="true" />
        </div>
        <p className="text-xs sm:text-sm font-bold text-[#20223A]">{amritStaticT("Loading customer products...")}</p>
      </div>
    );
  }

  const newAssignmentDailyPreview =
    (Number(unitPrice) || 0) * (Number(defaultQuantity) || 0);

  return (
    <section
      className="w-full min-w-0 space-y-3.5 sm:space-y-5 font-sans text-[#20223A]"
      aria-busy={saving}
    >
      {/* Header */}
      <div className="relative overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#2E3154] bg-gradient-to-br from-[#20223A] via-[#282B4A] to-[#1A1C30] p-4 text-white shadow-[0_12px_32px_rgba(32,34,58,0.12)] sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-indigo-500/20 blur-2xl" />

        <div className="relative flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
                <Sparkles size={10} aria-hidden="true" />
                Rate Card
              </span>

              <h2 className="text-base font-extrabold tracking-tight text-white sm:text-lg">{amritStaticT("Assigned Products")}</h2>

              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-indigo-100 tabular-nums">
                {assignments.length} assigned
              </span>
            </div>

            <p className="mt-1 text-xs leading-5 text-slate-300 sm:text-sm">
              Manage products, customer rates and daily quantities.
            </p>

            {customer?.name && (
              <p className="mt-1 text-xs font-semibold text-indigo-200">
                Customer: {customer.name}
              </p>
            )}
          </div>

          {!isArchived && (
            <button
              type="button"
              onClick={() => {
                setShowForm((value) => !value);
                setError("");
                setSuccess("");
              }}
              disabled={saving}
              className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 text-xs sm:text-sm font-bold text-[#20223A] shadow-xs transition hover:bg-indigo-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {showForm ? <X size={17} /> : <Plus size={17} />}
              <span>{showForm ? "Close Form" : "Assign Product"}</span>
            </button>
          )}
        </div>

        {/* Live Daily / Monthly Run-Rate Strip */}
        {assignments.length > 0 && (
          <div className="relative mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-black/20 p-2.5 sm:p-3">
            <div className="min-w-0 px-1">
              <p className="truncate text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Daily Units
              </p>
              <p className="mt-0.5 text-sm sm:text-base font-extrabold text-white tabular-nums">
                {totalDailyUnits}
              </p>
            </div>

            <div className="min-w-0 border-x border-white/10 px-2">
              <p className="truncate text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Daily Value
              </p>
              <p className="mt-0.5 truncate text-sm sm:text-base font-extrabold text-indigo-200 tabular-nums">
                {money(totalDailyValue)}
              </p>
            </div>

            <div className="min-w-0 px-1">
              <p className="truncate text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Est. 30-Day
              </p>
              <p className="mt-0.5 truncate text-sm sm:text-base font-extrabold text-emerald-300 tabular-nums">
                {money(totalDailyValue * 30)}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Feedback */}
      {error && <Message type="error">{error}</Message>}
      {success && <Message type="success">{success}</Message>}

      {/* Assign Product Form */}
      {showForm && !isArchived && (
        <form
          onSubmit={handleAssignProduct}
          className="min-w-0 space-y-4 rounded-[20px] sm:rounded-[24px] border border-indigo-200/80 bg-gradient-to-br from-[#EEF0FF]/75 via-white to-white p-4 shadow-[0_8px_28px_rgba(32,34,58,0.05)] sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#20223A] sm:text-base">{amritStaticT("Assign New Product")}</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Select a product and configure its customer rate.
              </p>
            </div>

            {selectedProductId && (
              <span className="rounded-full border border-indigo-200 bg-white px-3 py-1 text-[11px] font-extrabold text-indigo-800 tabular-nums shadow-2xs">
                Daily: {money(newAssignmentDailyPreview)}
              </span>
            )}
          </div>

          {unassignedProducts.length === 0 ? (
            <div className="rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-4 text-xs sm:text-sm leading-6 text-slate-600">
              All active products are already assigned to this customer.
            </div>
          ) : (
            <>
              <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <ProductField label="Select Product">
                  <select
                    value={selectedProductId}
                    onChange={(event) =>
                      handleProductChange(event.target.value)
                    }
                    className={inputClass}
                    required
                  >
                    <option value="">Choose product</option>

                    {unassignedProducts.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name}
                        {product.unit ? ` (${product.unit})` : ""}
                      </option>
                    ))}
                  </select>
                </ProductField>

                <ProductField label="Price Per Unit (₹)">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    value={unitPrice}
                    onChange={(event) => setUnitPrice(event.target.value)}
                    className={`${inputClass} tabular-nums`}
                    placeholder={amritStaticT("Enter price")}
                    required
                  />
                </ProductField>

                <ProductField label="Daily Delivered Quantity">
                  <input
                    type="number"
                    min="0"
                    step="1"
                    inputMode="numeric"
                    value={defaultQuantity}
                    onChange={(event) =>
                      setDefaultQuantity(event.target.value)
                    }
                    className={`${inputClass} tabular-nums`}
                    placeholder={amritStaticT("Enter quantity")}
                    required
                  />
                </ProductField>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="submit"
                  disabled={saving || !selectedProductId}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  {saving ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}
                  <span>{saving ? amritStaticT("Saving...") : amritStaticT("Save Assignment")}</span>
                </button>

                <button
                  type="button"
                  onClick={resetForm}
                  disabled={saving}
                  className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-5 text-xs sm:text-sm font-bold text-[#20223A] hover:bg-slate-100 disabled:opacity-50 sm:w-auto"
                >{amritStaticT("Cancel")}</button>
              </div>
            </>
          )}
        </form>
      )}

      {/* Search Bar when 3+ products exist */}
      {assignments.length >= 3 && (
        <div className="relative">
          <Search
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={amritStaticT("Filter assigned products...")}
            aria-label={amritStaticT("Filter assigned products")}
            className="h-10 w-full rounded-xl border border-[#E6E4DD] bg-white pl-9 pr-8 text-xs sm:text-sm text-[#20223A] shadow-2xs outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label={amritStaticT("Clear search")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-[#20223A]"
            >
              <X size={13} />
            </button>
          )}
        </div>
      )}

      {/* Empty State or Cards */}
      {assignments.length === 0 ? (
        <div className="rounded-[20px] sm:rounded-[24px] border border-dashed border-[#E6E4DD] bg-white px-5 py-10 text-center shadow-2xs sm:py-12">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
            <Package size={27} />
          </div>

          <h3 className="mt-4 text-base font-extrabold text-[#20223A]">{amritStaticT("No Products Assigned")}</h3>

          <p className="mx-auto mt-2 max-w-sm text-xs sm:text-sm leading-6 text-slate-500">
            Assign products to manage this customer's delivery rates and
            quantities.
          </p>

          {!isArchived && (
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-95 sm:w-auto"
            >
              <Plus size={17} />
              <span>Assign First Product</span>
            </button>
          )}
        </div>
      ) : filteredAssignments.length === 0 ? (
        <div className="rounded-2xl border border-[#E6E4DD] bg-white p-8 text-center">
          <p className="text-sm font-bold text-[#20223A]">
            No matching products found
          </p>
          <button
            type="button"
            onClick={() => setSearch("")}
            className="mt-2.5 text-xs font-bold text-indigo-600 underline"
          >{amritStaticT("Clear search")}</button>
        </div>
      ) : (
        <div className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-2">
          {filteredAssignments.map((item) => {
            const expanded = expandedId === item.id;
            const editing = editingId === item.id;
            const confirmingRemove = confirmRemoveId === item.id;

            const totalPrice =
              Number(item.unitPrice || 0) *
              Number(item.defaultQuantity || 0);

            return (
              <article
                key={item.id}
                className={`min-w-0 overflow-hidden rounded-[20px] border bg-white transition-all duration-200 ${
                  expanded
                    ? "border-indigo-300 shadow-[0_8px_24px_rgba(79,70,229,0.08)]"
                    : "border-[#E6E4DD] shadow-2xs hover:border-indigo-200/80"
                }`}
              >
                {/* Product Card Header */}
                <div className="flex min-w-0 items-center gap-3 p-3.5 sm:p-4">
                  <div
                    className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors sm:size-11 ${
                      expanded
                        ? "bg-indigo-600 text-white shadow-2xs"
                        : "border border-indigo-100 bg-indigo-50 text-indigo-700"
                    }`}
                  >
                    <Package size={20} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="break-words text-sm font-extrabold text-[#20223A] sm:text-base">
                      {item.productName}
                    </h3>

                    <p className="mt-0.5 break-words text-xs text-slate-500">
                      {item.sku || item.unit || "Assigned product"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setExpandedId(expanded ? null : item.id);
                      if (expanded) setConfirmRemoveId("");
                    }}
                    aria-expanded={expanded}
                    aria-label={
                      expanded
                        ? `Collapse ${item.productName}`
                        : `Expand ${item.productName}`
                    }
                    className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 active:scale-95"
                  >
                    {expanded ? (
                      <ChevronUp size={19} />
                    ) : (
                      <ChevronDown size={19} />
                    )}
                  </button>
                </div>

                {/* Compact Summary */}
                <div className="grid grid-cols-2 gap-2 px-3.5 pb-3.5 sm:px-4 sm:pb-4">
                  <div className="min-w-0 rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:text-xs">
                      Unit Price
                    </p>
                    <p className="mt-1 break-words text-sm font-extrabold text-[#20223A] tabular-nums sm:text-base">
                      {money(item.unitPrice)}
                    </p>
                  </div>

                  <div className="min-w-0 rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:text-xs">
                      Default Qty
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-[#20223A] tabular-nums sm:text-base">
                      {item.defaultQuantity ?? 0}
                    </p>
                  </div>
                </div>

                {/* Expanded Details */}
                {expanded && (
                  <div className="space-y-4 border-t border-[#F1EFEA] bg-[#FAF9F5]/80 p-3.5 sm:p-4">
                    {editing ? (
                      <form
                        onSubmit={handleUpdateAssignment}
                        className="space-y-4"
                      >
                        <div>
                          <h4 className="text-sm font-extrabold text-[#20223A]">{amritStaticT("Edit Product Assignment")}</h4>
                          <p className="mt-1 text-xs text-slate-500">
                            Update price and default delivery quantity.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <ProductField label="Price Per Unit (₹)">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              inputMode="decimal"
                              value={editingPrice}
                              onChange={(event) =>
                                setEditingPrice(event.target.value)
                              }
                              className={`${inputClass} bg-white tabular-nums`}
                              required
                            />
                          </ProductField>

                          <ProductField label="Daily Delivered Quantity">
                            <QuantityControl
                              value={editingQuantity}
                              onChange={setEditingQuantity}
                              disabled={saving}
                            />
                          </ProductField>
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row">
                          <button
                            type="submit"
                            disabled={saving}
                            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs sm:text-sm font-bold text-white shadow-2xs hover:bg-indigo-700 disabled:opacity-50 sm:w-auto"
                          >
                            {saving ? (
                              <RefreshCw size={16} className="animate-spin" />
                            ) : (
                              <Save size={16} />
                            )}
                            <span>{saving ? amritStaticT("Saving...") : amritStaticT("Save Changes")}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setEditingId("")}
                            disabled={saving}
                            className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-white px-4 text-xs sm:text-sm font-bold text-[#20223A] hover:bg-slate-50 disabled:opacity-50 sm:w-auto"
                          >{amritStaticT("Cancel")}</button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="rounded-xl border border-[#ECEAE2] bg-white p-3">
                            <p className="text-xs text-slate-500">
                              Price Per Unit
                            </p>
                            <p className="mt-1 text-base font-extrabold text-[#20223A] tabular-nums">
                              {money(item.unitPrice)}
                            </p>
                          </div>

                          <div className="rounded-xl border border-[#ECEAE2] bg-white p-3">
                            <p className="text-xs text-slate-500">{amritStaticT("Daily Delivered Quantity")}</p>
                            <p className="mt-1 text-base font-extrabold text-[#20223A] tabular-nums">
                              {item.defaultQuantity ?? 0}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200/70 bg-gradient-to-r from-[#EEF0FF] to-white p-3">
                          <span className="text-xs font-bold text-indigo-950 sm:text-sm">
                            Default Daily Value
                          </span>
                          <span className="text-base font-extrabold text-indigo-800 tabular-nums">
                            {money(totalPrice)}
                          </span>
                        </div>

                        {!isArchived &&
                          (confirmingRemove ? (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/90 p-3">
                              <span className="text-xs font-bold text-rose-900">{amritStaticT("Remove") + " "}{item.productName}?
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => setConfirmRemoveId("")}
                                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
                                >{amritStaticT("Cancel")}</button>
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() =>
                                    void handleDeactivate(item)
                                  }
                                  className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                                >
                                  {saving ? amritStaticT("Removing...") : amritStaticT("Confirm")}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => startEditing(item)}
                                disabled={saving}
                                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#E6E4DD] bg-white px-3 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 active:scale-95 disabled:opacity-50 sm:text-sm"
                              >
                                <Pencil size={15} />
                                <span>{amritStaticT("Edit")}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setConfirmRemoveId(item.id)}
                                disabled={saving}
                                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-3 text-xs font-bold text-rose-600 transition hover:bg-rose-600 hover:text-white active:scale-95 disabled:opacity-50 sm:text-sm"
                              >
                                <Trash2 size={15} />
                                <span>{amritStaticT("Deactivate")}</span>
                              </button>
                            </div>
                          ))}
                      </>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Information */}
      <div className="flex min-w-0 items-start gap-2.5 rounded-2xl border border-indigo-100 bg-gradient-to-r from-[#EEF0FF]/70 to-white p-3.5 sm:p-4">
        <Info
          size={18}
          className="mt-0.5 shrink-0 text-indigo-700"
          aria-hidden="true"
        />
        <p className="min-w-0 text-xs leading-5 text-slate-600 sm:text-sm">
          Product assignment controls which products are available for this
          customer's deliveries. Changing an assignment does not rewrite
          historical delivery records.
        </p>
      </div>
    </section>
  );
}
