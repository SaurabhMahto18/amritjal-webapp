
import { useEffect, useMemo, useState } from "react";
import {
  Pencil,
  CalendarDays,
  X,
  LoaderCircle,
  AlertCircle,
  Plus,
  Minus,
  ChevronDown,
  ChevronUp,
  Package,
  Truck,
  Clock3,
  IndianRupee,
} from "lucide-react";

import deliveryService from "../../../../deliveries/services/deliveryService";
import { customerService } from "../../../services/customerService";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const today = () => {
  const date = new Date();
  const localDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );
  return localDate.toISOString().slice(0, 10);
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const getDeliveryTotal = (delivery) => {
  if (delivery.amount != null) return Number(delivery.amount || 0);

  return (delivery.items || []).reduce(
    (sum, item) =>
      sum +
      Number(
        item.lineTotal ??
        Number(item.quantity || 0) * Number(item.unitPrice || 0)
      ),
    0
  );
};

export default function CustomerDeliverySection({
  customer,
  deliveries = [],
  loading = false,
  error = "",
  onRefresh,
  isArchived = false,
  createDeliveryDate = "",
  onCreateDeliveryHandled,
  editDeliveryDate = "",
  onEditDeliveryHandled,
  editDeliveryId = "",
  modalOnly = false,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDelivery, setEditingDelivery] = useState(null);

  const [products, setProducts] = useState([]);
  const [items, setItems] = useState([]);

  const [deliveryDate, setDeliveryDate] = useState(today());
  const [shift, setShift] = useState("morning");
  const [notes, setNotes] = useState("");

  const [productsLoading, setProductsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const records = useMemo(
    () =>
      [...(Array.isArray(deliveries) ? deliveries : [])].sort((a, b) =>
        String(b.date || "").localeCompare(String(a.date || ""))
      ),
    [deliveries]
  );

  const summary = useMemo(
    () =>
      records.reduce(
        (result, record) => {
          result.delivered += Number(record.quantity || 0);
          result.received += Number(record.jarsReceived || 0);
          result.amount += getDeliveryTotal(record);
          return result;
        },
        { delivered: 0, received: 0, amount: 0 }
      ),
    [records]
  );

  const loadProducts = async (date) => {
    setProductsLoading(true);
    setFormError("");

    try {
      const [productRows, ratePlans] = await Promise.all([
        deliveryService.getProducts(),
        deliveryService.getCustomerRatePlans(customer.id, date),
      ]);

      const safeProducts = productRows || [];
      setProducts(safeProducts);

      const planByProduct = new Map(
        (ratePlans || []).map((plan) => [plan.product_id, plan])
      );

      return {
        productRows: safeProducts,
        planByProduct,
      };
    } catch (err) {
      setFormError(err?.message || "Unable to load customer products.");

      return {
        productRows: [],
        planByProduct: new Map(),
      };
    } finally {
      setProductsLoading(false);
    }
  };

  const openCreate = async (selectedDate = today()) => {
    if (isArchived || !customer?.id) return;

    const targetDate = selectedDate || today();

    setEditingDelivery(null);
    setDeliveryDate(targetDate);
    setShift("morning");
    setNotes("");
    setItems([]);
    setFormError("");
    setModalOpen(true);
    setProductsLoading(true);

    try {
      const assignedProducts =
        await customerService.getAssignedProducts(customer.id);

      const activeAssignments = (assignedProducts || []).filter(
        (assignment) =>
          assignment.productStatus === "active" &&
          assignment.productId
      );

      setProducts(
        activeAssignments.map((assignment) => ({
          id: assignment.productId,
          name: assignment.productName,
          sale_price: Number(assignment.salePrice || 0),
          is_returnable_jar: Boolean(assignment.isReturnableJar),
        }))
      );

      setItems(
        activeAssignments.map((assignment) => ({
          productId: assignment.productId,
          productName: assignment.productName,
          quantity: Number(assignment.defaultQuantity || 0),
          returned: 0,
          unitPrice: Number(
            assignment.unitPrice ?? assignment.salePrice ?? 0
          ),
          isReturnableJar: Boolean(assignment.isReturnableJar),
        }))
      );

      if (!activeAssignments.length) {
        setFormError(
          "No active products are assigned to this customer. Check Customer Products."
        );
      }
    } catch (err) {
      setProducts([]);
      setItems([]);
      setFormError(
        err?.message || "Unable to load assigned customer products."
      );
    } finally {
      setProductsLoading(false);
    }
  };

  const openEdit = async (delivery) => {
    if (isArchived || !delivery) return;

    setEditingDelivery(delivery);
    setDeliveryDate(delivery.date);
    setShift(delivery.shift || "morning");
    setNotes(delivery.notes || "");
    setItems([]);
    setFormError("");
    setModalOpen(true);

    const { productRows, planByProduct } = await loadProducts(
      delivery.date
    );

    const savedItems = delivery.items || [];

    const savedByProduct = new Map(
      savedItems.map((item) => [item.productId, item])
    );

    const assignedProducts = productRows.filter(
      (product) =>
        planByProduct.has(product.id) ||
        savedByProduct.has(product.id)
    );

    setItems(
      assignedProducts.map((product) => {
        const saved = savedByProduct.get(product.id);
        const plan = planByProduct.get(product.id);

        return {
          productId: product.id,
          productName: product.name,
          quantity: Number(saved?.quantity ?? 0),
          returned: Number(saved?.returned ?? 0),
          unitPrice: Number(
            saved?.unitPrice ??
            plan?.unit_price ??
            product.sale_price ??
            0
          ),
          isReturnableJar: Boolean(product.is_returnable_jar),
        };
      })
    );
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingDelivery(null);
    setFormError("");
  };

  const updateItem = (productId, field, value) => {
    setItems((current) =>
      current.map((item) => {
        if (item.productId !== productId) return item;

        const numericValue = Number(value);

        return {
          ...item,
          [field]: Number.isFinite(numericValue)
            ? Math.max(0, numericValue)
            : 0,
        };
      })
    );
  };

  const adjustItem = (productId, field, amount) => {
    setItems((current) =>
      current.map((item) => {
        if (item.productId !== productId) return item;

        return {
          ...item,
          [field]: Math.max(
            0,
            Number(item[field] || 0) + amount
          ),
        };
      })
    );
  };

  const resetQuantities = () => {
    setItems((current) =>
      current.map((item) => ({
        ...item,
        quantity: 0,
        returned: 0,
      }))
    );
  };

  const handleSave = async (event) => {
    event.preventDefault();

    if (!customer?.id || saving || isArchived) return;

    setSaving(true);
    setFormError("");

    try {
      const payloadItems = items.map((item) => ({
        productId: item.productId,
        quantity: Number(item.quantity || 0),
        returned: Number(item.returned || 0),
        unitPrice: Number(item.unitPrice || 0),
      }));

      for (const item of payloadItems) {
        if (item.returned > item.quantity) {
          const productName =
            items.find((row) => row.productId === item.productId)
              ?.productName || "a product";

          throw new Error(
            `Received quantity cannot exceed delivered quantity for ${productName}.`
          );
        }
      }

      const hasQuantity = payloadItems.some(
        (item) => item.quantity > 0 || item.returned > 0
      );

      if (!hasQuantity) {
        throw new Error("Enter at least one product quantity.");
      }

      await deliveryService.saveBulkDeliveryDay({
        customerId: customer.id,
        date: deliveryDate,
        shift,
        items: payloadItems,
        notes,
      });

      setModalOpen(false);
      setEditingDelivery(null);
      setFormError("");

      if (onRefresh) {
        await onRefresh();
      }
    } catch (err) {
      setFormError(err?.message || "Unable to save delivery.");
    } finally {
      setSaving(false);
    }
  };

  // Open create modal from Monthly Card without changing the active tab.
  useEffect(() => {
    if (!createDeliveryDate || isArchived) return;

    openCreate(createDeliveryDate);
    onCreateDeliveryHandled?.();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createDeliveryDate]);

  // Open edit modal from Monthly Card.
  useEffect(() => {
    if (!editDeliveryDate || isArchived) return;

    const matchingDelivery = editDeliveryId
      ? records.find((delivery) => String(delivery.id) === String(editDeliveryId))
      : records.find(
          (delivery) =>
            String(delivery.date || "").slice(0, 10) ===
            String(editDeliveryDate).slice(0, 10)
        );

    if (matchingDelivery) {
      openEdit(matchingDelivery);
      onEditDeliveryHandled?.();
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editDeliveryDate, editDeliveryId, records]);

  // Escape key closes modal.
  useEffect(() => {
    if (!modalOpen) return undefined;

    const handleEscape = (event) => {
      if (event.key === "Escape" && !saving) {
        closeModal();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => window.removeEventListener("keydown", handleEscape);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalOpen, saving]);

  return (
    <section className="space-y-3">

      {!modalOnly && (
      <>
      {/* Compact heading */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Delivery History
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {customer?.name || "Customer"} · {records.length} records
          </p>
        </div>
      </div>

      {/* Summary */}
      {records.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          <SummaryCard
            label="Delivered"
            value={summary.delivered}
            icon={<Truck size={14} />}
            color="text-cyan-700"
          />
          <SummaryCard
            label="Received"
            value={summary.received}
            icon={<Package size={14} />}
            color="text-emerald-700"
          />
          <SummaryCard
            label="Total value"
            value={currency(summary.amount)}
            icon={<IndianRupee size={14} />}
            color="text-teal-700"
          />
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-7 text-xs text-slate-500">
          <LoaderCircle size={17} className="animate-spin" />
          Loading delivery records...
        </div>
      ) : records.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-9 text-center">
          <CalendarDays
            size={25}
            className="mx-auto text-slate-400"
          />
          <h3 className="mt-2 text-sm font-semibold text-slate-800">
            No delivery records yet
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Add a delivery from Monthly Card.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {records.map((delivery) => {
            const deliveryItems = delivery.items || [];
            const amount = getDeliveryTotal(delivery);

            return (
              <article
                key={delivery.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-slate-300"
              >
                {/* Compact card header */}
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                      <CalendarDays size={16} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">
                        {formatDate(delivery.date)}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[10px] capitalize text-slate-500">
                        <Clock3 size={11} />
                        {delivery.shift || "Regular"}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-semibold text-emerald-700">
                      Saved
                    </span>

                    <button
                      type="button"
                      onClick={() => openEdit(delivery)}
                      disabled={isArchived}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-600 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-40"
                    >
                      <Pencil size={12} />
                      Edit
                    </button>
                  </div>
                </div>

                {/* Compact product details */}
                <div className="px-3 py-2.5">
                  {deliveryItems.length > 0 ? (
                    <div className="space-y-2">
                      {deliveryItems.map((item, index) => {
                        const lineTotal = Number(
                          item.lineTotal ??
                          Number(item.quantity || 0) *
                            Number(item.unitPrice || 0)
                        );

                        return (
                          <div
                            key={item.id || item.productId || index}
                            className="flex items-center justify-between gap-3"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <Package
                                size={14}
                                className="shrink-0 text-slate-400"
                              />

                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-slate-800">
                                  {item.productName ||
                                    item.product?.name ||
                                    "Product"}
                                </p>

                                <p className="mt-0.5 text-[10px] text-slate-500">
                                  Delivered: {item.quantity || 0}
                                  <span className="mx-1">·</span>
                                  Received: {item.returned || 0}
                                  <span className="mx-1">·</span>
                                  Rate: {currency(item.unitPrice)}
                                </p>
                              </div>
                            </div>

                            <p className="shrink-0 text-xs font-semibold tabular-nums text-slate-800">
                              {currency(lineTotal)}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      {delivery.quantity || 0} delivered
                      <span className="mx-1">·</span>
                      {delivery.jarsReceived || 0} returned
                    </p>
                  )}

                  {/* Compact footer */}
                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                    <p className="min-w-0 truncate text-[10px] text-slate-400">
                      {delivery.notes || "No additional notes"}
                    </p>

                    <p className="shrink-0 text-xs font-bold text-teal-700 tabular-nums">
                      {currency(amount)}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      </>
      )}

      {/* Add/Edit delivery modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-2 sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="flex max-h-[94dvh] w-full max-w-[640px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-3xl">

            {/* Modal header */}
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-6">
              <div className="min-w-0">
                <h3 className="truncate text-lg font-bold text-slate-900 sm:text-xl">
                  {customer?.name || "Customer"}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {editingDelivery
                    ? "Update delivery transaction"
                    : `Create transaction for ${formatDate(deliveryDate)}`}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close modal"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40"
              >
                <X size={21} />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3 sm:px-5">

                {/* Date and shift */}
                <div className="grid grid-cols-1 gap-2 rounded-xl border border-teal-200 p-2 sm:grid-cols-2">
                  <label className="flex min-w-0 items-center gap-2 px-2 py-1.5">
                    <CalendarDays
                      size={17}
                      className="shrink-0 text-teal-700"
                    />

                    <input
                      type="date"
                      required
                      value={deliveryDate}
                      disabled={Boolean(editingDelivery)}
                      onChange={(event) =>
                        setDeliveryDate(event.target.value)
                      }
                      className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-teal-800 outline-none disabled:opacity-60"
                    />
                  </label>

                  <label className="flex min-w-0 items-center gap-2 border-t border-slate-100 px-2 py-1.5 sm:border-l sm:border-t-0 sm:pl-4">
                    <select
                      value={shift}
                      disabled={Boolean(editingDelivery)}
                      onChange={(event) => setShift(event.target.value)}
                      className="min-w-0 flex-1 appearance-none bg-transparent text-xs font-semibold capitalize text-teal-800 outline-none disabled:opacity-60"
                    >
                      <option value="morning">Morning</option>
                      <option value="evening">Evening</option>
                      <option value="night">Night</option>
                      <option value="other">Other</option>
                    </select>
                    <ChevronDown
                      size={16}
                      className="shrink-0 text-teal-700"
                    />
                  </label>
                </div>

                {editingDelivery && (
                  <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-800">
                    Date and shift are locked while editing because the
                    current save function identifies a delivery by
                    customer, date and shift.
                  </p>
                )}

                {formError && (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-100 bg-rose-50 p-2.5 text-xs text-rose-700">
                    <AlertCircle
                      size={15}
                      className="mt-0.5 shrink-0"
                    />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Products */}
                {productsLoading ? (
                  <div className="flex items-center justify-center gap-2 py-9 text-xs text-slate-500">
                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />
                    Loading assigned products...
                  </div>
                ) : items.length === 0 ? (
                  <div className="rounded-xl border border-amber-100 bg-amber-50 p-3 text-xs text-amber-800">
                    No products are assigned to this customer. Assign
                    products and rates first.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {[
                      {
                        title: "Assigned products",
                        rows: items.filter((item) => item.isReturnableJar),
                      },
                      {
                        title: "Other products",
                        rows: items.filter((item) => !item.isReturnableJar),
                      },
                    ]
                      .filter((group) => group.rows.length > 0)
                      .map((group, index) => (
                        <ProductGroup
                          key={group.title}
                          title={group.title}
                          items={group.rows}
                          updateItem={updateItem}
                          adjustItem={adjustItem}
                          defaultOpen={index === 0}
                        />
                      ))}
                  </div>
                )}

                {/* Notes */}
                <label className="block text-xs font-semibold text-slate-700">
                  Notes
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-normal outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-50"
                    placeholder="Optional delivery notes"
                  />
                </label>
              </div>

              {/* Modal actions */}
              <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-slate-100 bg-white p-3 sm:px-5">
                <button
                  type="button"
                  onClick={resetQuantities}
                  disabled={
                    saving ||
                    productsLoading ||
                    items.length === 0
                  }
                  className="min-h-10 rounded-lg border border-teal-600 px-3 py-2 text-xs font-semibold text-teal-700 transition hover:bg-teal-50 disabled:opacity-40"
                >
                  Reset
                </button>

                <button
                  type="submit"
                  disabled={
                    saving ||
                    productsLoading ||
                    items.length === 0
                  }
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {saving && (
                    <LoaderCircle
                      size={15}
                      className="animate-spin"
                    />
                  )}
                  {saving
                    ? "Saving..."
                    : editingDelivery
                      ? "Update delivery"
                      : "Save delivery"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

function SummaryCard({ label, value, icon, color }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white px-2.5 py-2.5 shadow-sm">
      <div className={`flex items-center gap-1.5 text-[10px] ${color}`}>
        {icon}
        <span className="truncate">{label}</span>
      </div>
      <p className="mt-1.5 truncate text-sm font-bold text-slate-900 tabular-nums">
        {value}
      </p>
    </div>
  );
}

function ProductGroup({
  title,
  items,
  updateItem,
  adjustItem,
  defaultOpen = true,
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between bg-slate-50 px-3 py-2.5 text-left text-xs font-bold text-slate-800 transition hover:bg-slate-100"
      >
        <span>{title}</span>
        {open ? (
          <ChevronUp size={16} className="text-teal-700" />
        ) : (
          <ChevronDown size={16} className="text-teal-700" />
        )}
      </button>

      {open && (
        <div className="space-y-2 p-2.5">
          {items.map((item) => (
            <article
              key={item.productId}
              className="rounded-lg border border-slate-200 bg-white p-2.5"
            >
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="truncate text-xs font-bold text-slate-900">
                    {item.productName}
                  </h4>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    Rate: {currency(item.unitPrice)} / unit
                  </p>
                </div>

                <span className="shrink-0 rounded-full bg-teal-50 px-2 py-1 text-[10px] font-semibold text-teal-700">
                  {currency(item.quantity * item.unitPrice)}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <QuantityStepper
                  label="Delivered"
                  value={item.quantity}
                  onDecrease={() =>
                    adjustItem(item.productId, "quantity", -1)
                  }
                  onIncrease={() =>
                    adjustItem(item.productId, "quantity", 1)
                  }
                  onChange={(value) =>
                    updateItem(item.productId, "quantity", value)
                  }
                />

                <QuantityStepper
                  label="Received"
                  value={item.returned}
                  onDecrease={() =>
                    adjustItem(item.productId, "returned", -1)
                  }
                  onIncrease={() =>
                    adjustItem(item.productId, "returned", 1)
                  }
                  onChange={(value) =>
                    updateItem(item.productId, "returned", value)
                  }
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function QuantityStepper({
  label,
  value,
  onDecrease,
  onIncrease,
  onChange,
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_32px_48px_32px] items-center gap-1.5">
      <span className="truncate text-[11px] font-medium text-slate-700">
        {label}
      </span>

      <button
        type="button"
        onClick={onDecrease}
        aria-label={`Decrease ${label}`}
        className="flex h-8 items-center justify-center rounded-lg bg-teal-700 text-white transition hover:bg-teal-800"
      >
        <Minus size={14} />
      </button>

      <input
        type="number"
        min="0"
        step="1"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-8 w-full rounded-lg border border-slate-200 text-center text-xs font-semibold text-slate-900 outline-none focus:border-teal-600"
      />

      <button
        type="button"
        onClick={onIncrease}
        aria-label={`Increase ${label}`}
        className="flex h-8 items-center justify-center rounded-lg bg-teal-700 text-white transition hover:bg-teal-800"
      >
        <Plus size={14} />
      </button>
    </div>
  );
}
