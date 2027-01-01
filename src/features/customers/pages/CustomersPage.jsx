import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  UserRoundPlus,
  Search,
  Phone,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  RotateCcw,
  HandCoins,
  UserRound,
  Upload,
  Sparkles,
  ArrowUpRight,
  CheckSquare,
  Square,
} from "lucide-react";

import { useCustomers } from "../hooks/useCustomers";
import { supabase } from "../../../lib/supabase/client";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const compactCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  }).format(Number(value) || 0);

function IconButton({
  title,
  onClick,
  children,
  danger = false,
  disabled = false,
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex size-9 items-center justify-center rounded-xl border transition-all duration-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
        danger
          ? "border-rose-200/80 bg-rose-50/40 text-rose-600 hover:border-rose-300 hover:bg-rose-600 hover:text-white"
          : "border-[#E6E4DD] bg-[#FAF9F5] text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
      }`}
    >
      {children}
    </button>
  );
}

function EmptyState({ hasSearch, onReset }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <div className="flex flex-col items-center px-5 py-14 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
        <Users size={26} aria-hidden="true" />
      </div>

      <h2 className="mt-4 text-base sm:text-lg font-extrabold tracking-tight text-[#20223A]">
        {hasSearch ? amritStaticT("No matching customers") : amritStaticT("No customers yet")}
      </h2>

      <p className="mt-1.5 max-w-sm text-xs sm:text-sm leading-6 text-slate-500">
        {hasSearch
          ? "Try a different name, mobile number, area, or customer code."
          : "Add your first customer to start managing deliveries and account records."}
      </p>

      {hasSearch ? (
        <button
          type="button"
          onClick={onReset}
          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-4 py-2 text-xs sm:text-sm font-bold text-[#20223A] transition hover:bg-slate-100 active:scale-95"
        >
          <RotateCcw size={14} aria-hidden="true" />{amritStaticT("Clear filters")}</button>
      ) : (
        <Link
          to="/customers/new"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 active:scale-95"
        >
          <UserRoundPlus size={16} aria-hidden="true" />{amritStaticT("Add Customer")}</Link>
      )}
    </div>
  );
}

function CustomerAvatar({ name }) {
  return (
    <div
      aria-hidden="true"
      className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-indigo-200/70 bg-gradient-to-br from-[#EEF0FF] to-white text-sm font-extrabold text-indigo-800 shadow-2xs"
    >
      {String(name || "C").trim().charAt(0).toUpperCase()}
    </div>
  );
}

function SwipeToDelete({ children, onDelete, disabled = false }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const startX = useRef(0);
  const [offset, setOffset] = useState(0);
  const revealWidth = 88;

  function handleTouchStart(event) {
    startX.current = event.touches[0]?.clientX || 0;
  }

  function handleTouchEnd(event) {
    const endX = event.changedTouches[0]?.clientX || startX.current;
    const delta = endX - startX.current;

    if (delta < -35) setOffset(-revealWidth);
    else if (delta > 35) setOffset(0);
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white shadow-2xs">
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setOffset(0);
          onDelete();
        }}
        className="absolute inset-y-0 right-0 flex w-[88px] flex-col items-center justify-center gap-1.5 bg-rose-600 text-white transition hover:bg-rose-700 disabled:opacity-60"
        aria-label={amritStaticT("Delete customer")}
      >
        <Trash2 size={19} aria-hidden="true" />
        <span className="text-[11px] font-bold">{amritStaticT("Delete")}</span>
      </button>

      <div
        className="relative touch-pan-y bg-white transition-transform duration-200 ease-out"
        style={{ transform: `translateX(${offset}px)` }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onClickCapture={(event) => {
          if (offset < 0) {
            event.preventDefault();
            event.stopPropagation();
            setOffset(0);
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}

function CompactSubscriptionPill({
  usage,
  loading,
  error,
  onRetry,
  fallbackCount = 0,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const planName =
    usage?.planName || usage?.plan_name || usage?.plan?.name || "Active Plan";
  const used = Number(
    usage?.used ?? usage?.currentCount ?? usage?.customerCount ?? fallbackCount
  );
  const limit =
    usage?.limit ?? usage?.maxCustomers ?? usage?.customerLimit ?? null;
  const isUnlimited =
    Boolean(usage?.unlimited || usage?.isUnlimited) ||
    limit == null ||
    Number(limit) <= 0;
  const percent = isUnlimited
    ? 0
    : Math.min(100, Math.max(0, Math.round((used / Number(limit)) * 100)));

  return (
    <aside
      aria-label={amritStaticT("Subscription usage summary")}
      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#2E3154] bg-gradient-to-r from-[#20223A] via-[#272A48] to-[#1D1F35] px-3 py-2 text-white shadow-xs sm:px-4"
    >
      <div className="flex min-w-0 items-center gap-2">
        <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-indigo-500/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
          <Sparkles size={10} className="text-indigo-300" aria-hidden="true" />{amritStaticT("Subscription")}</span>
        <span className="truncate text-[11px] sm:text-xs font-bold text-white">
          {loading ? amritStaticT("Checking plan...") : planName}
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        {error ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-200 hover:bg-rose-500/30"
          >
            <RotateCcw size={10} aria-hidden="true" />{amritStaticT("Retry")}</button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-[10px] sm:text-[11px] font-semibold text-slate-300 tabular-nums">
              {loading ? (
                "…"
              ) : isUnlimited ? (
                <>
                  <strong className="font-extrabold text-white">{used}</strong>{" "}
                  customers · Unlimited
                </>
              ) : (
                <>
                  <strong className="font-extrabold text-white">{used}</strong>
                  <span className="text-slate-400"> / {limit}</span>
                </>
              )}
            </span>

            {!loading && !isUnlimited && (
              <div
                role="progressbar"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={amritStaticT("Customer plan limit usage")}
                className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-white/15 sm:block"
              >
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    percent >= 90
                      ? "bg-rose-400"
                      : percent >= 75
                        ? "bg-amber-400"
                        : "bg-emerald-400"
                  }`}
                  style={{ width: `${percent}%` }}
                />
              </div>
            )}
          </div>
        )}

        <Link
          to="/subscription"
          className="inline-flex items-center gap-0.5 rounded-lg bg-white/10 px-2 py-1 text-[10px] font-bold text-indigo-200 transition hover:bg-indigo-500 hover:text-white active:scale-95"
        >
          <span>{amritStaticT("Plan")}</span>
          <ArrowUpRight size={11} aria-hidden="true" />
        </Link>
      </div>
    </aside>
  );
}

