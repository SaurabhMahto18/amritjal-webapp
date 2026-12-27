import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Droplets,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
} from "lucide-react";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const getProductId = (plan) => plan.product_id || plan.productId;

const getPlanRate = (plan) =>
  Number(plan.unit_price ?? plan.unitPrice ?? 0);

export default function DeliveryBulkEntry({
  customers = [],
  products = [],
  balances = {},
  date,
  shift = "morning",
  getCustomerRatePlans,
  onSubmit,
  onCancel,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [entries, setEntries] = useState({});
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [planErrors, setPlanErrors] = useState({});
  const [expandedOther, setExpandedOther] = useState({});
  const [productSearch, setProductSearch] = useState({});

  useEffect(() => {
    let cancelled = false;

    async function loadPlans() {
      if (!customers.length || !date) {
        setEntries({});
        return;
      }

      if (typeof getCustomerRatePlans !== "function") {
        setError("Customer product rate-plan service is not configured.");
        return;
      }

      setLoadingPlans(true);
      setError("");
      setPlanErrors({});

      try {
        const results = await Promise.all(
          customers.map(async (customer) => {
            try {
              const plans = await getCustomerRatePlans(customer.id, date);

              const assignedItems = (plans || []).map((plan) => {
                const productId = getProductId(plan);
                const product = products.find(
                  (item) => String(item.id) === String(productId)
                );

                return {
                  productId,
                  productName: product?.name || "Product",
                  isReturnableJar: Boolean(product?.is_returnable_jar),
                  quantity: 0,
                  returned: 0,
                  unitPrice: getPlanRate(plan),
                  assigned: true,
                };
              });

              const assignedIds = new Set(
                assignedItems.map((item) => String(item.productId))
              );

              const otherItems = products
                .filter((product) => !assignedIds.has(String(product.id)))
                .map((product) => ({
                  productId: product.id,
                  productName: product.name || "Product",
                  isReturnableJar: Boolean(product?.is_returnable_jar),
                  quantity: 0,
                  returned: 0,
                  unitPrice: Number(product.sale_price || 0),
                  assigned: false,
                }));

              return {
                customerId: customer.id,
                items: [...assignedItems, ...otherItems],
                error: "",
              };
            } catch (err) {
              return {
                customerId: customer.id,
                items: products.map((product) => ({
                  productId: product.id,
                  productName: product.name || "Product",
                  isReturnableJar: Boolean(product?.is_returnable_jar),
                  quantity: 0,
                  returned: 0,
                  unitPrice: Number(product.sale_price || 0),
                  assigned: false,
                })),
                error: err?.message || "Unable to load assigned products.",
              };
            }
          })
        );

        if (cancelled) return;

        const nextEntries = {};
        const nextErrors = {};

        results.forEach((result) => {
          nextEntries[result.customerId] = result.items;
          if (result.error) {
            nextErrors[result.customerId] = result.error;
          }
        });

        setEntries(nextEntries);
        setPlanErrors(nextErrors);
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Unable to load customer products.");
        }
      } finally {
        if (!cancelled) {
          setLoadingPlans(false);
        }
      }
    }

    loadPlans();

    return () => {
      cancelled = true;
    };
  }, [customers, products, date, getCustomerRatePlans]);

  const updateItem = (customerId, productId, field, value) => {
    setEntries((previous) => ({
      ...previous,
      [customerId]: (previous[customerId] || []).map((item) => {
        if (String(item.productId) !== String(productId)) {
          return item;
        }

        const nextValue = Math.max(0, Number(value) || 0);

        if (field === "returned") {
          return {
            ...item,
            returned: Math.min(nextValue, item.quantity),
          };
        }

        if (field === "quantity") {
          return {
            ...item,
            quantity: nextValue,
            returned: Math.min(item.returned, nextValue),
          };
        }

        if (field === "unitPrice") {
          return {
            ...item,
            unitPrice: nextValue,
          };
        }

        return item;
      }),
    }));
  };

  const addOtherProduct = (customerId, productId) => {
    setEntries((previous) => ({
      ...previous,
      [customerId]: (previous[customerId] || []).map((item) =>
        String(item.productId) === String(productId)
          ? { ...item, selected: true }
          : item
      ),
    }));
  };

  const removeOtherProduct = (customerId, productId) => {
    setEntries((previous) => ({
      ...previous,
      [customerId]: (previous[customerId] || []).map((item) =>
        String(item.productId) === String(productId)
          ? {
              ...item,
              selected: false,
              quantity: 0,
              returned: 0,
            }
          : item
      ),
    }));
  };

  const toggleOtherProducts = (customerId) => {
    setExpandedOther((previous) => ({
      ...previous,
      [customerId]: !previous[customerId],
    }));
  };

  const totals = useMemo(() => {
    let amount = 0;
    let jars = 0;
    let received = 0;
    let activeCustomers = 0;

    customers.forEach((customer) => {
      const items = entries[customer.id] || [];
      let customerHasDelivery = false;

      items.forEach((item) => {
        const quantity = Number(item.quantity || 0);
        const returned = Number(item.returned || 0);

        amount += quantity * Number(item.unitPrice || 0);

        if (item.isReturnableJar) {
          jars += quantity;
          received += returned;
        }

        if (quantity > 0) {
          customerHasDelivery = true;
        }
      });

      if (customerHasDelivery) activeCustomers += 1;
    });

    return {
      amount,
      jars,
      received,
      activeCustomers,
    };
  }, [customers, entries]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!date) {
      setError("Please select a delivery date.");
      return;
    }

    if (!customers.length) {
      setError("No customers available for bulk delivery.");
      return;
    }

    if (Object.keys(planErrors).length) {
      setError(
        "Some customer product plans could not be loaded. Refresh and try again."
      );
      return;
    }

    const payload = [];

    for (const customer of customers) {
      const items = entries[customer.id] || [];
      const activeItems = items.filter((item) => Number(item.quantity) > 0);

      if (!activeItems.length) continue;

      for (const item of activeItems) {
        if (
          !Number.isFinite(Number(item.quantity)) ||
          Number(item.quantity) <= 0
        ) {
          setError(`Enter a valid quantity for ${customer.name}.`);
          return;
        }

        if (
          !Number.isFinite(Number(item.returned)) ||
          Number(item.returned) < 0 ||
          Number(item.returned) > Number(item.quantity)
        ) {
          setError(
            `Received quantity cannot exceed delivered quantity for ${customer.name}.`
          );
          return;
        }

        if (
          !Number.isFinite(Number(item.unitPrice)) ||
          Number(item.unitPrice) < 0
        ) {
          setError(`Invalid product rate for ${customer.name}.`);
          return;
        }
      }

      payload.push({
        customerId: customer.id,
        customerName: customer.name,
        date,
        shift,
        items: activeItems.map((item) => ({
          productId: item.productId,
          quantity: Number(item.quantity),
          returned: Number(item.returned),
          unitPrice: Number(item.unitPrice),
        })),
        notes: "",
      });
    }

    if (!payload.length) {
      setError("Enter at least one delivered quantity before submitting.");
      return;
    }

    if (typeof onSubmit !== "function") {
      setError("Bulk delivery submission is not configured.");
      return;
    }

    setSaving(true);

    try {
      const result = await onSubmit(payload);

      const savedIds = new Set(
        (result?.saved || []).map((item) => String(item.customerId))
      );

      if (savedIds.size) {
        setEntries((previous) => {
          const next = { ...previous };

          savedIds.forEach((customerId) => {
            next[customerId] = (next[customerId] || []).map((item) => ({
              ...item,
              quantity: 0,
              returned: 0,
            }));
          });

          return next;
        });
      }

      if (result?.failed?.length) {
        setError(
          `${result.saved.length} customer(s) saved; ${result.failed.length} failed. Check failed customers and retry.`
        );
      } else {
        setSuccess(
          `${result?.saved?.length || payload.length} customer deliveries saved successfully.`
        );
      }
    } catch (err) {
      setError(err?.message || "Unable to submit group deliveries.");
    } finally {
      setSaving(false);
    }
  };

  const renderProduct = (customer, item) => {
    const lineAmount = Number(item.quantity || 0) * Number(item.unitPrice || 0);

    return (
      <div
        key={item.productId}
        className={`rounded-xl border p-2.5 transition sm:p-3 ${
          item.quantity > 0
            ? "border-indigo-200 bg-indigo-50/30"
            : "border-[#E6E3DC] bg-[#FAF9F5]/60"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <p className="truncate text-xs font-bold text-[#20223A] sm:text-sm">
              {item.productName}
            </p>
            {!item.assigned && (
              <span className="shrink-0 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">{amritStaticT("Other")}</span>
            )}
          </div>

          {item.assigned ? (
            <span className="shrink-0 rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-[#4F46E5]">
              Assigned
            </span>
          ) : (
            <button
              type="button"
              onClick={() => removeOtherProduct(customer.id, item.productId)}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-50"
            >
              <Trash2 size={12} />{" " + amritStaticT("Remove")}</button>
          )}
        </div>

        {/* Rate + Line Total Row */}
        <div className="mt-2 flex items-center justify-between gap-2">
          <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <span>Rate ₹</span>
            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={item.unitPrice}
              onChange={(event) =>
                updateItem(
                  customer.id,
                  item.productId,
                  "unitPrice",
                  event.target.value
                )
              }
              className="h-8 w-20 rounded-lg border border-[#E6E3DC] bg-white px-2 text-xs font-bold tabular-nums text-[#20223A] outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-100"
            />
          </label>

          <span className="text-xs font-extrabold tabular-nums text-emerald-700">
            {money(lineAmount)}
          </span>
        </div>

        {/* Delivered & Received Steppers */}
        <div className="mt-2 grid grid-cols-2 gap-2">
          <QuantityControl
            label="Delivered"
            value={item.quantity}
            accent="indigo"
            onDecrease={() =>
              updateItem(
                customer.id,
                item.productId,
                "quantity",
                item.quantity - 1
              )
            }
            onIncrease={() =>
              updateItem(
                customer.id,
                item.productId,
                "quantity",
                item.quantity + 1
              )
            }
            onChange={(value) =>
              updateItem(customer.id, item.productId, "quantity", value)
            }
          />

          <QuantityControl
            label="Received"
            value={item.returned}
            disabled={!item.isReturnableJar}
            onDecrease={() =>
              updateItem(
                customer.id,
                item.productId,
                "returned",
                item.returned - 1
              )
            }
            onIncrease={() =>
              updateItem(
                customer.id,
                item.productId,
                "returned",
                item.returned + 1
              )
            }
            onChange={(value) =>
              updateItem(customer.id, item.productId, "returned", value)
            }
          />
        </div>
      </div>
    );
  };

  const submitDisabled =
    saving ||
    loadingPlans ||
    !customers.length ||
    totals.activeCustomers === 0;

  return (
    <form onSubmit={handleSubmit} className="space-y-3 pb-4 sm:space-y-4">
      {/* Alerts */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700 sm:text-sm"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800 sm:text-sm"
        >
          <CheckCircle2 size={17} className="shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Content */}
      {loadingPlans ? (
        <div className="rounded-2xl border border-[#E6E3DC] bg-white p-10 text-center shadow-2xs">
          <RefreshCw
            size={24}
            className="mx-auto animate-spin text-[#4F46E5]"
          />
          <p className="mt-2.5 text-xs font-semibold text-[#20223A] sm:text-sm">{amritStaticT("Loading customer products...")}</p>
        </div>
      ) : customers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E6E3DC] bg-white p-10 text-center text-xs text-slate-500 sm:text-sm">
          No customers found in this group.
        </div>
      ) : (
        <div className="grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3">
          {customers.map((customer) => {
            const items = entries[customer.id] || [];
            const assignedItems = items.filter((item) => item.assigned);
            const otherItems = items.filter((item) => !item.assigned);
            const selectedOtherItems = otherItems.filter(
              (item) => item.selected || item.quantity > 0
            );
            const search = (productSearch[customer.id] || "")
              .trim()
              .toLowerCase();

            const availableOtherItems = otherItems.filter(
              (item) =>
                !item.selected &&
                item.productName.toLowerCase().includes(search)
            );

            const customerTotal = items.reduce(
              (sum, item) =>
                sum + Number(item.quantity || 0) * Number(item.unitPrice || 0),
              0
            );

            const isActive = customerTotal > 0;

            return (
              <article
                key={customer.id}
                className={`overflow-hidden rounded-2xl border bg-white shadow-2xs transition ${
                  isActive
                    ? "border-[#4F46E5] ring-2 ring-indigo-100"
                    : "border-[#E6E3DC]"
                }`}
              >
                <div className="p-3 sm:p-4">
                  {/* Customer Header */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition ${
                          isActive
                            ? "bg-[#4F46E5] text-white"
                            : "bg-indigo-50 text-[#4F46E5]"
                        }`}
                      >
                        <Droplets size={19} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-[#20223A] sm:text-base">
                          {customer.name}
                        </h3>
                        <p className="truncate text-[11px] text-slate-500">
                          {customer.phone || customer.area || "Customer"} ·{" "}
                          <span className="font-semibold text-[#20223A]">
                            {date}
                          </span>
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-lg border border-rose-200/80 bg-rose-50 px-2 py-1 text-[11px] font-bold tabular-nums text-rose-700">{amritStaticT("Due:") + " "}{money(balances[customer.id] || 0)}
                    </span>
                  </div>

                  {planErrors[customer.id] && (
                    <p className="mt-2.5 rounded-xl border border-red-200 bg-red-50 p-2 text-xs text-red-700">
                      {planErrors[customer.id]}
                    </p>
                  )}

                  {/* Products List */}
                  <div className="mt-3 space-y-2.5">
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{amritStaticT("Assigned Products")}</h4>
                        <span className="text-[11px] font-semibold text-slate-400">
                          {assignedItems.length}
                        </span>
                      </div>

                      {assignedItems.length ? (
                        <div className="space-y-2">
                          {assignedItems.map((item) =>
                            renderProduct(customer, item)
                          )}
                        </div>
                      ) : (
                        <p className="rounded-xl border border-dashed border-[#E6E3DC] bg-[#FAF9F5] p-2.5 text-xs text-slate-500">
                          No assigned products. Add from Other Products below.
                        </p>
                      )}
                    </div>

                    {/* Collapsible Other Products */}
                    <div className="overflow-hidden rounded-xl border border-[#E6E3DC]">
                      <button
                        type="button"
                        onClick={() => toggleOtherProducts(customer.id)}
                        className="flex w-full items-center justify-between gap-2 bg-[#FAF9F5] px-3 py-2 text-left transition hover:bg-indigo-50/40"
                      >
                        <div className="flex items-center gap-2">
                          <Package size={14} className="text-[#4F46E5]" />
                          <span className="text-xs font-bold text-[#20223A]">
                            Other Products
                          </span>
                          <span className="rounded-full bg-white px-2 py-0.2 text-[10px] font-bold text-slate-500 ring-1 ring-[#E6E3DC]">
                            {otherItems.length}
                          </span>
                        </div>

                        {expandedOther[customer.id] ? (
                          <ChevronUp size={16} className="text-slate-500" />
                        ) : (
                          <ChevronDown size={16} className="text-slate-500" />
                        )}
                      </button>

                      {expandedOther[customer.id] && (
                        <div className="space-y-2.5 border-t border-[#E6E3DC] bg-white p-2.5">
                          {selectedOtherItems.length > 0 && (
                            <div className="space-y-2">
                              <p className="text-[10px] font-bold uppercase tracking-wide text-[#4F46E5]">
                                Added to this delivery
                              </p>
                              {selectedOtherItems.map((item) =>
                                renderProduct(customer, item)
                              )}
                            </div>
                          )}

                          <div className="relative">
                            <Search
                              size={14}
                              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                            <input
                              value={productSearch[customer.id] || ""}
                              onChange={(event) =>
                                setProductSearch((previous) => ({
                                  ...previous,
                                  [customer.id]: event.target.value,
                                }))
                              }
                              placeholder={amritStaticT("Search other products...")}
                              className="h-8.5 w-full rounded-lg border border-[#E6E3DC] bg-[#FAF9F5]/70 pl-8 pr-2.5 text-xs text-[#20223A] outline-none focus:border-[#4F46E5] focus:bg-white"
                            />
                          </div>

                          {availableOtherItems.length ? (
                            <div className="max-h-40 space-y-1.5 overflow-y-auto">
                              {availableOtherItems.map((item) => (
                                <div
                                  key={item.productId}
                                  className="flex items-center justify-between gap-2 rounded-lg border border-[#E6E3DC] bg-[#FAF9F5]/50 px-2.5 py-2"
                                >
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-bold text-[#20223A]">
                                      {item.productName}
                                    </p>
                                    <p className="text-[11px] text-slate-500">{amritStaticT("Rate:") + " "}{money(item.unitPrice)}
                                    </p>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      addOtherProduct(
                                        customer.id,
                                        item.productId
                                      )
                                    }
                                    className="inline-flex h-7.5 shrink-0 items-center gap-1 rounded-lg bg-[#20223A] px-2.5 text-[11px] font-bold text-white transition hover:bg-[#4F46E5]"
                                  >
                                    <Plus size={13} />{amritStaticT("Add")}</button>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="py-1 text-center text-[11px] text-slate-400">
                              No more products available.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Customer Footer Total */}
                  <div className="mt-3 flex items-center justify-between border-t border-[#E6E3DC] pt-2.5">
                    <span className="text-xs font-semibold text-slate-500">
                      Customer Total
                    </span>
                    <span className="text-sm font-extrabold tabular-nums text-emerald-700">
                      {money(customerTotal)}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* STICKY BOTTOM SUMMARY & SUBMIT DOCK (Stays strictly inside main content area, never overlaps sidebar) */}
      <div className="sticky bottom-0 z-30 -mx-2.5 mt-4 border-t border-[#E6E3DC] bg-white/95 px-2.5 pt-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] shadow-[0_-6px_22px_rgba(32,34,58,0.08)] backdrop-blur-md sm:mx-0 sm:rounded-2xl sm:border sm:px-5 sm:py-3">
        <div className="mx-auto grid max-w-[1600px] grid-cols-4 gap-1.5 sm:grid-cols-6 sm:items-center sm:gap-3">
          <Summary label="Customers" value={customers.length} />
          <Summary label="Entries" value={totals.activeCustomers} />
          <Summary label="Jars" value={totals.jars} />
          <Summary label="Amount" value={money(totals.amount)} highlight />

          <div className="col-span-4 flex items-center gap-2 sm:col-span-2 sm:justify-end">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                disabled={saving}
                className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white px-3.5 text-xs font-semibold text-[#20223A] transition hover:bg-[#FAF9F5] disabled:opacity-50 sm:h-11 sm:px-4 sm:text-sm"
              >{amritStaticT("Cancel")}</button>
            )}

            <button
              type="submit"
              disabled={submitDisabled}
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 text-xs font-bold text-white shadow-md shadow-indigo-950/15 transition hover:bg-[#4338CA] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:h-11 sm:flex-initial sm:px-6 sm:text-sm"
            >
              {saving ? (
                <RefreshCw size={15} className="animate-spin" />
              ) : (
                <Save size={15} />
              )}
              <span>
                {saving ? "Submitting..." : "Submit All Deliveries"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

function QuantityControl({
  label,
  value,
  onDecrease,
  onIncrease,
  onChange,
  disabled = false,
  accent = "default",
}) {
  return (
    <div
      className={`min-w-0 rounded-xl border p-1.5 ${
        disabled
          ? "border-[#E6E3DC]/60 bg-slate-100/70 opacity-60"
          : "border-[#E6E3DC] bg-white"
      }`}
    >
      <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <div className="flex h-8.5 items-center overflow-hidden rounded-lg border border-[#E6E3DC] bg-[#FAF9F5]/60">
        <button
          type="button"
          disabled={disabled}
          onClick={onDecrease}
          className="flex h-8.5 w-8 shrink-0 items-center justify-center text-[#20223A] transition hover:bg-indigo-50 hover:text-[#4F46E5] disabled:cursor-not-allowed"
          aria-label={`Decrease ${label}`}
        >
          <Minus size={13} />
        </button>

        <input
          type="number"
          min="0"
          step="1"
          inputMode="numeric"
          disabled={disabled}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`h-8.5 w-full min-w-0 border-0 bg-transparent p-0 text-center text-xs font-extrabold tabular-nums outline-none sm:text-sm ${
            accent === "indigo" && Number(value) > 0
              ? "text-[#4F46E5]"
              : "text-[#20223A]"
          }`}
          aria-label={label}
        />

        <button
          type="button"
          disabled={disabled}
          onClick={onIncrease}
          className="flex h-8.5 w-8 shrink-0 items-center justify-center text-[#20223A] transition hover:bg-indigo-50 hover:text-[#4F46E5] disabled:cursor-not-allowed"
          aria-label={`Increase ${label}`}
        >
          <Plus size={13} />
        </button>
      </div>
    </div>
  );
}

function Summary({ label, value, highlight = false }) {
  return (
    <div
      className={`min-w-0 rounded-xl border px-2 py-1.5 sm:px-3 sm:py-2 ${
        highlight
          ? "border-[#20223A] bg-[#20223A] text-white"
          : "border-[#E6E3DC] bg-[#FAF9F5] text-[#20223A]"
      }`}
    >
      <p
        className={`truncate text-[9px] font-bold uppercase leading-tight tracking-tight sm:text-[10px] ${
          highlight ? "text-indigo-200" : "text-slate-500"
        }`}
      >
        {label}
      </p>
      <p
        className={`mt-0.5 truncate text-xs font-extrabold tabular-nums leading-tight sm:text-sm ${
          highlight ? "text-emerald-400" : "text-[#20223A]"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
