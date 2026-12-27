import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  Check,
  Clock3,
  LoaderCircle,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Trash2,
  UserRound,
} from "lucide-react";

import deliveryService from "../../deliveries/services/deliveryService";

const today = () => {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const QUICK_QTY = [5, 10, 20, 50];

function normalizeEmployee(employee) {
  return {
    id: employee.id,
    name:
      employee.name ||
      employee.full_name ||
      employee.employee_name ||
      employee.fullName ||
      "",
    phone: employee.phone || "",
    role: employee.role || employee.job_title || "",
    status: employee.status || "active",
  };
}

function createRow(product, eventRate = null, existingItem = null) {
  const defaultRate =
    existingItem?.unitPrice !== undefined ||
    existingItem?.unit_price !== undefined
      ? Number(existingItem.unitPrice ?? existingItem.unit_price ?? 0)
      : product.isReturnableJar && Number(eventRate) > 0
      ? Number(eventRate)
      : Number(product.unitPrice ?? product.salePrice ?? 0);

  return {
    productId: product.productId,
    productName: product.productName,
    unit: product.unit || "unit",
    isReturnableJar: Boolean(product.isReturnableJar),
    quantity: Math.max(
      1,
      Number(existingItem?.quantity ?? existingItem?.quantity_delivered ?? 1)
    ),
    returned: Math.max(
      0,
      Number(existingItem?.returned ?? existingItem?.quantity_returned ?? 0)
    ),
    unitPrice: defaultRate,
  };
}

function getShiftFromTime(time) {
  if (!time) return "evening";
  const hour = Number(time.split(":")[0]);
  if (hour < 12) return "morning";
  if (hour < 16) return "afternoon";
  if (hour < 21) return "evening";
  return "night";
}

export default function EventBookingForm({
  event,
  customers = [],
  employees = [],
  initialData = null,
  onSubmit,
  onCancel,
  submitLabel,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const customerId = event?.customerId || event?.customer_id || "";
  const eventDate = event?.startOn || event?.start_on || today();
  const eventRate = event?.ratePerJar ?? event?.rate_per_jar ?? null;
  const isEditing = Boolean(initialData?.id);

  const [employeeId, setEmployeeId] = useState(
    initialData?.deliveredBy || initialData?.delivered_by || ""
  );
  const [date, setDate] = useState(
    initialData?.date || initialData?.delivery_date || eventDate
  );
  const [time, setTime] = useState(
    initialData?.bookingTime || initialData?.booking_time || ""
  );

  const [employeeOptions, setEmployeeOptions] = useState(() =>
    (employees || [])
      .map(normalizeEmployee)
      .filter((employee) => employee.id && employee.status !== "inactive")
  );

  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [assignedProducts, setAssignedProducts] = useState([]);
  const [rows, setRows] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const customer = useMemo(
    () => customers.find((item) => String(item.id) === String(customerId)),
    [customers, customerId]
  );

  const employee = useMemo(
    () =>
      employeeOptions.find((item) => String(item.id) === String(employeeId)),
    [employeeOptions, employeeId]
  );

  const totalQuantity = useMemo(
    () => rows.reduce((sum, row) => sum + Number(row.quantity || 0), 0),
    [rows]
  );

  const totalAmount = useMemo(
    () =>
      rows.reduce(
        (sum, row) =>
          sum + Number(row.quantity || 0) * Number(row.unitPrice || 0),
        0
      ),
    [rows]
  );

  const selectedIds = useMemo(
    () => new Set(rows.map((row) => String(row.productId))),
    [rows]
  );

  const availableProducts = useMemo(
    () =>
      assignedProducts.filter(
        (product) => !selectedIds.has(String(product.productId))
      ),
    [assignedProducts, selectedIds]
  );

  /* ---------------------------------------------
     SYNC INITIAL DATA WHEN EDITING
  --------------------------------------------- */

  useEffect(() => {
    setEmployeeId(
      initialData?.deliveredBy || initialData?.delivered_by || ""
    );
    setDate(initialData?.date || initialData?.delivery_date || eventDate);
    setTime(initialData?.bookingTime || initialData?.booking_time || "");
    setError("");
  }, [
    initialData?.id,
    initialData?.deliveredBy,
    initialData?.delivered_by,
    initialData?.date,
    initialData?.delivery_date,
    initialData?.bookingTime,
    initialData?.booking_time,
    eventDate,
  ]);

  /* ---------------------------------------------
     EMPLOYEE LOADING
  --------------------------------------------- */

  useEffect(() => {
    let active = true;

    const suppliedEmployees = (employees || [])
      .map(normalizeEmployee)
      .filter((employee) => employee.id && employee.status !== "inactive");

    if (suppliedEmployees.length > 0) {
      setEmployeeOptions(suppliedEmployees);
      setLoadingEmployees(false);
      return () => {
        active = false;
      };
    }

    async function loadEmployees() {
      setLoadingEmployees(true);

      try {
        const data = await deliveryService.getEmployees();
        if (!active) return;

        const normalized = (data || [])
          .map(normalizeEmployee)
          .filter((employee) => employee.id && employee.status !== "inactive");

        setEmployeeOptions(normalized);

        if (!normalized.length) {
          setError(
            "No active employees found. Please check the Employees section."
          );
        } else {
          setError("");
        }
      } catch (err) {
        if (active) {
          setEmployeeOptions([]);
          setError(err?.message || "Unable to load employees.");
        }
      } finally {
        if (active) setLoadingEmployees(false);
      }
    }

    void loadEmployees();

    return () => {
      active = false;
    };
  }, [employees]);

  /* ---------------------------------------------
     LOAD CUSTOMER ASSIGNED PRODUCTS
  --------------------------------------------- */

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      if (!customerId || !date) {
        setAssignedProducts([]);
        setRows([]);
        return;
      }

      setLoadingProducts(true);
      setError("");

      try {
        const [plans, products] = await Promise.all([
          deliveryService.getCustomerRatePlans(customerId, date),
          deliveryService.getProducts(),
        ]);

        if (!active) return;

        const productMap = new Map(
          (products || []).map((product) => [String(product.id), product])
        );

        const mapped = (plans || [])
          .map((plan) => {
            const product = productMap.get(String(plan.product_id));
            if (!product) return null;

            return {
              planId: plan.id,
              productId: product.id,
              productName: product.name,
              sku: product.sku || "",
              unit: product.unit || "unit",
              unitPrice: Number(plan.unit_price || 0),
              salePrice: Number(product.sale_price || 0),
              defaultQuantity: Number(plan.default_quantity || 1),
              isReturnableJar: Boolean(product.is_returnable_jar),
            };
          })
          .filter(Boolean);

        const mappedById = new Map(
          mapped.map((item) => [String(item.productId), item])
        );

        // Preserve any items already attached to an existing booking
        const existingItems =
          isEditing && Array.isArray(initialData?.items)
            ? initialData.items
            : [];

        for (const item of existingItems) {
          const pId = String(item.productId || item.product_id || "");
          if (!pId || mappedById.has(pId)) continue;

          const product = productMap.get(pId);
          if (!product) continue;

          const fallback = {
            planId: null,
            productId: product.id,
            productName: product.name,
            sku: product.sku || "",
            unit: product.unit || "unit",
            unitPrice: Number(
              item.unitPrice ?? item.unit_price ?? product.sale_price ?? 0
            ),
            salePrice: Number(product.sale_price || 0),
            defaultQuantity: 1,
            isReturnableJar: Boolean(product.is_returnable_jar),
          };

          mapped.push(fallback);
          mappedById.set(pId, fallback);
        }

        setAssignedProducts(mapped);

        if (isEditing && existingItems.length > 0) {
          const restored = existingItems
            .map((item) => {
              const pId = String(item.productId || item.product_id || "");
              const product = mappedById.get(pId);
              if (!product) return null;
              return createRow(product, eventRate, item);
            })
            .filter(Boolean);

          setRows(restored);
        } else {
          setRows((previous) => {
            if (!previous.length) return [];

            return previous
              .map((row) => {
                const updated = mappedById.get(String(row.productId));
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
          setError(err?.message || "Unable to load assigned products.");
        }
      } finally {
        if (active) setLoadingProducts(false);
      }
    }

    void loadProducts();

    return () => {
      active = false;
    };
  }, [customerId, date, isEditing, initialData?.id, eventRate]);

  /* ---------------------------------------------
     PRODUCT ACTIONS
  --------------------------------------------- */

  function addProduct(product) {
    if (!product) return;
    setRows((previous) => [...previous, createRow(product, eventRate)]);
  }

  function changeRowProduct(oldProductId, nextProductId) {
    const nextProduct = assignedProducts.find(
      (p) => String(p.productId) === String(nextProductId)
    );
    if (!nextProduct) return;

    setRows((previous) =>
      previous.map((row) =>
        String(row.productId) === String(oldProductId)
          ? createRow(nextProduct, eventRate)
          : row
      )
    );
  }

  function updateRow(productId, field, value) {
    setRows((previous) =>
      previous.map((row) => {
        if (String(row.productId) !== String(productId)) return row;

        if (field === "quantity") {
          const quantity = Math.max(1, Number(value) || 1);
          return {
            ...row,
            quantity,
            returned: Math.min(Number(row.returned || 0), quantity),
          };
        }

        if (field === "returned") {
          return {
            ...row,
            returned: Math.min(
              Number(row.quantity),
              Math.max(0, Number(value) || 0)
            ),
          };
        }

        return {
          ...row,
          [field]: value,
        };
      })
    );
  }

  function changeNumber(productId, field, amount) {
    setRows((previous) =>
      previous.map((row) => {
        if (String(row.productId) !== String(productId)) return row;

        const current = Number(row[field] || 0);
        const next = Math.max(0, current + amount);

        if (field === "quantity") {
          const quantity = Math.max(1, next);
          return {
            ...row,
            quantity,
            returned: Math.min(Number(row.returned || 0), quantity),
          };
        }

        if (field === "returned") {
          return {
            ...row,
            returned: Math.min(Number(row.quantity), next),
          };
        }

        return row;
      })
    );
  }

  function removeProduct(productId) {
    setRows((previous) =>
      previous.filter((row) => String(row.productId) !== String(productId))
    );
  }

  function resetForm() {
    setEmployeeId("");
    setDate(eventDate);
    setTime("");
    setRows([]);
    setError("");
  }

  /* ---------------------------------------------
     SUBMIT
  --------------------------------------------- */

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!customerId) {
      setError("This event does not have a registered customer.");
      return;
    }

    if (!employeeId) {
      setError("Please select an employee.");
      return;
    }

    if (!date) {
      setError("Please select a booking date.");
      return;
    }

    if (!time) {
      setError("Please select a booking time.");
      return;
    }

    if (!rows.length) {
      setError("Please add at least one product.");
      return;
    }

    for (const row of rows) {
      if (!Number.isFinite(Number(row.quantity)) || Number(row.quantity) <= 0) {
        setError(`Enter a valid quantity for ${row.productName}.`);
        return;
      }

      if (!Number.isFinite(Number(row.unitPrice)) || Number(row.unitPrice) < 0) {
        setError(`Enter a valid price for ${row.productName}.`);
        return;
      }

      if (
        Number(row.returned) < 0 ||
        Number(row.returned) > Number(row.quantity)
      ) {
        setError(`Returned quantity for ${row.productName} is invalid.`);
        return;
      }
    }

    setSaving(true);

    try {
      await onSubmit({
        customerId,
        eventId: event.id,
        date,
        time,
        bookingTime: time,
        shift: getShiftFromTime(time),
        deliveredBy: employeeId,
        deliveryPerson: employee?.name || "",
        notes: "",
        items: rows.map((row) => ({
          productId: row.productId,
          quantity: Number(row.quantity),
          returned: row.isReturnableJar ? Number(row.returned) : 0,
          unitPrice: Number(row.unitPrice),
        })),
      });
    } catch (err) {
      setError(err?.message || "Unable to save booking.");
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "min-h-[44px] w-full rounded-xl border border-[#E6E3DC] bg-white px-3 text-sm font-medium text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 disabled:cursor-not-allowed disabled:bg-slate-100";

  const labelClass =
    "mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#20223A]";

  /* ---------------------------------------------
     UI
  --------------------------------------------- */

  return (
    <form
      onSubmit={handleSubmit}
      className="flex min-h-full flex-col bg-[#FAF9F5]/40 text-[#20223A]"
    >
      <div className="min-h-0 flex-1 space-y-4 p-3 sm:space-y-5 sm:p-5">
        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 sm:text-sm"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Section 1: Staff & Schedule */}
        <section className="rounded-2xl border border-[#E6E3DC] bg-white p-3.5 shadow-2xs sm:p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#20223A]">{amritStaticT("1. Staff & Schedule")}</h3>
            {customer && (
              <span className="truncate text-[11px] font-semibold text-[#4F46E5]">
                {customer.name}
              </span>
            )}
          </div>

          <div className="space-y-3">
            {/* Employee Select */}
            <div>
              <label htmlFor="event-booking-employee" className={labelClass}>{amritStaticT("Assigned Staff / Driver") + " "}<span className="text-rose-600">*</span>
              </label>

              <div className="relative">
                <UserRound
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#4F46E5]"
                />

                <select
                  id="event-booking-employee"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  required
                  disabled={loadingEmployees}
                  className={`${inputClass} pl-9.5 pr-8`}
                >
                  <option value="">
                    {loadingEmployees
                      ? amritStaticT("Loading employees...")
                      : employeeOptions.length
                      ? "Select employee"
                      : "No employees found"}
                  </option>

                  {employeeOptions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name || "Unnamed Employee"}
                      {item.role ? ` — ${item.role}` : ""}
                    </option>
                  ))}
                </select>

                {loadingEmployees && (
                  <LoaderCircle
                    size={16}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-[#4F46E5]"
                  />
                )}
              </div>

              {!loadingEmployees && employeeOptions.length === 0 && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  No active employees found. Please add staff in Employees first.
                </p>
              )}
            </div>

            {/* Date & Time */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <div className="min-w-0">
                <label htmlFor="event-booking-date" className={labelClass}>{amritStaticT("Booking Date") + " "}<span className="text-rose-600">*</span>
                </label>

                <div className="relative">
                  <CalendarDays
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#4F46E5]"
                  />
                  <input
                    id="event-booking-date"
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className={`${inputClass} pl-9`}
                  />
                </div>
              </div>

              <div className="min-w-0">
                <label htmlFor="event-booking-time" className={labelClass}>{amritStaticT("Booking Time") + " "}<span className="text-rose-600">*</span>
                </label>

                <div className="relative">
                  <Clock3
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#4F46E5]"
                  />
                  <input
                    id="event-booking-time"
                    type="time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className={`${inputClass} pl-9`}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Booking Products */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#20223A]">{amritStaticT("2. Booking Products")}</h3>
              <p className="text-[11px] text-slate-500">
                Set jar quantities, rates, and returns
              </p>
            </div>

            <button
              type="button"
              disabled={!availableProducts.length || loadingProducts}
              onClick={() => addProduct(availableProducts[0])}
              className="inline-flex min-h-9.5 items-center gap-1.5 rounded-xl bg-[#20223A] px-3 text-xs font-bold text-white shadow-2xs transition hover:bg-[#4F46E5] disabled:cursor-not-allowed disabled:opacity-40 touch-manipulation"
            >
              <Plus size={15} />
              <span>{amritStaticT("Add Product")}</span>
            </button>
          </div>

          {loadingProducts && (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#E6E3DC] bg-white p-5 text-xs font-medium text-slate-500 sm:text-sm">
              <LoaderCircle size={17} className="animate-spin text-[#4F46E5]" />{amritStaticT("Loading customer products...")}</div>
          )}

          {!loadingProducts && customerId && assignedProducts.length === 0 && (
            <div className="rounded-2xl border border-dashed border-[#E6E3DC] bg-white p-5 text-center text-xs text-slate-500 sm:text-sm">
              No products assigned to this customer for the selected date.
            </div>
          )}

          {!loadingProducts &&
            assignedProducts.length > 0 &&
            !rows.length && (
              <button
                type="button"
                onClick={() => addProduct(availableProducts[0])}
                disabled={!availableProducts.length}
                className="flex min-h-16 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#4F46E5]/50 bg-indigo-50/50 text-xs font-bold text-[#4F46E5] transition hover:bg-indigo-50 disabled:opacity-40 sm:text-sm"
              >
                <Plus size={18} />{amritStaticT("Add your first product")}</button>
            )}

          <div className="space-y-3">
            {rows.map((row) => {
              const lineTotal =
                Number(row.unitPrice || 0) * Number(row.quantity || 0);

              return (
                <article
                  key={row.productId}
                  className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs"
                >
                  {/* Item Header */}
                  <div className="flex items-center gap-2.5 border-b border-[#E6E3DC] bg-[#FAF9F5] px-3 py-2.5 sm:px-4">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
                      <Package size={18} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <select
                        value={row.productId}
                        onChange={(e) =>
                          changeRowProduct(row.productId, e.target.value)
                        }
                        aria-label={amritStaticT("Select product")}
                        className="h-9 w-full truncate rounded-lg border border-[#E6E3DC] bg-white px-2 text-xs font-bold text-[#20223A] outline-none focus:border-[#4F46E5] sm:text-sm"
                      >
                        {assignedProducts.map((p) => {
                          const used =
                            String(p.productId) !== String(row.productId) &&
                            selectedIds.has(String(p.productId));
                          return (
                            <option
                              key={p.productId}
                              value={p.productId}
                              disabled={used}
                            >
                              {p.productName} ({p.unit})
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeProduct(row.productId)}
                      aria-label={`Remove ${row.productName}`}
                      className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50/70 text-rose-600 transition hover:bg-rose-100 touch-manipulation"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  {/* Controls Grid */}
                  <div className="space-y-3 p-3 sm:p-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {/* Rate Per Unit */}
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-slate-500">{amritStaticT("Rate Per Unit (₹)")}</label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateRow(
                                row.productId,
                                "unitPrice",
                                Math.max(0, Number(row.unitPrice) - 1)
                              )
                            }
                            aria-label={amritStaticT("Decrease price")}
                            className="flex size-[42px] shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] text-[#20223A] transition hover:bg-indigo-50 hover:text-[#4F46E5] active:scale-95 touch-manipulation"
                          >
                            <Minus size={15} />
                          </button>

                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            inputMode="decimal"
                            value={row.unitPrice}
                            onChange={(e) =>
                              updateRow(
                                row.productId,
                                "unitPrice",
                                e.target.value
                              )
                            }
                            aria-label={`${row.productName} price per unit`}
                            className="h-[42px] w-full min-w-0 rounded-xl border border-[#E6E3DC] bg-white px-2 text-center text-sm font-extrabold tabular-nums text-[#20223A] outline-none focus:border-[#4F46E5]"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              updateRow(
                                row.productId,
                                "unitPrice",
                                Number(row.unitPrice) + 1
                              )
                            }
                            aria-label={amritStaticT("Increase price")}
                            className="flex size-[42px] shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] text-[#20223A] transition hover:bg-indigo-50 hover:text-[#4F46E5] active:scale-95 touch-manipulation"
                          >
                            <Plus size={15} />
                          </button>
                        </div>
                      </div>

                      {/* Quantity */}
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-slate-500">{amritStaticT("Booking Quantity")}</label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              changeNumber(row.productId, "quantity", -1)
                            }
                            aria-label={amritStaticT("Decrease quantity")}
                            className="flex size-[42px] shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] text-[#20223A] transition hover:bg-indigo-50 hover:text-[#4F46E5] active:scale-95 touch-manipulation"
                          >
                            <Minus size={15} />
                          </button>

                          <input
                            type="number"
                            min="1"
                            step="1"
                            inputMode="numeric"
                            value={row.quantity}
                            onChange={(e) =>
                              updateRow(
                                row.productId,
                                "quantity",
                                e.target.value
                              )
                            }
                            aria-label={`${row.productName} quantity`}
                            className="h-[42px] w-full min-w-0 rounded-xl border border-[#E6E3DC] bg-white px-2 text-center text-sm font-extrabold tabular-nums text-[#4F46E5] outline-none focus:border-[#4F46E5]"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              changeNumber(row.productId, "quantity", 1)
                            }
                            aria-label={amritStaticT("Increase quantity")}
                            className="flex size-[42px] shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] text-[#20223A] transition hover:bg-indigo-50 hover:text-[#4F46E5] active:scale-95 touch-manipulation"
                          >
                            <Plus size={15} />
                          </button>
                        </div>

                        {/* Quick Quantity Chips */}
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {QUICK_QTY.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() =>
                                updateRow(row.productId, "quantity", preset)
                              }
                              className="rounded-lg border border-[#E6E3DC] bg-[#FAF9F5] px-2 py-0.5 text-[10px] font-bold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5] touch-manipulation"
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Jar Returns (Conditional) */}
                    {row.isReturnableJar && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5]/80 px-3 py-2">
                        <span className="text-xs font-bold text-[#20223A]">
                          Jars Returned
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              changeNumber(row.productId, "returned", -1)
                            }
                            aria-label={amritStaticT("Decrease returned jars")}
                            className="flex size-9 items-center justify-center rounded-lg border border-[#E6E3DC] bg-white text-[#20223A] hover:bg-indigo-50 touch-manipulation"
                          >
                            <Minus size={14} />
                          </button>

                          <input
                            type="number"
                            min="0"
                            max={row.quantity}
                            step="1"
                            inputMode="numeric"
                            value={row.returned}
                            onChange={(e) =>
                              updateRow(
                                row.productId,
                                "returned",
                                e.target.value
                              )
                            }
                            className="h-9 w-16 rounded-lg border border-[#E6E3DC] bg-white text-center text-xs font-bold tabular-nums text-[#20223A] outline-none focus:border-[#4F46E5]"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              changeNumber(row.productId, "returned", 1)
                            }
                            aria-label={amritStaticT("Increase returned jars")}
                            className="flex size-9 items-center justify-center rounded-lg border border-[#E6E3DC] bg-white text-[#20223A] hover:bg-indigo-50 touch-manipulation"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Line Total Footer */}
                    <div className="flex items-center justify-between border-t border-[#E6E3DC] pt-2 text-xs">
                      <span className="text-slate-500">
                        {money(row.unitPrice)} × {Number(row.quantity || 0)}
                      </span>
                      <span className="text-sm font-extrabold tabular-nums text-emerald-700">
                        {money(lineTotal)}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {rows.length > 0 && availableProducts.length > 0 && (
            <button
              type="button"
              onClick={() => addProduct(availableProducts[0])}
              className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[#4F46E5]/50 bg-indigo-50/40 text-xs font-bold text-[#4F46E5] transition hover:bg-indigo-50 sm:text-sm"
            >
              <Plus size={16} />{amritStaticT("Add Another Product")}</button>
          )}
        </section>

        {/* Booking Total Card */}
        {rows.length > 0 && (
          <div className="rounded-2xl bg-[#20223A] p-4 text-white shadow-sm">
            <div className="flex items-center justify-between text-xs text-indigo-200">
              <span>Products: {rows.length}</span>
              <span>Total Qty: {totalQuantity}</span>
            </div>

            <div className="mt-2.5 flex items-baseline justify-between border-t border-white/15 pt-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-100">
                Total Booking Amount
              </span>
              <span className="text-xl font-extrabold tabular-nums text-emerald-400 sm:text-2xl">
                {money(totalAmount)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Sticky Bottom Actions (Stays inside modal/form container) */}
      <footer className="sticky bottom-0 z-10 flex shrink-0 gap-2.5 border-t border-[#E6E3DC] bg-white/95 px-3 py-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur-xs sm:px-5">
        <button
          type="button"
          onClick={onCancel || resetForm}
          disabled={saving}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-white px-4 text-xs font-semibold text-[#20223A] transition hover:bg-[#FAF9F5] disabled:opacity-50 touch-manipulation sm:text-sm"
        >
          <RotateCcw size={15} />
          <span>{onCancel ? amritStaticT("Cancel") : amritStaticT("Reset")}</span>
        </button>

        <button
          type="submit"
          disabled={
            saving ||
            loadingProducts ||
            loadingEmployees ||
            !employeeOptions.length
          }
          className="inline-flex min-h-11 flex-[1.5] items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#4338CA] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 touch-manipulation sm:text-sm"
        >
          {saving ? (
            <>
              <LoaderCircle size={16} className="animate-spin" />
              <span>{amritStaticT("Saving...")}</span>
            </>
          ) : (
            <>
              <Check size={16} />
              <span>
                {submitLabel ||
                  (isEditing ? "Update Booking" : "Save Booking")}
              </span>
            </>
          )}
        </button>
      </footer>
    </form>
  );
}
