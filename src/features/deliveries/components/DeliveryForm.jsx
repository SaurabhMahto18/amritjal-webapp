import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  Info,
  Minus,
  Package,
  Plus,
  ReceiptText,
  RefreshCw,
  Save,
  Trash2,
  Truck,
  UserRound,
  X,
} from "lucide-react";

import deliveryService from "../services/deliveryService";

/* ---------------------------------
   Helpers
--------------------------------- */

const today = () => {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

const getInitialForm = (initialData = {}) => ({
  customer_id: initialData.customer_id || initialData.customerId || "",
  delivery_date: initialData.delivery_date || initialData.date || today(),
  delivery_shift: initialData.delivery_shift || initialData.shift || "morning",
  booking_time:
    initialData.booking_time ||
    initialData.bookingTime ||
    initialData.time ||
    "",
  delivered_by: initialData.delivered_by || initialData.deliveredBy || "",
  notes: initialData.notes || "",
});

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

const inputClass =
  "h-10 sm:h-11 w-full rounded-xl border border-[#E6E3DC] bg-white px-3 text-xs sm:text-sm font-medium text-[#20223A] outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400";

function createProductRow(plan, product, existingItem = null) {
  return {
    rowId: existingItem?.id || `${product.id}-${Date.now()}-${Math.random()}`,
    productId: product.id,
    productName: product.name,
    unit: product.unit || "unit",
    isReturnableJar: Boolean(product.is_returnable_jar),
    quantity: String(
      existingItem?.quantity ??
        existingItem?.quantity_delivered ??
        (Number(plan.default_quantity) > 0 ? plan.default_quantity : 1)
    ),
    returned: String(
      existingItem?.returned ?? existingItem?.quantity_returned ?? 0
    ),
    unitPrice: String(
      existingItem?.unitPrice ??
        existingItem?.unit_price ??
        plan.unit_price ??
        product.sale_price ??
        0
    ),
    notes: existingItem?.notes || "",
  };
}

/* ---------------------------------
   Component
--------------------------------- */

export default function DeliveryForm({
  customers = [],
  employees = [],
  initialData = {},
  onSubmit,
  onCancel,
  submitLabel = "Save Delivery",
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [form, setForm] = useState(() => getInitialForm(initialData));

  const [assignedProducts, setAssignedProducts] = useState([]);
  const [productRows, setProductRows] = useState([]);

  const [loadingProducts, setLoadingProducts] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [productError, setProductError] = useState("");

  const isEditing = Boolean(initialData?.id);

  /* ---------------------------------
     Selected records
  --------------------------------- */

  const selectedCustomer = useMemo(
    () => customers.find((customer) => customer.id === form.customer_id),
    [customers, form.customer_id]
  );

  const selectedEmployee = useMemo(
    () => employees.find((employee) => employee.id === form.delivered_by),
    [employees, form.delivered_by]
  );

  const selectedProductIds = useMemo(
    () => new Set(productRows.map((row) => row.productId)),
    [productRows]
  );

  const availableProducts = useMemo(
    () =>
      assignedProducts.filter((item) => !selectedProductIds.has(item.productId)),
    [assignedProducts, selectedProductIds]
  );

  const validRows = useMemo(
    () =>
      productRows.filter((row) => row.productId && Number(row.quantity) > 0),
    [productRows]
  );

  /* ---------------------------------
     Calculations
  --------------------------------- */

  const totalAmount = useMemo(
    () =>
      validRows.reduce(
        (sum, row) =>
          sum + Number(row.quantity || 0) * Number(row.unitPrice || 0),
        0
      ),
    [validRows]
  );

  const totalDelivered = useMemo(
    () =>
      validRows
        .filter((row) => row.isReturnableJar)
        .reduce((sum, row) => sum + Number(row.quantity || 0), 0),
    [validRows]
  );

  const totalReturned = useMemo(
    () =>
      validRows
        .filter((row) => row.isReturnableJar)
        .reduce((sum, row) => sum + Number(row.returned || 0), 0),
    [validRows]
  );

  /* ---------------------------------
     Load customer assigned products
  --------------------------------- */

  useEffect(() => {
    let active = true;

    async function load() {
      if (!form.customer_id) {
        setAssignedProducts([]);
        setProductRows([]);
        setLoadingProducts(false);
        return;
      }

      setLoadingProducts(true);
      setProductError("");

      try {
        const [plans, products] = await Promise.all([
          deliveryService.getCustomerRatePlans(
            form.customer_id,
            form.delivery_date
          ),
          deliveryService.getProducts(),
        ]);

        if (!active) return;

        const productMap = new Map(
          products.map((product) => [product.id, product])
        );

        const mapped = plans
          .map((plan) => {
            const product = productMap.get(plan.product_id);
            if (!product) return null;

            return {
              planId: plan.id,
              productId: product.id,
              productName: product.name,
              sku: product.sku || "",
              unit: product.unit || "unit",
              salePrice: Number(product.sale_price || 0),
              unitPrice: Number(plan.unit_price || 0),
              defaultQuantity: Number(plan.default_quantity ?? 1),
              isReturnableJar: Boolean(product.is_returnable_jar),
            };
          })
          .filter(Boolean);

        const mappedById = new Map(
          mapped.map((product) => [product.productId, product])
        );

        const existingItems =
          isEditing && Array.isArray(initialData?.items)
            ? initialData.items
            : [];

        for (const item of existingItems) {
          const productId = item.productId || item.product_id;
          if (!productId || mappedById.has(productId)) continue;

          const product = productMap.get(productId);
          if (!product) continue;

          const fallbackProduct = {
            planId: null,
            productId: product.id,
            productName: product.name,
            sku: product.sku || "",
            unit: product.unit || "unit",
            salePrice: Number(product.sale_price || 0),
            unitPrice: Number(
              item.unitPrice ?? item.unit_price ?? product.sale_price ?? 0
            ),
            defaultQuantity: 1,
            isReturnableJar: Boolean(product.is_returnable_jar),
          };

          mapped.push(fallbackProduct);
          mappedById.set(productId, fallbackProduct);
        }

        setAssignedProducts(mapped);

        if (isEditing) {
          const restoredRows = existingItems
            .map((item) => {
              const productId = item.productId || item.product_id;
              const product = mappedById.get(productId);
              if (!product) return null;

              return createProductRow(
                {
                  default_quantity: product.defaultQuantity,
                  unit_price: product.unitPrice,
                },
                {
                  id: product.productId,
                  name: product.productName,
                  unit: product.unit,
                  is_returnable_jar: product.isReturnableJar,
                },
                item
              );
            })
            .filter(Boolean);

          setProductRows(restoredRows);
        } else {
          setProductRows((previous) => {
            if (!previous.length) return [];

            return previous
              .map((row) => {
                const updated = mappedById.get(row.productId);
                if (!updated) return null;

                return {
                  ...row,
                  productName: updated.productName,
                  unit: updated.unit,
                  isReturnableJar: updated.isReturnableJar,
                };
              })
              .filter(Boolean);
          });
        }
      } catch (err) {
        if (active) {
          setProductError(err?.message || "Unable to load assigned products.");
        }
      } finally {
        if (active) setLoadingProducts(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [form.customer_id, form.delivery_date, initialData?.id]);

  /* ---------------------------------
     Reset when editing another delivery
  --------------------------------- */

  useEffect(() => {
    setForm(getInitialForm(initialData));
    setProductRows([]);
    setAssignedProducts([]);
    setError("");
    setProductError("");
  }, [
    initialData?.id,
    initialData?.customer_id,
    initialData?.customerId,
    initialData?.delivery_date,
    initialData?.date,
    initialData?.booking_time,
    initialData?.bookingTime,
    initialData?.delivery_shift,
    initialData?.shift,
    initialData?.delivered_by,
    initialData?.deliveredBy,
    initialData?.notes,
  ]);

  /* ---------------------------------
     Form & Product Handlers
  --------------------------------- */

  function handleFormChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function handleCustomerChange(event) {
    const customerId = event.target.value;
    setForm((previous) => ({ ...previous, customer_id: customerId }));
    setProductRows([]);
    setAssignedProducts([]);
    setProductError("");
    setError("");
  }

  function addProductRow() {
    if (availableProducts.length === 0) return;

    const product = availableProducts[0];
    setProductRows((previous) => [
      ...previous,
      createProductRow(
        {
          default_quantity: product.defaultQuantity,
          unit_price: product.unitPrice,
        },
        {
          id: product.productId,
          name: product.productName,
          unit: product.unit,
          is_returnable_jar: product.isReturnableJar,
        }
      ),
    ]);
  }

  function updateProductRow(rowId, field, value) {
    setProductRows((previous) =>
      previous.map((row) =>
        row.rowId === rowId ? { ...row, [field]: value } : row
      )
    );
  }

  function stepRowValue(rowId, field, delta, min = 0, max = Infinity) {
    setProductRows((previous) =>
      previous.map((row) => {
        if (row.rowId !== rowId) return row;
        const current = Math.floor(Number(row[field]) || 0);
        const next = Math.min(max, Math.max(min, current + delta));
        const updates = { [field]: String(next) };
        if (field === "quantity" && Number(row.returned || 0) > next) {
          updates.returned = String(next);
        }
        return { ...row, ...updates };
      })
    );
  }

  function changeProduct(rowId, productId) {
    const product = assignedProducts.find(
      (item) => item.productId === productId
    );
    if (!product) return;

    setProductRows((previous) =>
      previous.map((row) =>
        row.rowId === rowId
          ? {
              ...row,
              productId: product.productId,
              productName: product.productName,
              unit: product.unit,
              isReturnableJar: product.isReturnableJar,
              quantity: String(
                product.defaultQuantity > 0 ? product.defaultQuantity : 1
              ),
              returned: "0",
              unitPrice: String(product.unitPrice),
              notes: "",
            }
          : row
      )
    );
  }

  function removeProductRow(rowId) {
    setProductRows((previous) => previous.filter((row) => row.rowId !== rowId));
  }

  /* ---------------------------------
     Validation & Submit
  --------------------------------- */

  function validateRows() {
    if (productRows.length === 0) {
      return "Please add at least one assigned product.";
    }

    for (const row of productRows) {
      const product = assignedProducts.find(
        (item) => item.productId === row.productId
      );

      if (!product) {
        return "A selected product is not assigned to this customer.";
      }

      const quantity = Number(row.quantity);
      const returned = Number(row.returned);
      const rate = Number(row.unitPrice);

      if (row.quantity === "" || !Number.isFinite(quantity) || quantity <= 0) {
        return `Enter a valid delivered quantity for ${row.productName}.`;
      }

      if (product.isReturnableJar && !Number.isInteger(quantity)) {
        return `Jar quantity for ${row.productName} must be a whole number.`;
      }

      if (
        row.returned === "" ||
        !Number.isFinite(returned) ||
        returned < 0 ||
        returned > quantity
      ) {
        return `Returned quantity for ${row.productName} must be between 0 and delivered quantity.`;
      }

      if (product.isReturnableJar && !Number.isInteger(returned)) {
        return `Returned jar quantity for ${row.productName} must be a whole number.`;
      }

      if (!Number.isFinite(rate) || rate < 0 || row.unitPrice === "") {
        return `Enter a valid rate for ${row.productName}.`;
      }
    }

    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!form.customer_id) {
      setError("Please select a customer.");
      return;
    }

    if (!form.delivery_date) {
      setError("Please select a delivery date.");
      return;
    }

    if (!assignedProducts.length) {
      setError(
        "This customer has no assigned products for the selected date. Assign products from the customer profile first."
      );
      return;
    }

    const validationError = validateRows();
    if (validationError) {
      setError(validationError);
      return;
    }

    if (form.delivered_by && !selectedEmployee) {
      setError("Please select an available employee.");
      return;
    }

    if (typeof onSubmit !== "function") {
      setError("Delivery submission is not configured.");
      return;
    }

    const items = productRows.map((row) => ({
      productId: row.productId,
      quantity: Number(row.quantity),
      returned: row.isReturnableJar ? Number(row.returned) : 0,
      unitPrice: Number(row.unitPrice),
      notes: row.notes || null,
    }));

    const employeeName =
      selectedEmployee?.full_name || selectedEmployee?.name || "";

    try {
      setSaving(true);

      await onSubmit({
        id: initialData?.id || null,
        customerId: form.customer_id,
        date: form.delivery_date,
        shift: form.delivery_shift,
        bookingTime: form.booking_time || null,
        deliveredBy: form.delivered_by || null,
        deliveryPerson: employeeName,
        notes: form.notes.trim(),
        items,
        customer_id: form.customer_id,
        delivery_date: form.delivery_date,
        delivery_shift: form.delivery_shift,
        booking_time: form.booking_time || null,
        delivered_by: form.delivered_by || null,
      });
    } catch (err) {
      setError(err?.message || "Unable to save delivery.");
    } finally {
      setSaving(false);
    }
  }

  const submitDisabled =
    saving ||
    loadingProducts ||
    customers.length === 0 ||
    productRows.length === 0;

  /* ---------------------------------
     UI
  --------------------------------- */

  return (
    <form data-aj-mobile-form="delivery"
      onSubmit={handleSubmit}
      className="space-y-3.5 pb-24 sm:space-y-5 sm:pb-0"
    >
      <div className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs">
        {/* Compact Executive Header */}
        <div className="bg-[#20223A] px-3.5 py-3.5 text-white sm:px-6 sm:py-5">
          <div className="flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="mb-1.5 hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-indigo-200 sm:inline-flex">
                <Truck size={13} />
                DELIVERY ENTRY
              </div>
              <h2 className="truncate text-base font-extrabold tracking-tight sm:text-2xl">
                {isEditing ? amritStaticT("Edit Delivery") : amritStaticT("New Delivery")}
              </h2>
              <p className="mt-0.5 hidden text-xs text-slate-300 sm:block">
                Select customer, shift, jar quantities, and returns.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-2.5 py-1.5 sm:px-3.5 sm:py-2.5">
              <div className="rounded-lg bg-[#4F46E5] p-1.5 text-white">
                <CalendarDays size={15} />
              </div>
              <div>
                <p className="text-[10px] font-medium text-indigo-200">{amritStaticT("Date")}</p>
                <p className="text-xs font-bold tabular-nums text-white sm:text-sm">
                  {form.delivery_date || today()}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Form Body */}
        <div className="space-y-4 p-3 sm:space-y-6 sm:p-6">
          {/* Error Alert */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 sm:p-3.5 sm:text-sm"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-bold">Unable to continue</p>
                <p className="mt-0.5">{error}</p>
              </div>
            </div>
          )}

          {/* Section 1: Customer & Schedule */}
          <section className="rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/60 p-3 sm:p-4">
            <div className="mb-3 flex items-center gap-2.5 sm:mb-4">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5] sm:size-9">
                <ClipboardList size={17} />
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#20223A] sm:text-sm">{amritStaticT("1. Customer & Delivery Schedule")}</h3>
                <p className="text-[11px] text-slate-500">
                  Payer, date, shift, and assigned staff
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              {/* Customer */}
              <div className="col-span-2">
                <label
                  htmlFor="delivery-customer"
                  className="mb-1 block text-xs font-bold text-[#20223A]"
                >{amritStaticT("Customer") + " "}<span className="text-red-500">*</span>
                </label>

                <select
                  id="delivery-customer"
                  name="customer_id"
                  required
                  value={form.customer_id}
                  onChange={handleCustomerChange}
                  className={inputClass}
                >
                  <option value="">Choose a customer</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                      {customer.phone ? ` — ${customer.phone}` : ""}
                    </option>
                  ))}
                </select>

                {selectedCustomer && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3 py-1.5 text-[11px] font-medium text-[#20223A] sm:text-xs">
                    <CheckCircle2 size={14} className="text-[#4F46E5]" />
                    <span className="font-bold">{selectedCustomer.name}</span>
                    {selectedCustomer.phone && (
                      <span className="text-slate-600">
                        · {selectedCustomer.phone}
                      </span>
                    )}
                    {selectedCustomer.area && (
                      <span className="text-slate-500">
                        · {selectedCustomer.area}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Date */}
              <div>
                <label
                  htmlFor="delivery-date"
                  className="mb-1 block text-xs font-bold text-[#20223A]"
                >{amritStaticT("Delivery Date") + " "}<span className="text-red-500">*</span>
                </label>
                <input
                  id="delivery-date"
                  name="delivery_date"
                  type="date"
                  required
                  value={form.delivery_date}
                  onChange={handleFormChange}
                  className={inputClass}
                />
              </div>

              {/* Shift */}
              <div>
                <label
                  htmlFor="delivery-shift"
                  className="mb-1 block text-xs font-bold text-[#20223A]"
                >{amritStaticT("Shift") + " "}<span className="text-red-500">*</span>
                </label>
                <select
                  id="delivery-shift"
                  name="delivery_shift"
                  value={form.delivery_shift}
                  onChange={handleFormChange}
                  className={inputClass}
                >
                  <option value="morning">{amritStaticT("Morning")}</option>
                  <option value="afternoon">Afternoon</option>
                  <option value="evening">{amritStaticT("Evening")}</option>
                  <option value="night">Night</option>
                </select>
              </div>

              {/* Booking Time */}
              <div>
                <label
                  htmlFor="delivery-booking-time"
                  className="mb-1 block text-xs font-bold text-[#20223A]"
                >{amritStaticT("Time") + " "}<span className="font-normal text-slate-400">(Opt)</span>
                </label>
                <input
                  id="delivery-booking-time"
                  name="booking_time"
                  type="time"
                  value={form.booking_time}
                  onChange={handleFormChange}
                  className={inputClass}
                />
              </div>

              {/* Employee */}
              <div>
                <label
                  htmlFor="delivery-employee"
                  className="mb-1 block text-xs font-bold text-[#20223A]"
                >{amritStaticT("Staff") + " "}<span className="font-normal text-slate-400">(Opt)</span>
                </label>
                <select
                  id="delivery-employee"
                  name="delivered_by"
                  value={form.delivered_by}
                  onChange={handleFormChange}
                  className={inputClass}
                >
                  <option value="">Assign staff</option>
                  {employees
                    .filter(
                      (employee) =>
                        employee.active !== false &&
                        employee.status !== "inactive"
                    )
                    .map((employee) => (
                      <option key={employee.id} value={employee.id}>
                        {employee.full_name || employee.name || "Employee"}
                        {employee.job_title
                          ? ` — ${employee.job_title}`
                          : employee.role
                          ? ` — ${employee.role}`
                          : ""}
                      </option>
                    ))}
                </select>
              </div>
            </div>
          </section>

          {/* Section 2: Delivery Products */}
          <section>
            <div className="mb-3 flex items-center justify-between gap-2 sm:mb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5] sm:size-9">
                  <Package size={17} />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#20223A] sm:text-sm">{amritStaticT("2. Delivery Products")}</h3>
                  <p className="text-[11px] text-slate-500">
                    Assigned rate plans & jar returns
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={addProductRow}
                disabled={loadingProducts || availableProducts.length === 0}
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#20223A] px-3 text-xs font-bold text-white shadow-2xs transition hover:bg-[#4F46E5] disabled:cursor-not-allowed disabled:opacity-40 sm:h-10 sm:px-4 sm:text-sm"
              >
                <Plus size={15} />
                <span>{amritStaticT("Add Product")}</span>
              </button>
            </div>

            {loadingProducts && (
              <div className="flex items-center gap-2.5 rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5] p-4 text-xs font-medium text-slate-600 sm:text-sm">
                <RefreshCw size={16} className="animate-spin text-[#4F46E5]" />{amritStaticT("Loading customer assigned products...")}</div>
            )}

            {productError && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700 sm:text-sm">
                {productError}
              </div>
            )}

            {!loadingProducts &&
              form.customer_id &&
              assignedProducts.length === 0 &&
              !productError && (
                <div className="rounded-2xl border border-dashed border-amber-300 bg-amber-50/70 p-5 text-center">
                  <Package size={26} className="mx-auto mb-2 text-amber-600" />
                  <p className="text-sm font-bold text-amber-900">
                    No products assigned
                  </p>
                  <p className="mt-1 text-xs text-amber-700">
                    Assign products from this customer's profile before creating
                    a delivery.
                  </p>
                </div>
              )}

            {!form.customer_id && (
              <div className="rounded-2xl border border-dashed border-[#E6E3DC] bg-[#FAF9F5]/80 p-6 text-center">
                <UserRound size={26} className="mx-auto mb-2 text-slate-400" />
                <p className="text-sm font-bold text-[#20223A]">{amritStaticT("Select a customer first")}</p>
                <p className="mt-1 text-xs text-slate-500">
                  Assigned products and rates will load automatically.
                </p>
              </div>
            )}

            {/* Product Rows */}
            <div className="space-y-3">
              {productRows.map((row, index) => {
                const rowAmount =
                  Math.max(0, Number(row.quantity) || 0) *
                  Math.max(0, Number(row.unitPrice) || 0);

                return (
                  <div
                    key={row.rowId}
                    className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs transition hover:border-indigo-200"
                  >
                    {/* Product Card Header */}
                    <div className="flex items-center justify-between border-b border-[#E6E3DC] bg-[#FAF9F5] px-3 py-2.5 sm:px-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#4F46E5] text-xs font-extrabold text-white">
                          {index + 1}
                        </span>
                        <span className="text-xs font-bold text-[#20223A] sm:text-sm">
                          Item #{index + 1}
                        </span>
                        {row.isReturnableJar && (
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-[#4F46E5] ring-1 ring-indigo-200/70">{amritStaticT("Returnable Jar")}</span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => removeProductRow(row.rowId)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                      >
                        <Trash2 size={14} />
                        <span>{amritStaticT("Remove")}</span>
                      </button>
                    </div>

                    {/* Product Card Body */}
                    <div className="space-y-3 p-3 sm:p-4">
                      <div>
                        <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">{amritStaticT("Product")}</label>
                        <select
                          value={row.productId}
                          onChange={(event) =>
                            changeProduct(row.rowId, event.target.value)
                          }
                          className={inputClass}
                          required
                        >
                          {assignedProducts.map((product) => {
                            const usedByAnotherRow = productRows.some(
                              (other) =>
                                other.productId === product.productId &&
                                other.rowId !== row.rowId
                            );
                            return (
                              <option
                                key={product.productId}
                                value={product.productId}
                                disabled={usedByAnotherRow}
                              >
                                {product.productName}
                                {product.sku ? ` (${product.sku})` : ""}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      {/* Compact 2x2 Mobile / 4-col Desktop Inputs */}
                      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
                        {/* Delivered Qty with +/- Steppers */}
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-[#20223A]">{amritStaticT("Delivered Qty") + " "}<span className="text-red-500">*</span>
                          </label>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={amritStaticT("Decrease delivered quantity")}
                              onClick={() =>
                                stepRowValue(row.rowId, "quantity", -1, 1)
                              }
                              className="flex h-10 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] text-[#20223A] transition hover:bg-indigo-50 hover:text-[#4F46E5] active:scale-95 sm:h-11"
                            >
                              <Minus size={14} />
                            </button>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              inputMode="numeric"
                              value={row.quantity}
                              onChange={(event) =>
                                updateProductRow(
                                  row.rowId,
                                  "quantity",
                                  event.target.value
                                )
                              }
                              className={`${inputClass} px-1 text-center font-extrabold tabular-nums`}
                              required
                            />
                            <button
                              type="button"
                              aria-label={amritStaticT("Increase delivered quantity")}
                              onClick={() =>
                                stepRowValue(row.rowId, "quantity", 1, 1)
                              }
                              className="flex h-10 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] text-[#20223A] transition hover:bg-indigo-50 hover:text-[#4F46E5] active:scale-95 sm:h-11"
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        </div>

                        {/* Returned Qty with +/- Steppers */}
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-[#20223A]">{amritStaticT("Returned Jars")}</label>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={!row.isReturnableJar}
                              aria-label={amritStaticT("Decrease returned quantity")}
                              onClick={() =>
                                stepRowValue(
                                  row.rowId,
                                  "returned",
                                  -1,
                                  0,
                                  Math.max(0, Number(row.quantity) || 0)
                                )
                              }
                              className="flex h-10 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] text-[#20223A] transition hover:bg-indigo-50 hover:text-[#4F46E5] active:scale-95 disabled:opacity-40 sm:h-11"
                            >
                              <Minus size={14} />
                            </button>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              inputMode="numeric"
                              value={row.returned}
                              onChange={(event) =>
                                updateProductRow(
                                  row.rowId,
                                  "returned",
                                  event.target.value
                                )
                              }
                              className={`${inputClass} px-1 text-center font-extrabold tabular-nums`}
                              disabled={!row.isReturnableJar}
                            />
                            <button
                              type="button"
                              disabled={!row.isReturnableJar}
                              aria-label={amritStaticT("Increase returned quantity")}
                              onClick={() =>
                                stepRowValue(
                                  row.rowId,
                                  "returned",
                                  1,
                                  0,
                                  Math.max(0, Number(row.quantity) || 0)
                                )
                              }
                              className="flex h-10 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] text-[#20223A] transition hover:bg-indigo-50 hover:text-[#4F46E5] active:scale-95 disabled:opacity-40 sm:h-11"
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        </div>

                        {/* Rate */}
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-[#20223A]">{amritStaticT("Rate (₹)") + " "}<span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            inputMode="decimal"
                            value={row.unitPrice}
                            onChange={(event) =>
                              updateProductRow(
                                row.rowId,
                                "unitPrice",
                                event.target.value
                              )
                            }
                            className={`${inputClass} font-bold tabular-nums`}
                            required
                          />
                        </div>

                        {/* Line Total */}
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-[#20223A]">{amritStaticT("Item Total")}</label>
                          <div className="flex h-10 items-center rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 sm:h-11">
                            <span className="truncate text-sm font-extrabold tabular-nums text-emerald-700 sm:text-base">
                              {currency.format(rowAmount)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {productRows.length > 0 && availableProducts.length > 0 && (
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  {productRows.length}{" " + amritStaticT("item")}{productRows.length === 1 ? "" : "s"} added
                </span>
                <button
                  type="button"
                  onClick={addProductRow}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[#4F46E5] transition hover:bg-indigo-50 sm:text-sm"
                >
                  <Plus size={15} />{amritStaticT("Add another product")}</button>
              </div>
            )}

            {assignedProducts.length > 0 &&
              productRows.length === 0 &&
              !loadingProducts && (
                <button
                  type="button"
                  onClick={addProductRow}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#4F46E5]/50 bg-indigo-50/50 px-4 py-3.5 text-xs font-bold text-[#4F46E5] transition hover:bg-indigo-50 sm:text-sm"
                >
                  <Plus size={16} />{amritStaticT("Add your first product")}</button>
              )}
          </section>

          {/* Section 3: Compact Summary */}
          <section className="space-y-2.5">
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <div className="rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] p-2.5 sm:rounded-2xl sm:p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 sm:text-xs">
                  Items
                </p>
                <p className="mt-0.5 text-base font-extrabold tabular-nums text-[#20223A] sm:mt-1.5 sm:text-xl">
                  {productRows.length}
                </p>
              </div>

              <div className="rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] p-2.5 sm:rounded-2xl sm:p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 sm:text-xs">
                  Del. Jars
                </p>
                <p className="mt-0.5 text-base font-extrabold tabular-nums text-[#4F46E5] sm:mt-1.5 sm:text-xl">
                  {totalDelivered}
                </p>
              </div>

              <div className="rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] p-2.5 sm:rounded-2xl sm:p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 sm:text-xs">
                  Rec. Jars
                </p>
                <p className="mt-0.5 text-base font-extrabold tabular-nums text-amber-600 sm:mt-1.5 sm:text-xl">
                  {totalReturned}
                </p>
              </div>
            </div>

            {/* Total Amount Card */}
            <div className="flex items-center justify-between rounded-2xl bg-[#20223A] p-3.5 text-white shadow-sm sm:p-5">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-indigo-200">
                  <IndianRupee size={14} />
                  <span>Total Delivery Amount</span>
                </div>
                <p className="mt-1 text-2xl font-extrabold tabular-nums tracking-tight text-emerald-400 sm:text-3xl">
                  {currency.format(totalAmount)}
                </p>
              </div>

              <div className="hidden h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-indigo-200 sm:flex">
                <ReceiptText size={24} />
              </div>
            </div>
          </section>

          {/* Notes */}
          <section>
            <label
              htmlFor="delivery-notes"
              className="mb-1 block text-xs font-bold text-[#20223A]"
            >{amritStaticT("Delivery Notes")}{" "}
              <span className="font-normal text-slate-400">{amritStaticT("(Optional)")}</span>
            </label>
            <textarea
              id="delivery-notes"
              name="notes"
              rows={2}
              maxLength={1000}
              value={form.notes}
              onChange={handleFormChange}
              className="w-full resize-y rounded-xl border border-[#E6E3DC] bg-white px-3 py-2 text-xs text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 sm:text-sm"
              placeholder="Add special delivery instructions..."
            />
          </section>

          {/* Helper Note */}
          <div className="flex items-start gap-2 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 text-[11px] leading-relaxed text-slate-600 sm:text-xs">
            <Info size={16} className="mt-0.5 shrink-0 text-[#4F46E5]" />
            <p>
              Rates are loaded from the customer's rate plan. Editing a rate
              here applies only to this delivery.
            </p>
          </div>

          {/* Desktop Footer Buttons */}
          <div className="hidden items-center justify-end gap-3 border-t border-[#E6E3DC] pt-4 sm:flex">
            <button
              type="button"
              onClick={onCancel}
              disabled={saving}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#E6E3DC] bg-white px-5 text-sm font-semibold text-[#20223A] transition hover:bg-[#FAF9F5] disabled:opacity-50"
            >
              <X size={16} />{amritStaticT("Cancel")}</button>

            <button
              type="submit"
              disabled={submitDisabled}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <RefreshCw size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              {saving ? amritStaticT("Saving Delivery...") : submitLabel}
            </button>
          </div>
        </div>
      </div>

      {/* Fixed Mobile Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t border-[#E6E3DC] bg-white/95 px-3 pt-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] shadow-[0_-6px_20px_rgba(32,34,58,0.08)] backdrop-blur-md sm:hidden">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-white px-3 text-xs font-semibold text-[#20223A] transition hover:bg-[#FAF9F5] disabled:opacity-50"
        >
          <X size={15} />{amritStaticT("Cancel")}</button>

        <button
          type="submit"
          disabled={submitDisabled}
          className="inline-flex h-11 flex-[1.6] items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? (
            <RefreshCw size={15} className="animate-spin" />
          ) : (
            <Save size={15} />
          )}
          <span>{saving ? amritStaticT("Saving...") : submitLabel}</span>
        </button>
      </div>
    </form>
  );
}