export default function CustomersPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const {
    customers = [],
    loading,
    error,
    deleteCustomer,
    subscriptionUsage,
    subscriptionLoading,
    subscriptionError,
    refreshSubscription,
  } = useCustomers();

  const [search, setSearch] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [actionLoading, setActionLoading] = useState("");
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const [deleteDialog, setDeleteDialog] = useState(null);
  const [selectedIds, setSelectedIds] = useState(() => new Set());

  const [customerFinance, setCustomerFinance] = useState({});
  const [customerJarBalances, setCustomerJarBalances] = useState({});
  const [financeLoading, setFinanceLoading] = useState(true);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = `Customers (${customers.length}) · Business Directory`;
    return () => {
      document.title = prevTitle;
    };
  }, [customers.length]);

  const loadCustomerFinance = useCallback(async () => {
    const customerIds = customers
      .map((customer) => customer?.id)
      .filter(Boolean);

    if (customerIds.length === 0) {
      setCustomerFinance({});
      setCustomerJarBalances({});
      setFinanceLoading(false);
      return;
    }

    setFinanceLoading(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please sign in to continue.");

      const { data: business, error: businessError } = await supabase
        .from("businesses")
        .select("id")
        .eq("owner_id", user.id)
        .single();

      if (businessError) throw businessError;

      const [
        deliveriesResult,
        invoicesResult,
        paymentsResult,
        jarTransactionsResult,
      ] = await Promise.all([
        supabase
          .from("deliveries")
          .select("customer_id, amount, total_amount, status")
          .eq("business_id", business.id)
          .in("customer_id", customerIds),

        supabase
          .from("invoices")
          .select("customer_id, total_amount, status")
          .eq("business_id", business.id)
          .in("customer_id", customerIds)
          .neq("status", "void"),

        supabase
          .from("payments")
          .select("customer_id, amount, purpose")
          .eq("business_id", business.id)
          .in("customer_id", customerIds),

        supabase
          .from("jar_transactions")
          .select("customer_id, movement_type, quantity")
          .eq("business_id", business.id)
          .in("customer_id", customerIds)
          .in("movement_type", ["delivered", "returned"]),
      ]);

      const failed = [
        deliveriesResult,
        invoicesResult,
        paymentsResult,
        jarTransactionsResult,
      ].find((result) => result.error);

      if (failed) throw failed.error;

      const finance = {};
      for (const customer of customers) {
        finance[customer.id] = { delivered: 0, billed: 0, paid: 0 };
      }

      for (const row of deliveriesResult.data || []) {
        if (String(row.status || "").toLowerCase() === "cancelled") continue;
        if (!finance[row.customer_id]) {
          finance[row.customer_id] = { delivered: 0, billed: 0, paid: 0 };
        }
        finance[row.customer_id].delivered += Number(
          row.amount ?? row.total_amount ?? 0
        );
      }

      for (const row of invoicesResult.data || []) {
        if (!finance[row.customer_id]) {
          finance[row.customer_id] = { delivered: 0, billed: 0, paid: 0 };
        }
        finance[row.customer_id].billed += Number(row.total_amount || 0);
      }

      for (const row of paymentsResult.data || []) {
        if (row.purpose && row.purpose !== "customer_payment") continue;
        if (!finance[row.customer_id]) {
          finance[row.customer_id] = { delivered: 0, billed: 0, paid: 0 };
        }
        finance[row.customer_id].paid += Number(row.amount || 0);
      }

      const jars = {};
      for (const row of jarTransactionsResult.data || []) {
        const qty = Number(row.quantity || 0);
        if (!jars[row.customer_id]) jars[row.customer_id] = 0;
        if (row.movement_type === "delivered") jars[row.customer_id] += qty;
        else if (row.movement_type === "returned") jars[row.customer_id] -= qty;
      }

      setCustomerFinance(finance);
      setCustomerJarBalances(jars);
    } catch (err) {
      console.error("Failed to load customer finance:", err);
    } finally {
      setFinanceLoading(false);
    }
  }, [customers]);

  useEffect(() => {
    void loadCustomerFinance();

    const refresh = () => void loadCustomerFinance();
    window.addEventListener("amrit-jal-payments-updated", refresh);
    window.addEventListener("amrit-jal-invoices-updated", refresh);
    window.addEventListener("amrit-jal-deliveries-updated", refresh);
    return () => {
      window.removeEventListener("amrit-jal-payments-updated", refresh);
      window.removeEventListener("amrit-jal-invoices-updated", refresh);
      window.removeEventListener("amrit-jal-deliveries-updated", refresh);
    };
  }, [loadCustomerFinance]);

  useEffect(() => {
    const validIds = new Set(customers.map((c) => c.id));
    setSelectedIds((prev) => {
      const next = new Set([...prev].filter((id) => validIds.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return customers;
    return customers.filter((customer) =>
      [
        customer.name,
        customer.phone,
        customer.area,
        customer.code,
        customer.groupName,
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(query))
    );
  }, [customers, search]);

  // Pre-compute balances once per data update: Due vs Advance in same slot
  const customerMetricsMap = useMemo(() => {
    const map = {};
    for (const customer of customers) {
      const finance = customerFinance[customer.id] || {};
      const totalCharges = Math.max(
        Number(finance.billed || 0),
        Number(customer.openingBalance || 0) + Number(finance.delivered || 0)
      );
      const netBalance = totalCharges - Number(finance.paid || 0);
      const totalDue = Math.max(0, netBalance);
      const advanceAmount = Math.max(0, -netBalance);
      const jarBalance = Math.max(
        0,
        Number(customerJarBalances[customer.id] || 0)
      );
      const pastDue = Number(customer.pastDue ?? customer.past_due ?? 0);
      const currentDue = Number(
        customer.currentDue ?? customer.current_due ?? 0
      );

      map[customer.id] = {
        totalDue,
        advanceAmount,
        jarBalance,
        pastDue,
        currentDue,
        hasDue: totalDue > 0,
        hasAdvance: advanceAmount > 0,
        accountAmount: totalDue > 0 ? totalDue : advanceAmount,
      };
    }
    return map;
  }, [customers, customerFinance, customerJarBalances]);

    const allFilteredSelected =
    filteredCustomers.length > 0 &&
    filteredCustomers.every((c) => selectedIds.has(c.id));

  const toggleSelectOne = useCallback((id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleSelectAllFiltered = useCallback(() => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        for (const c of filteredCustomers) next.delete(c.id);
      } else {
        for (const c of filteredCustomers) next.add(c.id);
      }
      return next;
    });
  }, [allFilteredSelected, filteredCustomers]);

  const clearSelection = useCallback(() => setSelectedIds(new Set()), []);
  const clearFilters = useCallback(() => setSearch(""), []);

  async function executeDelete() {
    if (!deleteDialog) return;
    setActionError("");
    setActionSuccess("");

    if (deleteDialog.mode === "single" && deleteDialog.customer) {
      const target = deleteDialog.customer;
      setActionLoading(target.id);
      try {
        await deleteCustomer(target.id);
        setSelectedIds((prev) => {
          const next = new Set(prev);
          next.delete(target.id);
          return next;
        });
        setActionSuccess(`${target.name || "Customer"} has been deleted.`);
        setDeleteDialog(null);
        if (refreshSubscription) void refreshSubscription();
      } catch (err) {
        setActionError(err?.message || "Failed to delete customer.");
      } finally {
        setActionLoading("");
      }
      return;
    }

    if (deleteDialog.mode === "bulk" && deleteDialog.ids?.length) {
      const idsToDelete = deleteDialog.ids;
      setBulkDeleting(true);
      try {
        const results = await Promise.allSettled(
          idsToDelete.map((id) => deleteCustomer(id))
        );
        const failedCount = results.filter(
          (r) => r.status === "rejected"
        ).length;
        const successCount = idsToDelete.length - failedCount;

        if (successCount > 0) {
          setActionSuccess(
            `${successCount} customer${successCount === 1 ? "" : "s"} deleted successfully.`
          );
        }
        if (failedCount > 0) {
          setActionError(
            `${failedCount} customer${failedCount === 1 ? "" : "s"} could not be deleted.`
          );
        }

        clearSelection();
        setDeleteDialog(null);
        if (refreshSubscription) void refreshSubscription();
      } catch (err) {
        setActionError(err?.message || "Bulk delete failed.");
      } finally {
        setBulkDeleting(false);
      }
    }
  }

  const isDialogBusy =
    deleteDialog?.mode === "bulk"
      ? bulkDeleting
      : Boolean(deleteDialog?.customer && actionLoading === deleteDialog.customer.id);

  return (
    <main className="min-h-full w-full bg-[#FAF9F5] font-sans text-[#20223A] antialiased">
      <div className="mx-auto w-full max-w-[1600px] space-y-2.5 px-2.5 py-2.5 sm:space-y-4 sm:px-5 sm:py-4 lg:px-7">
        {/* FEEDBACK BANNERS */}
        {actionSuccess && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-3 text-xs sm:text-sm font-medium text-emerald-900 shadow-2xs"
          >
            <CheckCircle2
              size={18}
              className="mt-0.5 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <p className="flex-1">{actionSuccess}</p>
            <button
              type="button"
              onClick={() => setActionSuccess("")}
              aria-label={amritStaticT("Dismiss success message")}
              className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {(actionError || error) && (
          <div
            role="alert"
            aria-live="assertive"
            className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 p-3 text-xs sm:text-sm font-medium text-rose-900 shadow-2xs"
          >
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0 text-rose-600"
              aria-hidden="true"
            />
            <p className="flex-1">{actionError || error}</p>
            <button
              type="button"
              onClick={() => setActionError("")}
              aria-label={amritStaticT("Dismiss error message")}
              className="rounded-lg p-1 text-rose-700 hover:bg-rose-100"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* COMPACT DARK SUBSCRIPTION PILL STRIP */}
        <CompactSubscriptionPill
          usage={subscriptionUsage}
          loading={subscriptionLoading}
          error={subscriptionError}
          onRetry={refreshSubscription}
          fallbackCount={customers.length}
        />

        {/* STICKY BULK SELECTION ACTION BAR */}
        {selectedIds.size > 0 && (
          <div
            role="region"
            aria-label={amritStaticT("Bulk customer actions")}
            className="sticky top-2 z-30 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-white/95 px-3 py-2.5 shadow-lg backdrop-blur-xs sm:px-4"
          >
            <div className="flex items-center gap-2.5">
              <span className="inline-flex size-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-extrabold text-white tabular-nums">
                {selectedIds.size}
              </span>
              <span className="text-xs sm:text-sm font-bold text-[#20223A]">
                {selectedIds.size}{" " + amritStaticT("customer")}{selectedIds.size === 1 ? "" : "s"}{" " + amritStaticT("selected")}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearSelection}
                className="rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-slate-100 active:scale-95"
              >{amritStaticT("Clear")}</button>
              <button
                type="button"
                disabled={bulkDeleting}
                onClick={() =>
                  setDeleteDialog({
                    mode: "bulk",
                    ids: Array.from(selectedIds),
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-rose-700 active:scale-95 disabled:opacity-50"
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>{amritStaticT("Delete Selected")}</span>
              </button>
            </div>
          </div>
        )}

        {/* CUSTOMER DIRECTORY CARD */}
        <section
          aria-label={amritStaticT("Customer list")}
          className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]"
        >
          {/* TOOLBAR */}
          <div data-aj-mobile-toolbar className="border-b border-[#F1EFEA] p-3 sm:p-5">
            <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
              <div className="relative min-w-0 flex-1">
                <Search
                  size={17}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={amritStaticT("Search by name, mobile, area or customer ID...")}
                  aria-label={amritStaticT("Search customers")}
                  className="h-10 sm:h-11 w-full min-w-0 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] py-2 pl-10 pr-3 text-xs sm:text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 sm:gap-2.5 md:flex md:shrink-0">
                <Link
                  to="/customers/import"
                  className="inline-flex h-10 sm:h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-[11px] sm:text-sm font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-800 active:scale-95 md:min-w-[144px]"
                >
                  <Upload
                    size={15}
                    className="shrink-0 text-indigo-600"
                    aria-hidden="true"
                  />
                  <span className="truncate">{amritStaticT("Import CSV")}</span>
                </Link>

                <Link
                  to="/customers/new"
                  className="inline-flex h-10 sm:h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-[11px] sm:text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-95 md:min-w-[144px]"
                >
                  <UserRoundPlus
                    size={15}
                    className="shrink-0"
                    aria-hidden="true"
                  />
                  <span className="truncate">{amritStaticT("Add Customer")}</span>
                </Link>

                {search && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="col-span-2 inline-flex h-9 sm:h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-600 hover:bg-slate-50 hover:text-[#20223A] md:col-span-1"
                  >
                    <RotateCcw size={14} aria-hidden="true" />{amritStaticT("Reset")}</button>
                )}
              </div>
            </div>

            {/* Meta Count + Select All Bar */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <div className="flex items-center gap-3">
                {filteredCustomers.length > 0 && (
                  <button
                    type="button"
                    onClick={toggleSelectAllFiltered}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-1 text-[11px] font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50/60 active:scale-95"
                  >
                    {allFilteredSelected ? (
                      <CheckSquare
                        size={14}
                        className="text-indigo-600"
                        aria-hidden="true"
                      />
                    ) : (
                      <Square
                        size={14}
                        className="text-slate-400"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {allFilteredSelected ? "Deselect all" : amritStaticT("Select all")}
                    </span>
                  </button>
                )}

                <span className="flex items-center gap-1.5">
                  <span className="inline-block size-1.5 rounded-full bg-indigo-500" />
                  Total:{" "}
                  <strong className="font-bold text-[#20223A]">
                    {customers.length}
                  </strong>
                </span>
              </div>

              <span className="rounded-full border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                {filteredCustomers.length} shown
              </span>
            </div>
          </div>

          {/* LOADING / EMPTY / DATA */}
          {loading ? (
            <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
              <LoaderCircle
                size={28}
                className="animate-spin text-indigo-600"
                aria-hidden="true"
              />
              <p className="mt-3.5 text-sm font-bold text-[#20223A]">{amritStaticT("Loading customers...")}</p>
              <p className="mt-1 text-xs text-slate-400">{amritStaticT("Fetching customer profiles and balances.")}</p>
            </div>
          ) : filteredCustomers.length === 0 ? (
            <EmptyState hasSearch={Boolean(search)} onReset={clearFilters} />
          ) : (
            <>
              {/* =====================================
                  MOBILE LAYOUT (< 768px) — SAME SLOT DUE / ADVANCE
              ===================================== */}
              <ResponsiveOnly at="md" wide={false}>{()=>(<div data-jv-motion-list="true" className="space-y-2.5 bg-[#FAF9F5] p-2.5 md:hidden">
                {filteredCustomers.map((customer) => {
                  const metrics = customerMetricsMap[customer.id] || {};
                  const isSelected = selectedIds.has(customer.id);

                  return (
                    <SwipeToDelete
                      key={customer.id}
                      disabled={actionLoading === customer.id || bulkDeleting}
                      onDelete={() =>
                        setDeleteDialog({ mode: "single", customer })
                      }
                    >
                      <article
                        className={`relative p-3 transition-colors ${
                          isSelected ? "bg-indigo-50/40" : "bg-white"
                        }`}
                      >
                        <Link
                          to={`/customers/${customer.id}`}
                          aria-label={`Open ${customer.name || "customer"} profile`}
                          className="absolute inset-0 z-0 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
                        />

                        <div className="pointer-events-none relative z-10 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              toggleSelectOne(customer.id);
                            }}
                            aria-label={`Select ${customer.name}`}
                            aria-pressed={isSelected}
                            className="pointer-events-auto relative z-20 flex size-7 shrink-0 items-center justify-center rounded-lg text-slate-500 transition active:scale-90"
                          >
                            {isSelected ? (
                              <CheckSquare
                                size={18}
                                className="text-indigo-600"
                              />
                            ) : (
                              <Square size={18} className="text-slate-300" />
                            )}
                          </button>

                          <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-indigo-200/70 bg-gradient-to-br from-[#EEF0FF] to-indigo-100/60 text-indigo-700 shadow-2xs">
                            <UserRound size={20} strokeWidth={1.9} />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <h3 className="truncate text-[13px] font-bold leading-5 text-[#20223A]">
                                {customer.name}
                              </h3>
                              {customer.code && (
                                <span className="shrink-0 rounded border border-[#ECEAE2] bg-[#FAF9F5] px-1.5 py-0.5 text-[9px] font-bold text-slate-500">
                                  #{customer.code}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">
                              {customer.phone || "No phone"} ·{" "}
                              <span className="text-slate-400">
                                {customer.groupName || customer.area || "General"}
                              </span>
                            </p>
                          </div>

                          <div className="pointer-events-auto relative z-20 flex shrink-0 items-center gap-1.5">
                            {customer.phone ? (
                              <a
                                href={`tel:${customer.phone}`}
                                aria-label={`Call ${customer.name}`}
                                onClick={(event) => event.stopPropagation()}
                                className="flex size-8 items-center justify-center rounded-xl border border-emerald-200/70 bg-emerald-50 text-emerald-700 transition active:scale-90"
                              >
                                <Phone size={14} strokeWidth={2.2} />
                              </a>
                            ) : null}
                            <Link
                              to={`/customers/${customer.id}`}
                              aria-label={`Open account for ${customer.name}`}
                              onClick={(event) => event.stopPropagation()}
                              className="flex size-8 items-center justify-center rounded-xl border border-indigo-200/70 bg-indigo-50 text-indigo-700 transition active:scale-90"
                            >
                              <HandCoins size={15} strokeWidth={2} />
                            </Link>
                          </div>
                        </div>

                        <div className="pointer-events-none relative z-10 mt-2.5 grid grid-cols-4 divide-x divide-[#ECEAE2] rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] py-2 text-center">
                          <div className="min-w-0 px-1">
                            <p className="truncate text-[12px] font-extrabold text-indigo-700 tabular-nums">
                              {financeLoading ? "…" : metrics.jarBalance}
                            </p>
                            <p className="mt-0.5 truncate text-[9px] font-medium text-slate-500">{amritStaticT("Balance Jar")}</p>
                          </div>
                          <div className="min-w-0 px-1">
                            <p className="truncate text-[12px] font-extrabold text-[#20223A] tabular-nums">
                              {financeLoading
                                ? "…"
                                : compactCurrency(metrics.pastDue)}
                            </p>
                            <p className="mt-0.5 truncate text-[9px] font-medium text-slate-500">{amritStaticT("Past Due")}</p>
                          </div>
                          <div className="min-w-0 px-1">
                            <p className="truncate text-[12px] font-extrabold text-[#20223A] tabular-nums">
                              {financeLoading
                                ? "…"
                                : compactCurrency(metrics.currentDue)}
                            </p>
                            <p className="mt-0.5 truncate text-[9px] font-medium text-slate-500">{amritStaticT("Current Due")}</p>
                          </div>
                          <div className="min-w-0 px-1">
                            <p
                              className={`truncate text-[12px] font-extrabold tabular-nums ${
                                metrics.hasDue
                                  ? "text-rose-600"
                                  : "text-emerald-700"
                              }`}
                            >
                              {financeLoading
                                ? "…"
                                : metrics.hasAdvance
                                  ? `+${compactCurrency(metrics.advanceAmount)}`
                                  : compactCurrency(metrics.totalDue)}
                            </p>
                            <p className="mt-0.5 truncate text-[9px] font-medium text-slate-500">
                              {metrics.hasDue
                                ? amritStaticT("Total Due")
                                : metrics.hasAdvance
                                  ? "Adv Amt"
                                  : "Settled"}
                            </p>
                          </div>
                        </div>
                      </article>
                    </SwipeToDelete>
                  );
                })}
              </div>)}</ResponsiveOnly>

              {/* =====================================
                  TABLET & DESKTOP TABLE (>= 768px) — SAME COLUMN DUE / ADVANCE
              ===================================== */}
              <ResponsiveOnly at="md" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[940px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#ECEAE2] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="w-12 py-3.5 pl-5 pr-2">
                        <button
                          type="button"
                          onClick={toggleSelectAllFiltered}
                          aria-label={
                            allFilteredSelected
                              ? amritStaticT("Deselect all visible customers")
                              : amritStaticT("Select all visible customers")
                          }
                          className="flex size-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          {allFilteredSelected ? (
                            <CheckSquare
                              size={17}
                              className="text-indigo-600"
                            />
                          ) : (
                            <Square size={17} />
                          )}
                        </button>
                      </th>
                      <th className="px-4 py-3.5">{amritStaticT("Customer")}</th>
                      <th className="px-4 py-3.5">{amritStaticT("Shift")}</th>
                      <th className="px-4 py-3.5">{amritStaticT("Due / Advance")}</th>
                      <th className="px-4 py-3.5">{amritStaticT("Balance Jar")}</th>
                      <th className="px-4 py-3.5">{amritStaticT("Group")}</th>
                      <th className="py-3.5 pl-4 pr-5 text-right">{amritStaticT("Actions")}</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#F1EFEA]">
                    {filteredCustomers.map((customer) => {
                      const metrics = customerMetricsMap[customer.id] || {};
                      const isSelected = selectedIds.has(customer.id);

                      return (
                        <tr
                          key={customer.id}
                          className={`group transition-colors duration-150 ${
                            isSelected
                              ? "bg-indigo-50/50"
                              : "hover:bg-[#FAF9F5]"
                          }`}
                        >
                          <td className="py-3.5 pl-5 pr-2">
                            <button
                              type="button"
                              onClick={() => toggleSelectOne(customer.id)}
                              aria-label={`Select ${customer.name}`}
                              aria-pressed={isSelected}
                              className="flex size-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-700"
                            >
                              {isSelected ? (
                                <CheckSquare
                                  size={17}
                                  className="text-indigo-600"
                                />
                              ) : (
                                <Square size={17} />
                              )}
                            </button>
                          </td>

                          <td className="px-4 py-3.5">
                            <Link
                              to={`/customers/${customer.id}`}
                              className="flex items-center gap-3"
                            >
                              <CustomerAvatar name={customer.name} />
                              <div className="min-w-0">
                                <p className="text-[13px] font-bold text-[#20223A] transition-colors group-hover:text-indigo-700">
                                  {customer.name}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-500">
                                  {customer.code
                                    ? `ID: ${customer.code}`
                                    : amritStaticT("Customer")}
                                  {customer.phone ? ` · ${customer.phone}` : ""}
                                </p>
                              </div>
                            </Link>
                          </td>

                          <td className="px-4 py-3.5 text-xs font-medium text-slate-600">
                            {customer.shift || customer.shifts || "—"}
                          </td>

                          <td className="px-4 py-3.5">
                            {financeLoading ? (
                              <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-500">{amritStaticT("Loading...")}</span>
                            ) : metrics.hasDue ? (
                              <span className="inline-flex rounded-full border border-rose-200/70 bg-rose-50 px-2.5 py-1 text-xs font-bold tabular-nums text-rose-700">
                                {currency(metrics.totalDue)}{" " + amritStaticT("Due")}</span>
                            ) : metrics.hasAdvance ? (
                              <span className="inline-flex rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-xs font-extrabold tabular-nums text-emerald-700">
                                +{currency(metrics.advanceAmount)}{" " + amritStaticT("Adv")}</span>
                            ) : (
                              <span className="inline-flex rounded-full border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-1 text-xs font-bold tabular-nums text-slate-600">
                                {currency(0)}
                              </span>
                            )}
                          </td>

                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex min-w-10 justify-center rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
                                metrics.jarBalance > 0
                                  ? "border border-amber-200/70 bg-amber-50 text-amber-800"
                                  : "border border-[#ECEAE2] bg-[#FAF9F5] text-slate-600"
                              }`}
                            >
                              {financeLoading ? "..." : metrics.jarBalance}
                            </span>
                          </td>

                          <td className="px-4 py-3.5">
                            <span className="inline-flex rounded-lg border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-1 text-xs font-semibold text-slate-700">
                              {customer.groupName || "General"}
                            </span>
                          </td>

                          <td className="py-3.5 pl-4 pr-5">
                            <div className="flex items-center justify-end gap-1.5">
                              <Link
                                to={`/customers/${customer.id}/edit`}
                                title="Edit customer"
                                aria-label="Edit customer"
                                className="inline-flex size-9 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-slate-600 transition-all duration-200 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 active:scale-95"
                              >
                                <Pencil size={15} />
                              </Link>

                              <IconButton
                                title="Permanently delete customer"
                                danger
                                disabled={
                                  actionLoading === customer.id || bulkDeleting
                                }
                                onClick={() =>
                                  setDeleteDialog({ mode: "single", customer })
                                }
                              >
                                <Trash2 size={15} />
                              </IconButton>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>)}</ResponsiveOnly>

              {/* TABLE FOOTER */}
              <footer className="flex flex-col gap-1.5 border-t border-[#F1EFEA] bg-[#FAF9F5]/80 px-4 py-3 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <p>{amritStaticT("Showing")}{" "}
                  <strong className="font-bold text-[#20223A]">
                    {filteredCustomers.length}
                  </strong>{" "}{amritStaticT("of")}{" "}
                  <strong className="font-bold text-[#20223A]">
                    {customers.length}
                  </strong>{" "}{amritStaticT("customers")}</p>
                <p className="text-slate-400">
                  Select checkboxes for bulk delete, or click any customer to view profile.
                </p>
              </footer>
            </>
          )}
        </section>
      </div>

      {/* SINGLE & BULK DELETE CONFIRMATION MODAL */}
      {deleteDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#20223A]/50 p-4 backdrop-blur-xs"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isDialogBusy) {
              setDeleteDialog(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-customer-title"
            className="w-full max-w-md rounded-3xl border border-[#E6E4DD] bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
              <Trash2 size={22} aria-hidden="true" />
            </div>

            <h2
              id="delete-customer-title"
              className="mt-4 text-lg font-extrabold tracking-tight text-[#20223A]"
            >
              {deleteDialog.mode === "bulk"
                ? `Delete ${deleteDialog.ids.length} selected customer${
                    deleteDialog.ids.length === 1 ? "" : "s"
                  }?`
                : amritStaticT("Permanently delete customer?")}
            </h2>

            <p className="mt-2 text-xs sm:text-sm leading-6 text-slate-600">
              {deleteDialog.mode === "bulk" ? (
                <>
                  You are about to permanently delete{" "}
                  <strong className="font-bold text-[#20223A]">
                    {deleteDialog.ids.length}{" " + amritStaticT("customer")}{deleteDialog.ids.length === 1 ? "" : "s"}
                  </strong>
                  . This action cannot be undone and may remove linked records.
                </>
              ) : (
                <>
                  You are about to delete{" "}
                  <strong className="font-bold text-[#20223A]">
                    {deleteDialog.customer?.name}
                  </strong>
                  . This action is irreversible and may affect linked records.
                </>
              )}
            </p>

            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={isDialogBusy}
                onClick={() => setDeleteDialog(null)}
                className="rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#20223A] transition hover:bg-slate-100 active:scale-95 disabled:opacity-50"
              >{amritStaticT("Cancel")}</button>

              <button
                type="button"
                onClick={() => void executeDelete()}
                disabled={isDialogBusy}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-rose-700 active:scale-95 disabled:opacity-50"
              >
                {isDialogBusy && (
                  <LoaderCircle
                    size={15}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                )}
                {deleteDialog.mode === "bulk"
                  ? `Delete ${deleteDialog.ids.length} Customers`
                  : amritStaticT("Delete Customer")}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
