import { useLanguage as useAmritStaticLanguage } from "../../../../../i18n/LanguageProvider";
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
  Sparkles,
  RotateCcw,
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
  const { t: amritStaticT } = useAmritStaticLanguage();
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

  // Calculate pending due jars per product across all other deliveries
  const dueJarsByProduct = useMemo(() => {
    const dueMap = new Map();

    records.forEach((record) => {
      // Exclude the delivery currently being edited so its old jars aren't double-counted
      if (
        editingDelivery &&
        String(record.id) === String(editingDelivery.id)
      ) {
        return;
      }

      // Also exclude same date+shift if creating over an existing slot
      if (
        !editingDelivery &&
        String(record.date || "").slice(0, 10) ===
          String(deliveryDate || "").slice(0, 10) &&
        String(record.shift || "morning").toLowerCase() ===
          String(shift || "morning").toLowerCase()
      ) {
        return;
      }

      (record.items || []).forEach((item) => {
        if (!item.productId) return;
        const delivered = Number(item.quantity || 0);
        const returned = Number(item.returned || 0);
        dueMap.set(
          item.productId,
          (dueMap.get(item.productId) || 0) + (delivered - returned)
        );
      });
    });

    for (const [productId, due] of dueMap.entries()) {
      dueMap.set(productId, Math.max(0, due));
    }

    return dueMap;
  }, [records, editingDelivery, deliveryDate, shift]);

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

  const modalLiveTotal = useMemo(
    () =>
      items.reduce(
        (sum, item) =>
          sum + Number(item.quantity || 0) * Number(item.unitPrice || 0),
        0
      ),
    [items]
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
      const assignedProducts = await customerService.getAssignedProducts(
        customer.id
      );

      const activeAssignments = (assignedProducts || []).filter(
        (assignment) =>
          assignment.productStatus === "active" && assignment.productId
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

    const { productRows, planByProduct } = await loadProducts(delivery.date);

    const savedItems = delivery.items || [];

    const savedByProduct = new Map(
      savedItems.map((item) => [item.productId, item])
    );

    const assignedProducts = productRows.filter(
      (product) =>
        planByProduct.has(product.id) || savedByProduct.has(product.id)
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
            saved?.unitPrice ?? plan?.unit_price ?? product.sale_price ?? 0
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
          [field]: Math.max(0, Number(item[field] || 0) + amount),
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
        const itemMeta = items.find((row) => row.productId === item.productId);
        const productName = itemMeta?.productName || "a product";
        const previousDue = itemMeta?.isReturnableJar
          ? dueJarsByProduct.get(item.productId) || 0
          : 0;
        const maxAllowedReceived = item.quantity + previousDue;

        if (item.returned > maxAllowedReceived) {
          throw new Error(
            previousDue > 0
              ? `Received quantity cannot exceed ${maxAllowedReceived} (${item.quantity} delivered + ${previousDue} due) for ${productName}.`
              : `Received quantity cannot exceed delivered quantity for ${productName}.`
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

  useEffect(() => {
    if (!createDeliveryDate || isArchived) return;

    openCreate(createDeliveryDate);
    onCreateDeliveryHandled?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createDeliveryDate]);

  useEffect(() => {
    if (!editDeliveryDate || isArchived) return;

    const matchingDelivery = editDeliveryId
      ? records.find(
          (delivery) => String(delivery.id) === String(editDeliveryId)
        )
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
    <section className="space-y-3.5 sm:space-y-4 font-sans text-[#20223A]">
      {!modalOnly && (
        <>
          {/* EXECUTIVE DARK HEADER */}
          <header className="relative overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#2E3154] bg-gradient-to-br from-[#20223A] via-[#282B4A] to-[#1A1C30] p-4 text-white shadow-[0_12px_32px_rgba(32,34,58,0.12)] sm:p-5">
            <div className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-indigo-500/20 blur-2xl" />

            <div className="relative flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
                    <Sparkles size={10} aria-hidden="true" />
                    Delivery Log
                  </span>

                  <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-200 tabular-nums">
                    {records.length}{" " + amritStaticT("Entries")}</span>
                </div>

                <h2 className="mt-1.5 text-base sm:text-xl font-extrabold tracking-tight text-white">{amritStaticT("Delivery History")}</h2>

                <p className="mt-0.5 text-[11px] sm:text-xs text-slate-300">
                  {customer?.name || "Customer"} · Daily jar dispatch & empty return log
                </p>
              </div>

              {!isArchived && (
                <button
                  type="button"
                  onClick={() => openCreate(today())}
                  className="inline-flex h-9 sm:h-10 shrink-0 items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-bold text-[#20223A] shadow-2xs transition hover:bg-indigo-50 active:scale-95"
                >
                  <Plus size={15} aria-hidden="true" />
                  <span>{amritStaticT("New Delivery")}</span>
                </button>
              )}
            </div>
          </header>

          {/* SUMMARY CARDS */}
          {records.length > 0 && (
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <SummaryCard
                label={amritStaticT("Delivered")}
                value={summary.delivered}
                icon={<Truck size={15} />}
                tone="indigo"
              />
              <SummaryCard
                label={amritStaticT("Received")}
                value={summary.received}
                icon={<Package size={15} />}
                tone="emerald"
              />
              <SummaryCard
                label={amritStaticT("Total Value")}
                value={currency(summary.amount)}
                icon={<IndianRupee size={15} />}
                tone="amber"
              />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/90 p-3.5 text-xs sm:text-sm font-medium text-rose-900"
            >
              <AlertCircle
                size={17}
                className="mt-0.5 shrink-0 text-rose-600"
              />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-[#E6E4DD] bg-white p-10 text-xs sm:text-sm font-bold text-[#20223A]">
              <LoaderCircle size={18} className="animate-spin text-indigo-600" />
              <span>{amritStaticT("Loading delivery records...")}</span>
            </div>
          ) : records.length === 0 ? (
            <div className="rounded-[20px] border border-dashed border-[#E6E4DD] bg-white px-4 py-12 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
                <CalendarDays size={24} />
              </div>
              <h3 className="mt-3 text-sm font-extrabold text-[#20223A]">{amritStaticT("No delivery records yet")}</h3>
              <p className="mt-1 text-xs text-slate-500">
                Record a delivery using New Delivery or from Monthly Card.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {records.map((delivery) => {
                const deliveryItems = delivery.items || [];
                const amount = getDeliveryTotal(delivery);

                return (
                  <article
                    key={delivery.id}
                    className="overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white shadow-2xs transition-all hover:border-indigo-200/80"
                  >
                    {/* Card Header */}
                    <div className="flex items-center justify-between gap-2 border-b border-[#F1EFEA] bg-[#FAF9F5] px-3.5 py-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700">
                          <CalendarDays size={15} />
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-[#20223A]">
                            {formatDate(delivery.date)}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-[10px] font-medium capitalize text-slate-500">
                            <Clock3 size={10} />
                            <span>{delivery.shift || "Regular"}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span className="rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700">
                          Saved
                        </span>

                        <button
                          type="button"
                          onClick={() => openEdit(delivery)}
                          disabled={isArchived}
                          className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#E6E4DD] bg-white px-2.5 text-[11px] font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 active:scale-95 disabled:opacity-40"
                        >
                          <Pencil size={12} />
                          <span>{amritStaticT("Edit")}</span>
                        </button>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="px-3.5 py-3">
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
                                    className="shrink-0 text-indigo-600"
                                  />

                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-extrabold text-[#20223A]">
                                      {item.productName ||
                                        item.product?.name ||
                                        "Product"}
                                    </p>

                                    <p className="mt-0.5 text-[10px] font-medium text-slate-500 tabular-nums">{amritStaticT("Delivered:") + " "}{item.quantity || 0}
                                      <span className="mx-1">·</span>
                                      Received: {item.returned || 0}
                                      <span className="mx-1">·</span>{amritStaticT("Rate:") + " "}{currency(item.unitPrice)}
                                    </p>
                                  </div>
                                </div>

                                <p className="shrink-0 text-xs font-extrabold tabular-nums text-[#20223A]">
                                  {currency(lineTotal)}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs font-medium text-slate-600">
                          {delivery.quantity || 0} delivered
                          <span className="mx-1">·</span>
                          {delivery.jarsReceived || 0} returned
                        </p>
                      )}

                      {/* Footer */}
                      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#F1EFEA] pt-2">
                        <p className="min-w-0 truncate text-[10px] text-slate-400">
                          {delivery.notes || "No additional notes"}
                        </p>

                        <p className="shrink-0 text-xs font-extrabold text-indigo-700 tabular-nums">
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

      {/* CREATE / EDIT DELIVERY MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#20223A]/60 p-2 backdrop-blur-xs sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="flex max-h-[94dvh] w-full max-w-[640px] flex-col overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-[24px]">
            {/* Modal Dark Executive Header */}
            <div className="flex shrink-0 items-start justify-between gap-3 bg-gradient-to-r from-[#20223A] via-[#282B4A] to-[#1A1C30] px-4 py-3.5 text-white sm:px-6">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
                  {editingDelivery ? "Edit Entry" : "New Entry"}
                </span>
                <h3 className="mt-1 truncate text-base font-extrabold text-white sm:text-lg">
                  {customer?.name || "Customer"}
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-300">
                  {editingDelivery
                    ? `Updating delivery for ${formatDate(deliveryDate)}`
                    : `Recording delivery for ${formatDate(deliveryDate)}`}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {items.length > 0 && (
                  <span className="rounded-xl border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-extrabold text-emerald-300 tabular-nums">
                    {currency(modalLiveTotal)}
                  </span>
                )}

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  aria-label={amritStaticT("Close modal")}
                  className="flex size-8 shrink-0 items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
                >
                  <X size={19} />
                </button>
              </div>
            </div>

            <form
              onSubmit={handleSave}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto bg-[#FAF9F5] px-3.5 py-3.5 sm:px-5">
                {/* Date and shift */}
                <div className="grid grid-cols-1 gap-2 rounded-2xl border border-[#E6E4DD] bg-white p-2 shadow-2xs sm:grid-cols-2">
                  <label className="flex min-w-0 items-center gap-2 px-2.5 py-1.5">
                    <CalendarDays
                      size={16}
                      className="shrink-0 text-indigo-600"
                    />

                    <input
                      type="date"
                      required
                      value={deliveryDate}
                      disabled={Boolean(editingDelivery)}
                      onChange={(event) =>
                        setDeliveryDate(event.target.value)
                      }
                      className="min-w-0 flex-1 bg-transparent text-xs font-extrabold text-[#20223A] outline-none disabled:opacity-60"
                    />
                  </label>

                  <label className="flex min-w-0 items-center gap-2 border-t border-[#F1EFEA] px-2.5 py-1.5 sm:border-l sm:border-t-0 sm:pl-4">
                    <select
                      value={shift}
                      disabled={Boolean(editingDelivery)}
                      onChange={(event) => setShift(event.target.value)}
                      className="min-w-0 flex-1 appearance-none bg-transparent text-xs font-extrabold capitalize text-[#20223A] outline-none disabled:opacity-60"
                    >
                      <option value="morning">Morning Shift</option>
                      <option value="evening">Evening Shift</option>
                      <option value="night">Night Shift</option>
                      <option value="other">Other Shift</option>
                    </select>
                    <ChevronDown
                      size={15}
                      className="shrink-0 text-indigo-600"
                    />
                  </label>
                </div>

                {editingDelivery && (
                  <p className="rounded-xl border border-amber-200/80 bg-amber-50/90 px-3 py-2 text-[11px] leading-5 text-amber-900">
                    Date and shift are locked while editing because the
                    delivery record is keyed by customer, date, and shift.
                  </p>
                )}

                {formError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800"
                  >
                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Products */}
                {productsLoading ? (
                  <div className="flex items-center justify-center gap-2 py-10 text-xs font-bold text-[#20223A]">
                    <LoaderCircle
                      size={18}
                      className="animate-spin text-indigo-600"
                    />
                    <span>{amritStaticT("Loading assigned products...")}</span>
                  </div>
                ) : items.length === 0 ? (
                  <div className="rounded-2xl border border-amber-200/80 bg-amber-50 p-3.5 text-xs text-amber-900">
                    No products are assigned to this customer. Assign products
                    and rates first.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {[
                      {
                        title: "Returnable Jar Products",
                        rows: items.filter((item) => item.isReturnableJar),
                      },
                      {
                        title: "Other Assigned Products",
                        rows: items.filter((item) => !item.isReturnableJar),
                      },
                    ]
                      .filter((group) => group.rows.length > 0)
                      .map((group, index) => (
                        <ProductGroup
                          key={group.title}
                          title={group.title}
                          items={group.rows}
                          dueJarsByProduct={dueJarsByProduct}
                          updateItem={updateItem}
                          adjustItem={adjustItem}
                          defaultOpen={index === 0}
                        />
                      ))}
                  </div>
                )}

                {/* Notes */}
                <label className="block text-xs font-bold text-[#20223A]">{amritStaticT("Delivery Notes")}<textarea
                    rows={2}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    className="mt-1.5 w-full resize-y rounded-xl border border-[#E6E4DD] bg-white px-3 py-2.5 text-xs font-normal text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                    placeholder="Optional delivery remarks..."
                  />
                </label>
              </div>

              {/* Modal actions */}
              <div className="grid shrink-0 grid-cols-2 gap-2.5 border-t border-[#F1EFEA] bg-white p-3.5 sm:px-5">
                <button
                  type="button"
                  onClick={resetQuantities}
                  disabled={saving || productsLoading || items.length === 0}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs font-bold text-[#20223A] transition hover:bg-slate-100 disabled:opacity-40"
                >
                  <RotateCcw size={13} />
                  <span>Reset Zero</span>
                </button>

                <button
                  type="submit"
                  disabled={saving || productsLoading || items.length === 0}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {saving && (
                    <LoaderCircle size={15} className="animate-spin" />
                  )}
                  <span>
                    {saving
                      ? amritStaticT("Saving...")
                      : editingDelivery
                        ? amritStaticT("Update Delivery")
                        : amritStaticT("Save Delivery")}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

function SummaryCard({ label, value, icon, tone = "indigo" }) {
  const tones = {
    indigo: "bg-indigo-50 text-indigo-700 ring-indigo-100",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    amber: "bg-amber-50 text-amber-800 ring-amber-100",
  };

  return (
    <div className="min-w-0 rounded-2xl border border-[#E6E4DD] bg-white p-3 shadow-[0_6px_20px_rgba(32,34,58,0.035)] sm:p-4">
      <div className="flex items-center justify-between gap-1.5">
        <span className="truncate text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {label}
        </span>
        <span
          className={`flex size-7 shrink-0 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}
        >
          {icon}
        </span>
      </div>
      <p className="mt-1.5 truncate text-sm sm:text-xl font-extrabold text-[#20223A] tabular-nums">
        {value}
      </p>
    </div>
  );
}

function ProductGroup({
  title,
  items,
  dueJarsByProduct,
  updateItem,
  adjustItem,
  defaultOpen = true,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white shadow-2xs">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between bg-[#FAF9F5] px-3.5 py-2.5 text-left text-xs font-extrabold text-[#20223A] transition hover:bg-indigo-50/50"
      >
        <span>{title}</span>
        {open ? (
          <ChevronUp size={16} className="text-indigo-600" />
        ) : (
          <ChevronDown size={16} className="text-indigo-600" />
        )}
      </button>

      {open && (
        <div className="space-y-2.5 p-3">
          {items.map((item) => {
            const previousDue = item.isReturnableJar
              ? dueJarsByProduct?.get(item.productId) || 0
              : 0;

            return (
              <article
                key={item.productId}
                className="rounded-xl border border-[#ECEAE2] bg-[#FAF9F5]/60 p-3"
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h4 className="truncate text-xs font-extrabold text-[#20223A]">
                        {item.productName}
                      </h4>
                      {item.isReturnableJar && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold tabular-nums ${
                            previousDue > 0
                              ? "border border-amber-200 bg-amber-50 text-amber-800"
                              : "border border-slate-200 bg-white text-slate-500"
                          }`}
                        >{amritStaticT("Due:") + " "}{previousDue}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[10px] font-medium text-slate-500">{amritStaticT("Rate:") + " "}{currency(item.unitPrice)} / unit
                    </p>
                  </div>

                  <span className="shrink-0 rounded-full border border-indigo-200/70 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-800 tabular-nums">
                    {currency(item.quantity * item.unitPrice)}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <QuantityStepper
                    label="Delivered"
                    value={item.quantity}
                    onDecrease={() => adjustItem(item.productId, "quantity", -1)}
                    onIncrease={() => adjustItem(item.productId, "quantity", 1)}
                    onChange={(value) =>
                      updateItem(item.productId, "quantity", value)
                    }
                  />

                  <QuantityStepper
                    label="Received"
                    value={item.returned}
                    onDecrease={() => adjustItem(item.productId, "returned", -1)}
                    onIncrease={() => adjustItem(item.productId, "returned", 1)}
                    onChange={(value) =>
                      updateItem(item.productId, "returned", value)
                    }
                  />
                </div>
              </article>
            );
          })}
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
      <span className="truncate text-[11px] font-bold text-[#20223A]">
        {label}
      </span>

      <button
        type="button"
        onClick={onDecrease}
        aria-label={`Decrease ${label}`}
        className="flex h-8 items-center justify-center rounded-lg border border-[#E6E4DD] bg-white text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 active:scale-90"
      >
        <Minus size={14} />
      </button>

      <input
        type="number"
        min="0"
        step="1"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-8 w-full rounded-lg border border-[#E6E4DD] bg-white text-center text-xs font-extrabold text-[#20223A] tabular-nums outline-none focus:border-indigo-500"
      />

      <button
        type="button"
        onClick={onIncrease}
        aria-label={`Increase ${label}`}
        className="flex h-8 items-center justify-center rounded-lg bg-indigo-600 text-white transition hover:bg-indigo-700 active:scale-90"
      >
        <Plus size={14} />
      </button>
    </div>
  );
}
