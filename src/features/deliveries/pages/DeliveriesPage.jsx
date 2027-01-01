import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Filter,
  IndianRupee,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  UserRound,
  X,
} from "lucide-react";

import useDeliveries from "../hooks/useDeliveries";
import DeliveryBulkEntry from "../components/DeliveryBulkEntry";
import deliveryService from "../services/deliveryService";

const today = () => {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const inputClass =
  "h-10 w-full rounded-xl border border-[#E6E3DC] bg-white px-3 text-xs text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 sm:h-10.5 sm:text-sm";

export default function DeliveriesPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const {
    deliveries,
    customers,
    employees,
    products,
    groups,
    balances,
    loading,
    error,
    refresh,
    deleteDelivery,
    getCustomerRatePlans,
  } = useDeliveries();

  const [dateFilter, setDateFilter] = useState(today());
  const [customerFilter, setCustomerFilter] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [shiftFilter, setShiftFilter] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [search, setSearch] = useState("");

  const [showFilters, setShowFilters] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [pageError, setPageError] = useState("");
  const [success, setSuccess] = useState("");
  const [groupMap, setGroupMap] = useState({});

  useEffect(() => {
    const previousTitle = document.title;
    const descriptionSelector = 'meta[name="description"]';
    const robotsSelector = 'meta[name="robots"]';
    const previousDescription = document.head.querySelector(descriptionSelector);
    const previousRobots = document.head.querySelector(robotsSelector);
    const description = previousDescription || document.createElement("meta");
    const robots = previousRobots || document.createElement("meta");
    const oldDescription = previousDescription?.getAttribute("content");
    const oldRobots = previousRobots?.getAttribute("content");

    document.title = "Deliveries | JalVyapar";
    description.setAttribute("name", "description");
    description.setAttribute(
      "content",
      "Manage daily customer water deliveries, jar quantities, delivery shifts and customer-wise delivery records in JalVyapar."
    );
    robots.setAttribute("name", "robots");
    robots.setAttribute("content", "noindex, nofollow");

    if (!previousDescription) document.head.appendChild(description);
    if (!previousRobots) document.head.appendChild(robots);

    return () => {
      document.title = previousTitle;
      if (previousDescription) {
        if (oldDescription === null) previousDescription.removeAttribute("content");
        else previousDescription.setAttribute("content", oldDescription || "");
      } else {
        description.remove();
      }
      if (previousRobots) {
        if (oldRobots === null) previousRobots.removeAttribute("content");
        else previousRobots.setAttribute("content", oldRobots || "");
      } else {
        robots.remove();
      }
    };
  }, []);

  async function loadGroupMap() {
    try {
      const result = await deliveryService.getCustomerGroupMap();
      setGroupMap(result || {});
    } catch (err) {
      setPageError(err?.message || "Unable to load customer groups.");
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function fetchGroupMap() {
      try {
        const result = await deliveryService.getCustomerGroupMap();
        if (!cancelled) {
          setGroupMap(result || {});
        }
      } catch (err) {
        if (!cancelled) {
          setPageError(err?.message || "Unable to load customer groups.");
        }
      }
    }

    fetchGroupMap();
    return () => {
      cancelled = true;
    };
  }, []);

  function getCustomerGroupId(customer) {
    if (!customer) return "";
    const membership = groupMap[customer.id];
    const groupId =
      membership?.id ??
      customer.group_id ??
      customer.groupId ??
      customer.customer_group_id ??
      "";
    return String(groupId || "");
  }

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return customers.filter((customer) => {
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

      const matchesSearch = !query || searchable.includes(query);
      const matchesCustomer =
        !customerFilter || String(customer.id) === String(customerFilter);
      const customerGroupId = getCustomerGroupId(customer);
      const matchesGroup =
        !groupFilter || customerGroupId === String(groupFilter);

      return matchesSearch && matchesCustomer && matchesGroup;
    });
  }, [customers, search, customerFilter, groupFilter, groupMap]);

  const filteredDeliveries = useMemo(() => {
    return deliveries.filter((delivery) => {
      const matchesDate = !dateFilter || delivery.date === dateFilter;
      const matchesShift =
        !shiftFilter ||
        String(delivery.shift || "").toLowerCase() === shiftFilter.toLowerCase();
      const matchesEmployee =
        !employeeFilter ||
        String(delivery.deliveredBy || "") === String(employeeFilter);
      const matchesCustomer =
        !customerFilter ||
        String(delivery.customerId) === String(customerFilter);

      const customer = customers.find(
        (item) => String(item.id) === String(delivery.customerId)
      );
      const customerGroupId = getCustomerGroupId(customer);
      const matchesGroup =
        !groupFilter || customerGroupId === String(groupFilter);

      return (
        matchesDate &&
        matchesShift &&
        matchesEmployee &&
        matchesCustomer &&
        matchesGroup
      );
    });
  }, [
    deliveries,
    customers,
    dateFilter,
    shiftFilter,
    employeeFilter,
    customerFilter,
    groupFilter,
    groupMap,
  ]);

  const deliveryByCustomer = useMemo(() => {
    const map = {};
    filteredDeliveries.forEach((delivery) => {
      const existing = map[delivery.customerId];
      if (
        !existing ||
        new Date(delivery.createdAt || 0) > new Date(existing.createdAt || 0)
      ) {
        map[delivery.customerId] = delivery;
      }
    });
    return map;
  }, [filteredDeliveries]);

  const summary = useMemo(() => {
    const recorded = filteredCustomers.filter(
      (customer) => deliveryByCustomer[customer.id]
    );

    const totalAmount = recorded.reduce(
      (sum, customer) =>
        sum + Number(deliveryByCustomer[customer.id]?.amount || 0),
      0
    );

    const totalDue = filteredCustomers.reduce(
      (sum, customer) => sum + Number(balances[customer.id] || 0),
      0
    );

    const totalJars = recorded.reduce((sum, customer) => {
      const delivery = deliveryByCustomer[customer.id];
      return sum + Number(delivery?.quantity || 0);
    }, 0);

    return {
      recorded: recorded.length,
      pending: Math.max(0, filteredCustomers.length - recorded.length),
      totalAmount,
      totalDue,
      totalJars,
    };
  }, [filteredCustomers, deliveryByCustomer, balances]);

  const activeExtraFilterCount =
    Number(Boolean(customerFilter)) +
    Number(Boolean(groupFilter)) +
    Number(Boolean(shiftFilter)) +
    Number(Boolean(employeeFilter));

  const hasAnyFilter = Boolean(
    search ||
      activeExtraFilterCount > 0 ||
      (dateFilter && dateFilter !== today())
  );

  function resetFilters() {
    setDateFilter(today());
    setCustomerFilter("");
    setGroupFilter("");
    setShiftFilter("");
    setEmployeeFilter("");
    setSearch("");
    setPageError("");
    setSuccess("");
  }

  async function handleBulkSubmit(payloads) {
    setPageError("");
    setSuccess("");

    const saved = [];
    const failed = [];

    for (const payload of payloads) {
      try {
        await deliveryService.saveBulkDeliveryDay({
          customerId: payload.customerId,
          date: payload.date,
          shift: payload.shift,
          items: payload.items,
          notes: payload.notes,
        });

        saved.push({
          customerId: payload.customerId,
          customerName: payload.customerName,
        });
      } catch (err) {
        failed.push({
          customerId: payload.customerId,
          customerName: payload.customerName,
          error: err.message || "Unable to save delivery.",
        });
      }
    }

    if (saved.length > 0) {
      await refresh();
      await loadGroupMap();
    }

    if (failed.length > 0) {
      setPageError(
        `${saved.length} saved, ${failed.length} failed: ` +
          failed
            .map((item) => `${item.customerName}: ${item.error}`)
            .join(" | ")
      );
    } else {
      setSuccess(`All ${saved.length} customer deliveries saved successfully.`);
    }

    return { saved, failed };
  }

  async function handleDelete(delivery) {
    const confirmed = window.confirm(
      `Delete delivery for ${delivery.customerName}? This will also remove its linked jar movements.`
    );
    if (!confirmed) return;

    setDeletingId(delivery.id);
    setPageError("");
    setSuccess("");

    try {
      await deleteDelivery(delivery.id);
      setSuccess("Delivery deleted successfully.");
    } catch (err) {
      setPageError(err?.message || "Unable to delete delivery.");
    } finally {
      setDeletingId("");
    }
  }

  async function handleRefresh() {
    setPageError("");
    setSuccess("");
    setRefreshing(true);

    try {
      await refresh();
      await loadGroupMap();
    } catch (err) {
      setPageError(err?.message || "Unable to refresh delivery data.");
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#FAF9F5] text-[#20223A]">
      <div className="mx-auto w-full max-w-[1600px] space-y-2.5 px-2.5 py-2.5 sm:space-y-4 sm:px-5 sm:py-4 lg:px-8">
        {/* ALERTS */}
        {(pageError || error) && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs font-medium text-red-700 sm:p-3.5 sm:text-sm"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span className="min-w-0 flex-1 break-words">{pageError || error}</span>
            <button
              type="button"
              onClick={() => setPageError("")}
              className="shrink-0 rounded-lg p-1 hover:bg-red-100"
              aria-label={amritStaticT("Dismiss error")}
            >
              <X size={15} />
            </button>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs font-medium text-emerald-800 sm:p-3.5 sm:text-sm"
          >
            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" />
            <span className="min-w-0 flex-1 break-words">{success}</span>
            <button
              type="button"
              onClick={() => setSuccess("")}
              className="shrink-0 rounded-lg p-1 hover:bg-emerald-100"
              aria-label={amritStaticT("Dismiss success")}
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* COMPACT KPI STRIP (4-up even on mobile) */}
        <section data-aj-mobile-summary
          aria-label={amritStaticT("Delivery summary")}
          className="grid grid-cols-4 gap-1.5 sm:gap-3"
        >
          <SummaryCard
            icon={<UserRound size={16} />}
            label={amritStaticT("Total")}
            desktopLabel="Customers"
            value={filteredCustomers.length}
            tone="ink"
          />
          <SummaryCard
            icon={<CheckCircle2 size={16} />}
            label={amritStaticT("Done")}
            desktopLabel="Delivered"
            value={summary.recorded}
            tone="emerald"
          />
          <SummaryCard
            icon={<Clock3 size={16} />}
            label={amritStaticT("Pending")}
            desktopLabel="Pending"
            value={summary.pending}
            tone="amber"
          />
          <SummaryCard
            icon={<IndianRupee size={16} />}
            label={amritStaticT("Value")}
            desktopLabel="Delivery Value"
            value={money(summary.totalAmount)}
            tone="accent"
          />
        </section>

        {/* COMPACT SEARCH + DATE + FILTER BAR */}
        <section data-aj-mobile-toolbar
          id="delivery-filters"
          className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs"
        >
          <div className="flex flex-col gap-2 p-2.5 sm:flex-row sm:items-center sm:p-3">
            {/* Search input */}
            <div className="relative min-w-0 flex-1">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={amritStaticT("Search customer, phone, area...")}
                aria-label={amritStaticT("Search customer")}
                className="h-9.5 w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F5]/70 pl-9 pr-3 text-xs text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-indigo-50 sm:h-10 sm:text-sm"
              />
            </div>

            {/* Quick Date + Filter Toggle + Refresh */}
            <div className="flex items-center gap-1.5 sm:shrink-0">
              <div className="relative min-w-0 flex-1 sm:w-40 sm:flex-initial">
                <CalendarDays
                  size={14}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#4F46E5]"
                />
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  aria-label={amritStaticT("Delivery date")}
                  className="h-9.5 w-full rounded-xl border border-[#E6E3DC] bg-white pl-8 pr-2 text-xs font-semibold text-[#20223A] outline-none focus:border-[#4F46E5] sm:h-10"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowFilters((prev) => !prev)}
                aria-expanded={showFilters}
                aria-controls="delivery-filter-fields"
                className={`inline-flex h-9.5 shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition sm:h-10 sm:px-3.5 ${
                  showFilters || activeExtraFilterCount > 0
                    ? "border-indigo-200 bg-indigo-50 text-[#4F46E5]"
                    : "border-[#E6E3DC] bg-white text-[#20223A] hover:bg-[#FAF9F5]"
                }`}
              >
                <Filter size={14} />
                <span>{amritStaticT("Filters")}</span>
                {activeExtraFilterCount > 0 && (
                  <span className="rounded-full bg-[#4F46E5] px-1.5 py-0.2 text-[10px] font-bold text-white">
                    {activeExtraFilterCount}
                  </span>
                )}
                <ChevronDown
                  size={13}
                  className={`transition-transform ${showFilters ? "rotate-180" : ""}`}
                />
              </button>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing || loading}
                aria-label={amritStaticT("Refresh deliveries")}
                title={amritStaticT("Refresh")}
                className="inline-flex size-9.5 shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white text-[#20223A] transition hover:bg-[#FAF9F5] disabled:opacity-50 sm:size-10"
              >
                <RefreshCw
                  size={15}
                  className={refreshing ? "animate-spin text-[#4F46E5]" : ""}
                />
              </button>
            </div>
          </div>

          {/* EXPANDABLE FILTER DRAWER */}
          {showFilters && (
            <div
              id="delivery-filter-fields"
              className="border-t border-[#E6E3DC] bg-[#FAF9F5]/80 p-2.5 sm:p-4"
            >
              <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
                <FilterField label={amritStaticT("Customer Group")}>
                  <select
                    value={groupFilter}
                    onChange={(e) => {
                      setGroupFilter(e.target.value);
                      setCustomerFilter("");
                    }}
                    className={inputClass}
                  >
                    <option value="">All groups</option>
                    {groups.map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.name}
                      </option>
                    ))}
                  </select>
                </FilterField>

                <FilterField label={amritStaticT("Customer")}>
                  <select
                    value={customerFilter}
                    onChange={(e) => setCustomerFilter(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">All customers</option>
                    {filteredCustomers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name}
                      </option>
                    ))}
                  </select>
                </FilterField>

                <FilterField label={amritStaticT("Delivery Shift")}>
                  <select
                    value={shiftFilter}
                    onChange={(e) => setShiftFilter(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">All shifts</option>
                    <option value="morning">{amritStaticT("Morning")}</option>
                    <option value="afternoon">Afternoon</option>
                    <option value="evening">{amritStaticT("Evening")}</option>
                    <option value="night">Night</option>
                  </select>
                </FilterField>

                <FilterField label={amritStaticT("Delivery Person")}>
                  <select
                    value={employeeFilter}
                    onChange={(e) => setEmployeeFilter(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">All staff</option>
                    {employees.map((employee) => (
                      <option key={employee.id} value={employee.id}>
                        {employee.name || employee.full_name || "Employee"}
                      </option>
                    ))}
                  </select>
                </FilterField>
              </div>

              {hasAnyFilter && (
                <div className="mt-2.5 flex justify-end border-t border-[#E6E3DC]/70 pt-2">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold text-[#4F46E5] transition hover:bg-indigo-50"
                  >
                    <RotateCcw size={13} />{" " + amritStaticT("Reset all filters")}</button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* DELIVERY WORKSPACE */}
        <section aria-label={amritStaticT("Customer delivery entry")} className="min-w-0">
          {loading ? (
            <div className="rounded-2xl border border-[#E6E3DC] bg-white px-4 py-12 text-center sm:py-16">
              <RefreshCw
                size={26}
                className="mx-auto animate-spin text-[#4F46E5]"
              />
              <p className="mt-3 text-sm font-semibold text-[#20223A]">{amritStaticT("Loading delivery records...")}</p>
              <p className="mt-1 text-xs text-slate-400">
                Please wait while we prepare your delivery list.
              </p>
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E6E3DC] bg-white px-4 py-12 text-center sm:py-16">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5]">
                <Package size={24} />
              </div>
              <h2 className="mt-3 text-base font-bold text-[#20223A]">{amritStaticT("No customers found")}</h2>
              <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 sm:text-sm">
                Try another group, date or search term to find customers.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 min-h-10 rounded-xl bg-[#4F46E5] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#4338CA] sm:text-sm"
              >{amritStaticT("Reset filters")}</button>
            </div>
          ) : (
            <DeliveryBulkEntry
              customers={filteredCustomers}
              products={products}
              balances={balances}
              date={dateFilter}
              shift={shiftFilter || "morning"}
              getCustomerRatePlans={getCustomerRatePlans}
              onSubmit={handleBulkSubmit}
              onDelete={handleDelete}
              deletingId={deletingId}
            />
          )}
        </section>
      </div>
    </main>
  );
}

/* ---------------------------------
   SMALL COMPONENTS
--------------------------------- */

function SummaryCard({ icon, label, desktopLabel, value, tone }) {
  const isAccent = tone === "accent";

  const iconTones = {
    ink: "bg-indigo-50 text-[#4F46E5]",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    accent: "bg-white/10 text-indigo-200",
  };

  return (
    <article
      className={`min-w-0 overflow-hidden rounded-xl border p-2 transition sm:rounded-2xl sm:p-3.5 ${
        isAccent
          ? "border-[#20223A] bg-[#20223A] text-white shadow-sm"
          : "border-[#E6E3DC] bg-white text-[#20223A] shadow-2xs"
      }`}
    >
      <div className="flex items-center justify-between gap-1.5">
        <p
          className={`truncate text-[10px] font-bold uppercase tracking-tight sm:text-xs ${
            isAccent ? "text-indigo-200" : "text-slate-500"
          }`}
        >
          <span className="sm:hidden">{label}</span>
          <span className="hidden sm:inline">{desktopLabel || label}</span>
        </p>
        <div
          className={`hidden size-8 shrink-0 items-center justify-center rounded-xl sm:flex ${iconTones[tone]}`}
        >
          {icon}
        </div>
      </div>
      <p
        className={`mt-1 truncate text-xs font-extrabold tabular-nums leading-tight sm:mt-2 sm:text-xl ${
          isAccent ? "text-white" : "text-[#20223A]"
        }`}
      >
        {value}
      </p>
    </article>
  );
}

function FilterField({ label, children }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-500 sm:text-xs">
        {label}
      </span>
      {children}
    </label>
  );
}
