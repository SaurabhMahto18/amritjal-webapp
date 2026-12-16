import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Droplets,
  IndianRupee,
  Package,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

import deliveryService from "../services/deliveryService";

const getCurrentMonth = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

const getMinMonth = () => {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() - 11);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

const getEditableMinMonth = () => {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() - 5);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

const normalizeId = (value) =>
  value === null || value === undefined ? "" : String(value);

const getToday = () => {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

const getDaysInMonth = (month) => {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(year, monthNumber, 0).getDate();
};

const makeDate = (month, day) => `${month}-${String(day).padStart(2, "0")}`;

const formatMoney = (value) =>
  new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const getShiftLabel = (shift) => {
  if (shift === "morning") return "Morning";
  if (shift === "afternoon") return "Afternoon";
  if (shift === "evening") return "Evening";
  if (shift === "night") return "Night";
  return "Other";
};

const cellInputClass =
  "h-9 w-[44px] rounded-lg border border-[#E6E3DC] bg-white text-center text-xs font-bold tabular-nums text-[#20223A] outline-none transition focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100/80 disabled:text-slate-400 sm:h-10 sm:w-[48px] sm:text-sm";

const CUSTOMER_PAGE_SIZE = 5;

function createCustomerEntries(plans, customerDeliveries, month, dayCount, shift) {
  const result = {};

  plans.forEach((plan) => {
    const prodKey = normalizeId(plan.productId);
    result[prodKey] = {};
    for (let day = 1; day <= dayCount; day += 1) {
      result[prodKey][day] = { delivered: 0, returned: 0, unitPrice: null };
    }
  });

  customerDeliveries.forEach((delivery) => {
    if (
      !delivery.date?.startsWith(`${month}-`) ||
      (delivery.shift || "morning") !== shift
    ) {
      return;
    }

    const day = Number(delivery.date.slice(-2));
    (delivery.items || []).forEach((item) => {
      const prodKey = normalizeId(item.productId);
      if (!result[prodKey] || !result[prodKey][day]) return;

      result[prodKey][day] = {
        delivered: Number(item.quantity || 0),
        returned: Number(item.returned || 0),
        unitPrice: Number(item.unitPrice || 0),
      };
    });
  });

  return result;
}

function normalizeCustomerPlanRows(targetCustomers, plansByCustomer, products) {
  const productMap = new Map(
    products.map((product) => [normalizeId(product.id), product])
  );
  const normalized = {};

  targetCustomers.forEach((customer) => {
    const customerKey = normalizeId(customer.id);
    const rawPlans =
      plansByCustomer?.[customer.id] || plansByCustomer?.[customerKey] || [];

    normalized[customerKey] = rawPlans
      .filter((plan) => productMap.has(normalizeId(plan.product_id)))
      .map((plan) => {
        const product = productMap.get(normalizeId(plan.product_id));
        return {
          productId: plan.product_id,
          productName: product.name,
          isReturnable: Boolean(product.is_returnable_jar),
          rate: Number(plan.unit_price || 0),
        };
      });
  });

  return normalized;
}

export default function BulkDeliveryPage() {
  useEffect(() => {
    const previousTitle = document.title;
    const descriptionMeta = document.querySelector('meta[name="description"]');
    const robotsMeta = document.querySelector('meta[name="robots"]');
    const previousDescription = descriptionMeta?.getAttribute("content");
    const previousRobots = robotsMeta?.getAttribute("content");

    document.title = "Monthly Bulk Deliveries | Amrit Jal";

    const description = descriptionMeta || document.createElement("meta");
    description.name = "description";
    description.content =
      "Manage monthly customer-wise water delivery entries, jar returns and delivery quantities in Amrit Jal.";
    if (!descriptionMeta) document.head.appendChild(description);

    const robots = robotsMeta || document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex, nofollow";
    if (!robotsMeta) document.head.appendChild(robots);

    return () => {
      document.title = previousTitle;
      if (descriptionMeta) descriptionMeta.setAttribute("content", previousDescription || "");
      else description.remove();
      if (robotsMeta) robotsMeta.setAttribute("content", previousRobots || "");
      else robots.remove();
    };
  }, []);

  const [customers, setCustomers] = useState([]);
  const [customersLoading, setCustomersLoading] = useState(true);
  const [customersError, setCustomersError] = useState("");

  const [products, setProducts] = useState([]);
  const [groups, setGroups] = useState([]);
  const [lookupsError, setLookupsError] = useState("");
  const [groupMap, setGroupMap] = useState({});
  const [deliveries, setDeliveries] = useState([]);
  const [deliveriesLoading, setDeliveriesLoading] = useState(true);
  const [deliveriesError, setDeliveriesError] = useState("");

  const [customerBalances, setCustomerBalances] = useState({});
  const [balancesLoading, setBalancesLoading] = useState(true);

  const [customerPlans, setCustomerPlans] = useState({});
  const [loadedPlanIds, setLoadedPlanIds] = useState([]);
  const [plansError, setPlansError] = useState("");
  const [entries, setEntries] = useState({});
  const [dirtyCells, setDirtyCells] = useState({});

  const [month, setMonth] = useState(getCurrentMonth());
  const [shift, setShift] = useState("morning");
  const [groupId, setGroupId] = useState("");
  const [search, setSearch] = useState("");
  const [customerPage, setCustomerPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [plansLoading, setPlansLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const dayCount = useMemo(() => getDaysInMonth(month), [month]);
  const monthStart = `${month}-01`;
  const monthEnd = `${month}-${String(dayCount).padStart(2, "0")}`;

  const today = getToday();
  const editableMinMonth = getEditableMinMonth();
  const isMonthEditable = month >= editableMinMonth && month <= getCurrentMonth();

  const hasUnsavedChanges = useMemo(
    () => Object.keys(dirtyCells).length > 0,
    [dirtyCells]
  );

  useEffect(() => {
    let active = true;
    async function loadCustomers() {
      setCustomersLoading(true);
      setCustomersError("");
      try {
        const data = await deliveryService.getCustomers();
        if (active) setCustomers(data || []);
      } catch (err) {
        if (active) setCustomersError(err?.message || "Unable to load customers.");
      } finally {
        if (active) setCustomersLoading(false);
      }
    }
    loadCustomers();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadLookups() {
      setLoading(true);
      setLookupsError("");
      try {
        const [productData, groupData, groupMapping] = await Promise.all([
          deliveryService.getProducts(),
          deliveryService.getGroups(),
          deliveryService.getCustomerGroupMap(),
        ]);
        if (!active) return;
        setProducts(productData || []);
        setGroups(groupData || []);
        setGroupMap(groupMapping || {});
      } catch (err) {
        if (active) {
          const message = err?.message || "Unable to load products and customer groups.";
          setLookupsError(message);
          setError(message);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadLookups();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadDeliveries() {
      setDeliveriesLoading(true);
      setDeliveriesError("");
      try {
        const data = await deliveryService.getAll();
        if (active) setDeliveries(data || []);
      } catch (err) {
        if (active) {
          const message = err?.message || "Unable to load delivery history.";
          setDeliveriesError(message);
          setError((previous) => previous || message);
        }
      } finally {
        if (active) setDeliveriesLoading(false);
      }
    }
    loadDeliveries();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadCustomerBalances() {
      setBalancesLoading(true);
      try {
        const balanceData = await deliveryService.getCustomerBalances();
        if (active) setCustomerBalances(balanceData || {});
      } catch (err) {
        if (active) {
          setError((previous) => previous || err?.message || "Unable to load customer balances.");
        }
      } finally {
        if (active) setBalancesLoading(false);
      }
    }
    loadCustomerBalances();
    return () => { active = false; };
  }, []);

  const deliveriesByCustomer = useMemo(() => {
    const map = {};
    deliveries.forEach((delivery) => {
      const customerId = normalizeId(delivery.customerId);
      if (!customerId) return;
      if (!map[customerId]) map[customerId] = [];
      map[customerId].push(delivery);
    });
    return map;
  }, [deliveries]);

  const customerJarBalances = useMemo(() => {
    const returnableProductIds = new Set(
      products
        .filter((product) => product.is_returnable_jar)
        .map((product) => normalizeId(product.id))
    );
    const jarBalances = {};
    deliveries.forEach((delivery) => {
      const customerId = normalizeId(delivery.customerId);
      if (!customerId) return;
      (delivery.items || []).forEach((item) => {
        if (!returnableProductIds.has(normalizeId(item.productId))) return;
        jarBalances[customerId] =
          (jarBalances[customerId] || 0) +
          Number(item.quantity || 0) -
          Number(item.returned || 0);
      });
    });
    return jarBalances;
  }, [deliveries, products]);

  const visibleCustomers = useMemo(() => {
    const query = search.trim().replace(/\s+/g, " ").toLowerCase();
    return customers
      .filter((customer) => {
        const mappedGroupId =
          groupMap[customer.id]?.id ?? groupMap[normalizeId(customer.id)]?.id;
        const customerGroupId =
          mappedGroupId ?? customer.group_id ?? customer.customer_group_id ?? "";
        const matchesGroup =
          !groupId || normalizeId(customerGroupId) === normalizeId(groupId);

        const searchable = [
          customer.name,
          customer.phone,
          customer.area,
          customer.address,
          customer.code,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return matchesGroup && (!query || searchable.includes(query));
      })
      .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
  }, [customers, groupId, groupMap, search]);

  const totalCustomerPages = Math.max(
    1,
    Math.ceil(visibleCustomers.length / CUSTOMER_PAGE_SIZE)
  );

  const paginatedCustomers = useMemo(() => {
    const startIndex = (customerPage - 1) * CUSTOMER_PAGE_SIZE;
    return visibleCustomers.slice(startIndex, startIndex + CUSTOMER_PAGE_SIZE);
  }, [visibleCustomers, customerPage]);

  const currentPagePlansReady = paginatedCustomers.every((customer) =>
    loadedPlanIds.includes(normalizeId(customer.id))
  );

  const registerLoading =
    loading || customersLoading || plansLoading || !currentPagePlansReady;
  const registerUnavailable = Boolean(
    deliveriesError || plansError || lookupsError
  );

  useEffect(() => {
    setCustomerPage(1);
  }, [groupId, search]);

  useEffect(() => {
    if (customerPage > totalCustomerPages) {
      setCustomerPage(totalCustomerPages);
    }
  }, [customerPage, totalCustomerPages]);

  useEffect(() => {
    let active = true;

    async function loadVisibleCustomerPlans() {
      if (customersLoading || loading) return;
      if (!paginatedCustomers.length) {
        setPlansLoading(false);
        return;
      }

      const missingCustomers = paginatedCustomers.filter(
        (customer) => !loadedPlanIds.includes(normalizeId(customer.id))
      );

      if (!missingCustomers.length) {
        setPlansError("");
        setPlansLoading(false);
        return;
      }

      if (!products.length) {
        const ids = missingCustomers.map((customer) => normalizeId(customer.id));
        setLoadedPlanIds((previous) => [...new Set([...previous, ...ids])]);
        setCustomerPlans((previous) => {
          const next = { ...previous };
          ids.forEach((id) => {
            if (!next[id]) next[id] = [];
          });
          return next;
        });
        setPlansLoading(false);
        return;
      }

      const missingIds = missingCustomers.map((customer) => customer.id);
      setPlansLoading(true);
      setPlansError("");

      try {
        const plansByCustomer =
          await deliveryService.getCustomerRatePlansForCustomers(
            missingIds,
            monthEnd,
            monthStart
          );

        if (!active) return;

        const normalized = normalizeCustomerPlanRows(
          missingCustomers,
          plansByCustomer,
          products
        );

        setCustomerPlans((previous) => {
          const next = { ...previous };
          missingCustomers.forEach((customer) => {
            const customerId = normalizeId(customer.id);
            const savedPlans = normalized[customerId] || [];
            const manualPlans = (previous[customerId] || []).filter(
              (plan) =>
                plan.isOtherProduct &&
                !savedPlans.some(
                  (saved) => normalizeId(saved.productId) === normalizeId(plan.productId)
                )
            );
            next[customerId] = [...savedPlans, ...manualPlans];
          });
          return next;
        });

        setLoadedPlanIds((previous) => [
          ...new Set([...previous, ...missingIds.map(normalizeId)]),
        ]);
      } catch (err) {
        if (active) {
          const message = err?.message || "Unable to load customer product rate plans.";
          setPlansError(message);
          setError(message);
        }
      } finally {
        if (active) setPlansLoading(false);
      }
    }

    loadVisibleCustomerPlans();
    return () => { active = false; };
  }, [
    paginatedCustomers,
    loadedPlanIds,
    customersLoading,
    products,
    loading,
    monthStart,
    monthEnd,
  ]);

  useEffect(() => {
    if (
      customersLoading ||
      loading ||
      !paginatedCustomers.length ||
      !currentPagePlansReady
    ) {
      return;
    }

    setEntries((previous) => {
      const merged = { ...previous };

      paginatedCustomers.forEach((customer) => {
        const customerId = normalizeId(customer.id);
        const serverEntries = createCustomerEntries(
          customerPlans[customerId] || [],
          deliveriesByCustomer[customerId] || [],
          month,
          dayCount,
          shift
        );

        const previousCustomerEntries = previous[customerId] || {};
        const customerDirtyCells = dirtyCells[customerId] || {};
        const nextCustomerEntries = {};

        Object.entries(serverEntries).forEach(([productId, dayMap]) => {
          const previousProductEntries = previousCustomerEntries[productId] || {};
          const productDirtyCells = customerDirtyCells[productId] || {};
          const nextDayMap = {};

          Object.entries(dayMap).forEach(([day, serverCell]) => {
            const previousCell = previousProductEntries[day] || {};
            const dirtyFields = productDirtyCells[day] || {};
            nextDayMap[day] = {
              ...serverCell,
              ...(dirtyFields.delivered ? { delivered: previousCell.delivered } : {}),
              ...(dirtyFields.returned ? { returned: previousCell.returned } : {}),
            };
          });

          nextCustomerEntries[productId] = nextDayMap;
        });

        Object.entries(previousCustomerEntries).forEach(([productId, dayMap]) => {
          if (!nextCustomerEntries[productId]) {
            nextCustomerEntries[productId] = dayMap;
          }
        });

        merged[customerId] = nextCustomerEntries;
      });

      return merged;
    });
  }, [
    paginatedCustomers,
    customersLoading,
    loading,
    currentPagePlansReady,
    customerPlans,
    deliveriesByCustomer,
    dirtyCells,
    month,
    dayCount,
    shift,
  ]);

  const existingDeliveriesByCustomer = useMemo(() => {
    const map = {};
    deliveries.forEach((delivery) => {
      if (
        !delivery.date?.startsWith(`${month}-`) ||
        (delivery.shift || "morning") !== shift
      ) {
        return;
      }
      const customerId = normalizeId(delivery.customerId);
      const day = Number(delivery.date.slice(-2));
      if (!map[customerId]) map[customerId] = {};
      map[customerId][day] = delivery;
    });
    return map;
  }, [deliveries, month, shift]);

  function addOtherProduct(rawCustomerId, productId) {
    if (!productId) return;
    const customerId = normalizeId(rawCustomerId);
    const product = products.find(
      (item) => normalizeId(item.id) === normalizeId(productId)
    );
    if (!product) return;

    const prodKey = normalizeId(product.id);
    const currentPlans = customerPlans[customerId] || [];
    if (currentPlans.some((plan) => normalizeId(plan.productId) === prodKey)) return;

    const newPlan = {
      productId: product.id,
      productName: product.name,
      isReturnable: Boolean(product.is_returnable_jar),
      rate: Number(product.sale_price || 0),
      isOtherProduct: true,
    };

    setCustomerPlans((previous) => ({
      ...previous,
      [customerId]: [...(previous[customerId] || []), newPlan],
    }));

    setEntries((previous) => {
      const productDays = {};
      for (let day = 1; day <= dayCount; day += 1) {
        productDays[day] = { delivered: 0, returned: 0, unitPrice: null };
      }

      (deliveriesByCustomer[customerId] || [])
        .filter(
          (delivery) =>
            delivery.date?.startsWith(`${month}-`) &&
            (delivery.shift || "morning") === shift
        )
        .forEach((delivery) => {
          const day = Number(delivery.date.slice(-2));
          (delivery.items || []).forEach((item) => {
            if (normalizeId(item.productId) === prodKey && productDays[day]) {
              productDays[day] = {
                delivered: Number(item.quantity || 0),
                returned: Number(item.returned || 0),
                unitPrice: Number(item.unitPrice ?? product.sale_price ?? 0),
              };
            }
          });
        });

      return {
        ...previous,
        [customerId]: {
          ...previous[customerId],
          [prodKey]: productDays,
        },
      };
    });

    setError("");
    setSuccess("");
  }

  function updateCell(rawCustomerId, rawProductId, day, field, value) {
    const customerId = normalizeId(rawCustomerId);
    const productId = normalizeId(rawProductId);
    const nextValue =
      value === "" ? "" : Math.max(0, Math.floor(Number(value) || 0));

    setEntries((previous) => ({
      ...previous,
      [customerId]: {
        ...previous[customerId],
        [productId]: {
          ...previous[customerId]?.[productId],
          [day]: {
            ...previous[customerId]?.[productId]?.[day],
            [field]: nextValue,
          },
        },
      },
    }));

    setDirtyCells((previous) => ({
      ...previous,
      [customerId]: {
        ...previous[customerId],
        [productId]: {
          ...previous[customerId]?.[productId],
          [day]: {
            ...previous[customerId]?.[productId]?.[day],
            [field]: true,
          },
        },
      },
    }));

    setError("");
    setSuccess("");
  }

  function getCustomerTotals(rawCustomerId) {
    const customerId = normalizeId(rawCustomerId);
    const plans = customerPlans[customerId] || [];
    const customerEntry = entries[customerId] || {};

    return plans.reduce(
      (total, plan) => {
        const prodKey = normalizeId(plan.productId);
        for (let day = 1; day <= dayCount; day += 1) {
          const cell = customerEntry[prodKey]?.[day] || {};
          const rate = Number(cell.unitPrice ?? plan.rate);
          total.delivered += Number(cell.delivered || 0);
          total.returned += Number(cell.returned || 0);
          total.amount += Number(cell.delivered || 0) * rate;
        }
        return total;
      },
      { delivered: 0, returned: 0, amount: 0 }
    );
  }

  async function refreshSavedData() {
    const [refreshed, updatedBalances] = await Promise.all([
      deliveryService.getAll(),
      deliveryService.getCustomerBalances(),
    ]);
    setDeliveries(refreshed || []);
    setCustomerBalances(updatedBalances || {});
    setDirtyCells({});
  }

  async function handleSaveAll() {
    setError("");
    setSuccess("");

    if (registerLoading || deliveriesLoading || registerUnavailable) {
      setError(
        deliveriesError
          ? "Delivery history could not be loaded. Refresh the page before saving."
          : plansError
          ? "Customer rate plans could not be loaded. Refresh the page before saving."
          : lookupsError
          ? "Product and group data could not be loaded. Refresh the page before saving."
          : "Customer delivery data is still loading. Please try again in a moment."
      );
      return;
    }

    if (!visibleCustomers.length) {
      setError("No customers found for the selected filters.");
      return;
    }

    if (!isMonthEditable) {
      setError(
        `This month is view-only. Bulk entries can be edited only from ${editableMinMonth} through ${getCurrentMonth()}.`
      );
      return;
    }

    setSaving(true);
    let saved = 0;
    const failures = [];

    try {
      let allPlans = { ...customerPlans };
      const missingCustomers = visibleCustomers.filter(
        (customer) => !loadedPlanIds.includes(normalizeId(customer.id))
      );

      if (missingCustomers.length) {
        const plansByCustomer =
          await deliveryService.getCustomerRatePlansForCustomers(
            missingCustomers.map((customer) => customer.id),
            monthEnd,
            monthStart
          );
        const normalized = normalizeCustomerPlanRows(
          missingCustomers,
          plansByCustomer,
          products
        );

        missingCustomers.forEach((customer) => {
          const customerId = normalizeId(customer.id);
          const savedPlans = normalized[customerId] || [];
          const manualPlans = (customerPlans[customerId] || []).filter(
            (plan) =>
              plan.isOtherProduct &&
              !savedPlans.some(
                (savedPlan) =>
                  normalizeId(savedPlan.productId) === normalizeId(plan.productId)
              )
          );
          allPlans[customerId] = [...savedPlans, ...manualPlans];
        });

        setCustomerPlans((previous) => ({ ...previous, ...allPlans }));
        setLoadedPlanIds((previous) => [
          ...new Set([
            ...previous,
            ...missingCustomers.map((customer) => normalizeId(customer.id)),
          ]),
        ]);
      }

      const pending = [];

      for (const customer of visibleCustomers) {
        const customerId = normalizeId(customer.id);
        const plans = allPlans[customerId] || [];
        const existingDays = existingDeliveriesByCustomer[customerId] || {};
        if (!plans.length) continue;

        const baselineEntries = createCustomerEntries(
          plans,
          deliveriesByCustomer[customerId] || [],
          month,
          dayCount,
          shift
        );
        const currentEntries = entries[customerId] || {};
        const customerEntry = { ...baselineEntries };

        Object.entries(currentEntries).forEach(([productId, dayMap]) => {
          customerEntry[productId] = {
            ...(customerEntry[productId] || {}),
            ...dayMap,
          };
        });

        for (let day = 1; day <= dayCount; day += 1) {
          const date = makeDate(month, day);
          if (date > today) continue;

          const existingDelivery = existingDays[day];
          const items = [];
          let hasQuantity = false;

          for (const plan of plans) {
            const prodKey = normalizeId(plan.productId);
            const cell = customerEntry[prodKey]?.[day] || {};
            const quantity = Number(cell.delivered || 0);
            const returned = Number(cell.returned || 0);
            const unitPrice = Number(cell.unitPrice ?? plan.rate);

            if (
              !Number.isInteger(quantity) ||
              !Number.isInteger(returned) ||
              quantity < 0 ||
              returned < 0 ||
              !Number.isFinite(unitPrice) ||
              unitPrice < 0
            ) {
              setError(`${customer.name}, day ${day}: invalid quantity or rate.`);
              return;
            }

            if (!plan.isReturnable && returned > 0) {
              setError(
                `${customer.name}, ${plan.productName}: this product does not accept jar returns.`
              );
              return;
            }

            if (returned > quantity) {
              setError(
                `${customer.name}, day ${day}: returned quantity cannot exceed delivered quantity.`
              );
              return;
            }

            if (quantity > 0) hasQuantity = true;

            items.push({
              productId: plan.productId,
              quantity,
              returned,
              unitPrice,
            });
          }

          if (existingDelivery || hasQuantity) {
            pending.push({ customer, date, items });
          }
        }
      }

      if (!pending.length) {
        setError("There are no delivery entries to save.");
        return;
      }

      for (const entry of pending) {
        try {
          await deliveryService.saveBulkDeliveryDay({
            customerId: entry.customer.id,
            date: entry.date,
            shift,
            notes: `Monthly bulk entry - ${month}`,
            items: entry.items,
          });
          saved += 1;
        } catch (err) {
          failures.push(
            `${entry.customer.name} (${entry.date}): ${err.message || "Save failed"}`
          );
        }
      }

      await refreshSavedData();

      if (saved) {
        setSuccess(`${saved} daily delivery record(s) saved/updated successfully.`);
      }
      if (failures.length) {
        setError(
          `${failures.length} record(s) failed. ${failures.slice(0, 4).join(" | ")}`
        );
      }
    } catch (err) {
      setError(err?.message || "Unable to save monthly delivery entries.");
    } finally {
      setSaving(false);
    }
  }

  function renderQuantityInput(rawCustomerId, plan, day, field) {
    const customerId = normalizeId(rawCustomerId);
    const prodKey = normalizeId(plan.productId);
    const value = entries[customerId]?.[prodKey]?.[day]?.[field] ?? 0;

    const date = makeDate(month, day);
    const isFutureDate = date > today;
    const isOutsideEditWindow = month < editableMinMonth;

    return (
      <input
        type="number"
        min="0"
        step="1"
        inputMode="numeric"
        aria-label={`${plan.productName} ${field} day ${day}`}
        value={value}
        disabled={
          isFutureDate ||
          isOutsideEditWindow ||
          saving ||
          registerLoading ||
          registerUnavailable
        }
        onChange={(event) =>
          updateCell(customerId, prodKey, day, field, event.target.value)
        }
        className={cellInputClass}
      />
    );
  }

  const saveDisabled =
    saving ||
    loading ||
    customersLoading ||
    deliveriesLoading ||
    plansLoading ||
    !currentPagePlansReady ||
    registerUnavailable ||
    !visibleCustomers.length ||
    !isMonthEditable;

  return (
    <main className="min-h-screen bg-[#FAF9F5] px-2.5 py-2.5 pb-24 text-[#20223A] sm:px-5 sm:py-5 md:pb-8 lg:px-8">
      <div className="mx-auto max-w-[1800px] space-y-3 sm:space-y-4">
        {/* COMPACT FILTER & ACTION BAR */}
        <section className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs">
          <div className="flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
                <SlidersHorizontal size={18} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-[#20223A]">
                    Monthly Register Controls
                  </h2>
                  {hasUnsavedChanges && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      Unsaved edits
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-slate-500">
                  {visibleCustomers.length} customers ·{" "}
                  {new Date(`${month}-01T00:00:00`).toLocaleDateString("en-IN", {
                    month: "short",
                    year: "numeric",
                  })}{" "}
                  · {getShiftLabel(shift)}
                  {groupId ? " · Filtered group" : ""}
                </p>
              </div>
            </div>

            <div className="flex w-full items-center gap-2 sm:w-auto">
              <button
                type="button"
                onClick={() => setFiltersOpen((open) => !open)}
                aria-expanded={filtersOpen}
                className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition sm:flex-none sm:px-3.5 sm:text-sm ${
                  filtersOpen || groupId || search
                    ? "border-indigo-200 bg-indigo-50 text-[#4F46E5]"
                    : "border-[#E6E3DC] bg-white text-[#20223A] hover:bg-[#FAF9F5]"
                }`}
              >
                <Search size={15} />
                <span>{filtersOpen ? "Hide Filters" : "Filters"}</span>
                {filtersOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>

              <button
                type="button"
                onClick={handleSaveAll}
                disabled={saveDisabled}
                className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none sm:text-sm"
              >
                {saving ? (
                  <RefreshCw size={15} className="animate-spin" />
                ) : (
                  <Save size={15} />
                )}
                <span className="whitespace-nowrap">
                  {saving ? "Saving..." : "Save All"}
                </span>
              </button>
            </div>
          </div>

          {filtersOpen && (
            <div className="grid grid-cols-2 gap-2.5 border-t border-[#E6E3DC] bg-[#FAF9F5]/80 p-3 sm:gap-3 sm:p-4 lg:grid-cols-4">
              <label className="block min-w-0">
                <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Delivery Month
                </span>
                <input
                  type="month"
                  value={month}
                  min={getMinMonth()}
                  max={getCurrentMonth()}
                  onChange={(event) => {
                    setMonth(event.target.value);
                    setEntries({});
                    setDirtyCells({});
                    setLoadedPlanIds([]);
                    setPlansError("");
                    setError("");
                    setSuccess("");
                  }}
                  className="h-10 w-full min-w-0 rounded-xl border border-[#E6E3DC] bg-white px-2.5 text-xs font-semibold text-[#20223A] outline-none focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 sm:text-sm"
                />
                <span className="mt-1 block text-[10px] text-slate-400">
                  View: 12m · Edit: last 6m
                </span>
              </label>

              <label className="block min-w-0">
                <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Delivery Shift
                </span>
                <select
                  value={shift}
                  onChange={(event) => {
                    setShift(event.target.value);
                    setEntries({});
                    setDirtyCells({});
                    setError("");
                    setSuccess("");
                  }}
                  className="h-10 w-full min-w-0 rounded-xl border border-[#E6E3DC] bg-white px-2.5 text-xs font-semibold text-[#20223A] outline-none focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 sm:text-sm"
                >
                  <option value="morning">Morning</option>
                  <option value="afternoon">Afternoon</option>
                  <option value="evening">Evening</option>
                  <option value="night">Night</option>
                </select>
              </label>

              <label className="block min-w-0">
                <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Customer Group
                </span>
                <select
                  value={groupId}
                  onChange={(event) => setGroupId(event.target.value)}
                  className="h-10 w-full min-w-0 rounded-xl border border-[#E6E3DC] bg-white px-2.5 text-xs font-semibold text-[#20223A] outline-none focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 sm:text-sm"
                >
                  <option value="">All Groups</option>
                  {groups.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block min-w-0">
                <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Search Customer
                </span>
                <div className="relative">
                  <Search
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    aria-label="Search customers by name, phone, area or customer code"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Name, phone, area..."
                    className="h-10 w-full min-w-0 rounded-xl border border-[#E6E3DC] bg-white pl-9 pr-3 text-xs text-[#20223A] outline-none placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 sm:text-sm"
                  />
                </div>
              </label>

              <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E3DC]/70 pt-2.5 lg:col-span-4">
                <span className="text-xs text-slate-500">
                  <strong className="text-[#20223A]">
                    {visibleCustomers.length}
                  </strong>{" "}
                  customer(s) match selected filters
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const nextMonth = getCurrentMonth();
                    const monthChanged = month !== nextMonth;
                    const shiftChanged = shift !== "morning";
                    setGroupId("");
                    setSearch("");
                    if (monthChanged || shiftChanged) {
                      setEntries({});
                      setDirtyCells({});
                    }
                    if (monthChanged) {
                      setLoadedPlanIds([]);
                      setPlansError("");
                      setMonth(nextMonth);
                    }
                    setShift("morning");
                    setFiltersOpen(false);
                  }}
                  className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-white px-3 text-xs font-semibold text-[#4F46E5] transition hover:bg-indigo-50"
                >
                  <RotateCcw size={13} /> Reset filters
                </button>
              </div>
            </div>
          )}
        </section>

        {/* ALERTS */}
        {!isMonthEditable && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800 sm:text-sm"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>
              Viewing historical month (read-only). Only the last 6 months can
              be edited.
            </span>
          </div>
        )}

        {(error || customersError) && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 sm:text-sm"
          >
            <div className="flex items-start gap-2">
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <span>{error || customersError}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setError("");
                setCustomersError("");
              }}
              aria-label="Dismiss error"
              className="shrink-0 text-rose-700 hover:text-rose-900"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800 sm:text-sm"
          >
            <div className="flex items-start gap-2">
              <CheckCircle2
                size={17}
                className="mt-0.5 shrink-0 text-emerald-600"
              />
              <span>{success}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccess("")}
              aria-label="Dismiss success"
              className="shrink-0 text-emerald-700 hover:text-emerald-900"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* CUSTOMER MONTHLY CARDS */}
        {customersLoading ? (
          <div className="rounded-2xl border border-[#E6E3DC] bg-white p-14 text-center text-slate-500 shadow-2xs">
            <RefreshCw className="mx-auto mb-3 animate-spin text-[#4F46E5]" />
            <p className="text-xs font-semibold sm:text-sm">
              Loading customer monthly registers...
            </p>
          </div>
        ) : !visibleCustomers.length ? (
          <div className="rounded-2xl border border-dashed border-[#E6E3DC] bg-white p-12 text-center">
            <Search className="mx-auto mb-3 text-slate-400" size={28} />
            <h2 className="font-bold text-[#20223A]">No customers found</h2>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Try changing the group or search filters.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {paginatedCustomers.map((customer) => {
              const customerId = normalizeId(customer.id);
              const plans = customerPlans[customerId] || [];
              const totals = getCustomerTotals(customerId);
              const jarBalance = customerJarBalances[customerId] || 0;
              const due = Number(
                customerBalances[customer.id] ??
                  customerBalances[customerId] ??
                  0
              );

              const groupName =
                groupMap[customer.id]?.name ||
                groupMap[customerId]?.name ||
                groups.find(
                  (group) =>
                    normalizeId(group.id) ===
                    normalizeId(customer.group_id ?? customer.customer_group_id)
                )?.name ||
                "No Group";

              return (
                <section
                  key={customerId}
                  className="grid min-w-0 grid-cols-1 gap-2.5 rounded-2xl border border-[#E6E3DC] bg-white p-2.5 shadow-2xs sm:gap-3.5 sm:p-3.5 lg:grid-cols-[260px_minmax(0,1fr)]"
                >
                  {/* CUSTOMER SUMMARY SIDEBAR */}
                  <aside className="h-fit min-w-0 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5]/80 p-3 sm:rounded-2xl sm:p-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-base font-extrabold text-[#4F46E5] ring-1 ring-indigo-100 sm:size-12 sm:text-lg">
                        {customer.name?.charAt(0)?.toUpperCase() || "C"}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3
                          className="truncate text-sm font-bold text-[#20223A] sm:text-base"
                          title={customer.name}
                        >
                          {customer.name}
                        </h3>
                        <p className="truncate text-xs text-slate-500">
                          {customer.phone || customer.area || "Customer"}
                        </p>
                      </div>
                    </div>

                    <div className="my-2.5 border-t border-[#E6E3DC]" />

                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-xl border border-[#E6E3DC] bg-white p-2.5">
                        <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                          <Package size={12} className="text-[#4F46E5]" />
                          Unbal. Jar
                        </div>
                        <p className="mt-0.5 text-base font-extrabold tabular-nums text-[#20223A] sm:text-lg">
                          {deliveriesError
                            ? "—"
                            : deliveriesLoading
                            ? "..."
                            : jarBalance}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#E6E3DC] bg-white p-2.5">
                        <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                          <IndianRupee size={12} className="text-rose-500" />
                          Total Due
                        </div>
                        <p className="mt-0.5 truncate text-base font-extrabold tabular-nums text-rose-600 sm:text-lg">
                          {balancesLoading ? "..." : `₹${formatMoney(due)}`}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="truncate font-medium">{groupName}</span>
                      <span className="shrink-0 font-semibold text-[#20223A]">
                        {registerUnavailable
                          ? "—"
                          : registerLoading || deliveriesLoading
                          ? "..."
                          : `${totals.delivered} Del · ${totals.returned} Rec`}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between rounded-xl bg-[#20223A] px-3 py-2 text-xs text-white">
                      <span className="text-indigo-200">Month Bill</span>
                      <strong className="font-extrabold tabular-nums text-emerald-400">
                        {registerUnavailable
                          ? "—"
                          : registerLoading || deliveriesLoading
                          ? "..."
                          : `₹${formatMoney(totals.amount)}`}
                      </strong>
                    </div>
                  </aside>

                  {/* CUSTOMER MONTHLY REGISTER */}
                  <div className="min-w-0">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#4F46E5] sm:text-sm">
                        <CalendarDays size={15} />
                        <span>
                          {new Date(`${month}-01T00:00:00`).toLocaleDateString(
                            "en-IN",
                            { month: "short", year: "numeric" }
                          )}{" "}
                          · {getShiftLabel(shift)} · {groupName}
                        </span>
                      </div>
                      <span className="text-[11px] font-medium text-slate-400">
                        {dayCount} days · Swipe dates →
                      </span>
                    </div>

                    <div className="mb-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5]/80 p-2.5">
                      <label
                        className="text-xs font-bold text-[#20223A]"
                        htmlFor={`other-product-${customerId}`}
                      >
                        + Add Product
                      </label>
                      <select
                        id={`other-product-${customerId}`}
                        value=""
                        disabled={
                          !isMonthEditable ||
                          saving ||
                          registerLoading ||
                          registerUnavailable
                        }
                        onChange={(event) =>
                          addOtherProduct(customerId, event.target.value)
                        }
                        className="h-9 min-w-[200px] flex-1 rounded-xl border border-[#E6E3DC] bg-white px-3 text-xs font-medium text-[#20223A] outline-none focus:border-[#4F46E5] disabled:cursor-not-allowed disabled:bg-slate-100"
                      >
                        <option value="">Select other product...</option>
                        {products
                          .filter(
                            (product) =>
                              !plans.some(
                                (plan) =>
                                  normalizeId(plan.productId) ===
                                  normalizeId(product.id)
                              )
                          )
                          .map((product) => (
                            <option key={product.id} value={product.id}>
                              {product.name} · ₹{formatMoney(product.sale_price || 0)}
                            </option>
                          ))}
                      </select>
                    </div>

                    {registerUnavailable ? (
                      <div
                        role="alert"
                        className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 sm:text-sm"
                      >
                        {deliveriesError
                          ? "Delivery history could not be loaded. Reload the page before editing."
                          : plansError
                          ? "Customer product rate plans could not be loaded. Reload the page."
                          : "Product and customer group data could not be loaded. Reload the page."}
                      </div>
                    ) : registerLoading && !plans.length ? (
                      <div
                        role="status"
                        className="flex items-center gap-2 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] p-5 text-xs font-medium text-slate-500 sm:text-sm"
                      >
                        <RefreshCw size={15} className="animate-spin text-[#4F46E5]" />
                        Loading assigned products...
                      </div>
                    ) : !registerLoading && !plans.length ? (
                      <div className="rounded-xl border border-dashed border-amber-200 bg-amber-50/80 p-4 text-xs font-medium text-amber-800 sm:text-sm">
                        No products assigned to this customer. Use{" "}
                        <strong>+ Add Product</strong> above to add one.
                      </div>
                    ) : registerLoading ? (
                      <div
                        role="status"
                        className="flex items-center gap-2 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] p-5 text-xs font-medium text-slate-500 sm:text-sm"
                      >
                        <RefreshCw size={15} className="animate-spin text-[#4F46E5]" />
                        Preparing monthly delivery entries...
                      </div>
                    ) : (
                      <div
                        className="overflow-x-auto rounded-xl border border-[#E6E3DC] overscroll-x-contain touch-pan-x [scrollbar-width:thin]"
                        style={{ WebkitOverflowScrolling: "touch" }}
                      >
                        <div className="min-w-max">
                          {/* STICKY DATE HEADER ROW */}
                          <div className="flex bg-[#FAF9F5]">
                            <div className="sticky left-0 z-20 flex h-9 w-14 shrink-0 items-center justify-center border-b border-r border-[#E6E3DC] bg-[#FAF9F5] text-[10px] font-bold uppercase text-slate-400">
                              Day
                            </div>

                            {Array.from(
                              { length: dayCount },
                              (_, index) => index + 1
                            ).map((day) => {
                              const date = makeDate(month, day);
                              const isToday = date === today;
                              const isFuture = date > today;

                              return (
                                <div
                                  key={day}
                                  className={`flex h-9 w-[50px] shrink-0 items-center justify-center border-b border-r border-[#E6E3DC] text-xs sm:w-[54px] ${
                                    isToday
                                      ? "bg-[#4F46E5] font-extrabold text-white"
                                      : isFuture
                                      ? "bg-slate-100/70 text-slate-400"
                                      : "bg-[#FAF9F5] font-semibold text-[#20223A]"
                                  }`}
                                >
                                  {day}
                                </div>
                              );
                            })}

                            <div className="flex h-9 w-16 shrink-0 items-center justify-center border-b border-[#E6E3DC] bg-[#FAF9F5] text-[10px] font-bold uppercase text-slate-500">
                              Total
                            </div>
                          </div>

                          {/* PRODUCT SECTIONS */}
                          {plans.map((plan) => {
                            const prodKey = normalizeId(plan.productId);
                            const productEntry = entries[customerId]?.[prodKey] || {};

                            const deliveredTotal = Array.from(
                              { length: dayCount },
                              (_, index) =>
                                Number(productEntry[index + 1]?.delivered || 0)
                            ).reduce((sum, value) => sum + value, 0);

                            const returnedTotal = Array.from(
                              { length: dayCount },
                              (_, index) =>
                                Number(productEntry[index + 1]?.returned || 0)
                            ).reduce((sum, value) => sum + value, 0);

                            return (
                              <div key={prodKey}>
                                <div className="sticky left-0 z-10 flex items-center gap-2 border-b border-[#E6E3DC] bg-indigo-50/40 px-2.5 py-2 text-xs font-bold text-[#20223A] sm:text-sm">
                                  <Droplets
                                    size={14}
                                    className="shrink-0 text-[#4F46E5]"
                                  />
                                  <span>{plan.productName}</span>
                                  <span className="text-xs font-medium text-slate-500">
                                    · ₹{formatMoney(plan.rate)}/unit
                                    {plan.isOtherProduct ? " · Other" : ""}
                                  </span>
                                </div>

                                {/* DELIVERED ROW */}
                                <div className="flex bg-white">
                                  <div className="sticky left-0 z-10 flex w-14 shrink-0 items-center border-b border-r border-[#E6E3DC] bg-white px-2 text-xs font-bold text-emerald-700">
                                    Del.
                                  </div>

                                  {Array.from(
                                    { length: dayCount },
                                    (_, index) => index + 1
                                  ).map((day) => (
                                    <div
                                      key={day}
                                      className="flex h-10.5 w-[50px] shrink-0 items-center justify-center border-b border-r border-[#E6E3DC]/70 sm:h-11 sm:w-[54px]"
                                    >
                                      {renderQuantityInput(
                                        customerId,
                                        plan,
                                        day,
                                        "delivered"
                                      )}
                                    </div>
                                  ))}

                                  <div className="flex w-16 shrink-0 items-center justify-center border-b border-[#E6E3DC] bg-emerald-50/50 text-sm font-extrabold tabular-nums text-emerald-700">
                                    {deliveredTotal}
                                  </div>
                                </div>

                                {/* RETURNED ROW */}
                                <div className="flex bg-white">
                                  <div className="sticky left-0 z-10 flex w-14 shrink-0 items-center border-b border-r border-[#E6E3DC] bg-white px-2 text-xs font-bold text-slate-600">
                                    Rec.
                                  </div>

                                  {Array.from(
                                    { length: dayCount },
                                    (_, index) => index + 1
                                  ).map((day) => (
                                    <div
                                      key={day}
                                      className="flex h-10.5 w-[50px] shrink-0 items-center justify-center border-b border-r border-[#E6E3DC]/70 sm:h-11 sm:w-[54px]"
                                    >
                                      {plan.isReturnable ? (
                                        renderQuantityInput(
                                          customerId,
                                          plan,
                                          day,
                                          "returned"
                                        )
                                      ) : (
                                        <span className="text-slate-300">—</span>
                                      )}
                                    </div>
                                  ))}

                                  <div className="flex w-16 shrink-0 items-center justify-center border-b border-[#E6E3DC] bg-[#FAF9F5] text-sm font-extrabold tabular-nums text-[#20223A]">
                                    {returnedTotal}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* PAGINATION */}
        {!loading &&
          !customersLoading &&
          visibleCustomers.length > CUSTOMER_PAGE_SIZE && (
            <div className="flex flex-col gap-2.5 rounded-2xl border border-[#E6E3DC] bg-white p-3 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:px-4">
              <p className="text-xs text-slate-500">
                Showing{" "}
                <strong className="text-[#20223A]">
                  {(customerPage - 1) * CUSTOMER_PAGE_SIZE + 1}
                  {"–"}
                  {Math.min(
                    customerPage * CUSTOMER_PAGE_SIZE,
                    visibleCustomers.length
                  )}
                </strong>{" "}
                of{" "}
                <strong className="text-[#20223A]">
                  {visibleCustomers.length}
                </strong>{" "}
                customers
                {plansLoading && " · Loading rate plans..."}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCustomerPage((page) => Math.max(1, page - 1))
                  }
                  disabled={customerPage <= 1}
                  className="inline-flex h-9.5 flex-1 items-center justify-center gap-1 rounded-xl border border-[#E6E3DC] bg-white px-3.5 text-xs font-semibold text-[#20223A] transition hover:bg-[#FAF9F5] disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none sm:text-sm"
                >
                  <ChevronLeft size={15} /> Previous
                </button>

                <span className="min-w-16 text-center text-xs font-bold text-[#20223A]">
                  {customerPage} / {totalCustomerPages}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setCustomerPage((page) =>
                      Math.min(totalCustomerPages, page + 1)
                    )
                  }
                  disabled={customerPage >= totalCustomerPages}
                  className="inline-flex h-9.5 flex-1 items-center justify-center gap-1 rounded-xl border border-[#E6E3DC] bg-white px-3.5 text-xs font-semibold text-[#20223A] transition hover:bg-[#FAF9F5] disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none sm:text-sm"
                >
                  Next <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
      </div>

      {/* MOBILE STICKY SAVE BAR WHEN EDITS EXIST */}
      {hasUnsavedChanges && !saveDisabled && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E6E3DC] bg-white/95 p-2.5 backdrop-blur-xs md:hidden">
          <button
            type="button"
            onClick={handleSaveAll}
            disabled={saveDisabled}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-4 text-sm font-bold text-white shadow-md transition hover:bg-[#4338CA]"
          >
            <Save size={16} />
            Save Monthly Changes
          </button>
        </div>
      )}
    </main>
  );
}
