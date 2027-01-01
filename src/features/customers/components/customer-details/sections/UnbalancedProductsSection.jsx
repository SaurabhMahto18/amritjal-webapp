import ResponsiveOnly from "../../../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../../../i18n/LanguageProvider";
import { memo, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowDownToLine,
  ArrowUpDown,
  ArrowUpRight,
  Boxes,
  Package,
  RefreshCw,
  RotateCcw,
  Scale,
  Search,
  Droplets,
  Sparkles,
  X,
} from "lucide-react";

function getNumber(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function getProductName(product) {
  return (
    product.productName ||
    product.product_name ||
    product.name ||
    product.product?.name ||
    "Unnamed Product"
  );
}

function getDelivered(product) {
  return (
    getNumber(
      product.totalDelivered ??
        product.total_delivered ??
        product.deliveredQuantity ??
        product.delivered_quantity ??
        product.delivered
    ) ?? 0
  );
}

function getReturned(product) {
  return (
    getNumber(
      product.totalReturned ??
        product.total_returned ??
        product.totalReceived ??
        product.total_received ??
        product.receivedQuantity ??
        product.received_quantity ??
        product.returned ??
        product.received
    ) ?? 0
  );
}

function getBalance(product) {
  const explicitBalance = getNumber(
    product.balanceQuantity ?? product.balance_quantity ?? product.balance
  );

  if (explicitBalance !== null) return explicitBalance;

  const hasDelivered =
    product.totalDelivered !== undefined ||
    product.total_delivered !== undefined ||
    product.deliveredQuantity !== undefined ||
    product.delivered_quantity !== undefined ||
    product.delivered !== undefined;

  const hasReturned =
    product.totalReturned !== undefined ||
    product.total_returned !== undefined ||
    product.totalReceived !== undefined ||
    product.total_received !== undefined ||
    product.receivedQuantity !== undefined ||
    product.received_quantity !== undefined ||
    product.returned !== undefined ||
    product.received !== undefined;

  return hasDelivered && hasReturned
    ? getDelivered(product) - getReturned(product)
    : null;
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });
}

function getBalanceStatus(balance) {
  if (balance === null) {
    return {
      label: "Unavailable",
      className: "border border-[#ECEAE2] bg-[#FAF9F5] text-slate-600",
    };
  }

  if (balance > 0) {
    return {
      label: "With Customer",
      className: "border border-rose-200/80 bg-rose-50 text-rose-700",
    };
  }

  if (balance < 0) {
    return {
      label: "Extra Returned",
      className: "border border-amber-200/80 bg-amber-50 text-amber-800",
    };
  }

  return {
    label: "Balanced",
    className: "border border-emerald-200/80 bg-emerald-50 text-emerald-700",
  };
}

function SummaryCard({ label, value, description, icon: Icon, tone }) {
  const tones = {
    indigo: "bg-indigo-50 text-indigo-700 ring-indigo-100",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    rose: "bg-rose-50 text-rose-700 ring-rose-100",
    amber: "bg-amber-50 text-amber-800 ring-amber-100",
  };

  return (
    <article className="min-w-0 rounded-2xl border border-[#E6E4DD] bg-white p-3.5 shadow-[0_6px_20px_rgba(32,34,58,0.035)] transition-all hover:border-indigo-200/80 sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {label}
        </p>

        <span
          className={`flex size-8 sm:size-9 shrink-0 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}
        >
          <Icon size={17} aria-hidden="true" />
        </span>
      </div>

      <p className="mt-1.5 text-lg sm:text-2xl font-extrabold tracking-tight tabular-nums text-[#20223A]">
        {formatNumber(value)}
      </p>

      <p className="mt-0.5 truncate text-[10px] sm:text-[11px] text-slate-500">
        {description}
      </p>
    </article>
  );
}

function ProductBalanceCard({ product }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const name = getProductName(product);
  const delivered = getDelivered(product);
  const returned = getReturned(product);
  const balance = getBalance(product);
  const status = getBalanceStatus(balance);

  const returnRatio =
    delivered > 0 ? Math.min(100, Math.round((returned / delivered) * 100)) : 0;

  return (
    <article className="min-w-0 rounded-2xl border border-[#E6E4DD] bg-white p-3.5 shadow-2xs transition-all hover:border-indigo-200/80 sm:p-4">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700">
          <Droplets size={18} aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1">
          <h4 className="break-words text-xs sm:text-sm font-extrabold text-[#20223A]">
            {name}
          </h4>

          <p className="mt-0.5 text-[11px] text-slate-500">
            {product.unit ? `Unit: ${product.unit}` : "Returnable container"}
            {delivered > 0 ? ` · ${returnRatio}% returned` : ""}
          </p>
        </div>

        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${status.className}`}
        >
          {status.label}
        </span>
      </div>

      {/* Visual return progress bar */}
      {delivered > 0 && (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#F1EFEA]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              balance > 0
                ? "bg-rose-500"
                : balance < 0
                  ? "bg-amber-500"
                  : "bg-emerald-500"
            }`}
            style={{ width: `${returnRatio}%` }}
          />
        </div>
      )}

      <div className="mt-3 grid grid-cols-3 divide-x divide-[#ECEAE2] rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] py-2 text-center">
        <div className="min-w-0 px-1">
          <p className="text-[10px] font-semibold text-slate-500">{amritStaticT("Delivered")}</p>
          <p className="mt-0.5 text-xs sm:text-sm font-extrabold tabular-nums text-[#20223A]">
            {formatNumber(delivered)}
          </p>
        </div>

        <div className="min-w-0 px-1">
          <p className="text-[10px] font-semibold text-slate-500">{amritStaticT("Returned")}</p>
          <p className="mt-0.5 text-xs sm:text-sm font-extrabold tabular-nums text-[#20223A]">
            {formatNumber(returned)}
          </p>
        </div>

        <div className="min-w-0 px-1">
          <p className="text-[10px] font-semibold text-slate-500">{amritStaticT("Balance")}</p>
          <p
            className={`mt-0.5 text-xs sm:text-sm font-extrabold tabular-nums ${
              balance > 0
                ? "text-rose-600"
                : balance < 0
                  ? "text-amber-700"
                  : "text-emerald-700"
            }`}
          >
            {balance === null ? "—" : formatNumber(Math.abs(balance))}
          </p>
        </div>
      </div>
    </article>
  );
}

function UnbalancedProductsSection({
  customer,
  products = [],
  loading = false,
  error = "",
  onRefresh,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [search, setSearch] = useState("");
  const [balanceFilter, setBalanceFilter] = useState("all");
  const [sortBy, setSortBy] = useState("balance-desc");

  const safeProducts = Array.isArray(products) ? products : [];

  const summary = useMemo(() => {
    return safeProducts.reduce(
      (result, product) => {
        const delivered = getDelivered(product);
        const returned = getReturned(product);
        const balance = getBalance(product);

        result.totalDelivered += delivered;
        result.totalReturned += returned;

        if (balance !== null) {
          if (balance > 0) {
            result.customerHas += balance;
            result.withCustomerCount += 1;
          } else if (balance < 0) {
            result.extraReturned += Math.abs(balance);
            result.extraReturnedCount += 1;
          } else {
            result.balancedCount += 1;
          }
        }

        return result;
      },
      {
        totalDelivered: 0,
        totalReturned: 0,
        customerHas: 0,
        extraReturned: 0,
        withCustomerCount: 0,
        extraReturnedCount: 0,
        balancedCount: 0,
      }
    );
  }, [safeProducts]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return safeProducts
      .filter((product) => {
        const name = getProductName(product).toLowerCase();
        const balance = getBalance(product);

        const matchesSearch =
          !query ||
          name.includes(query) ||
          String(product.sku || "").toLowerCase().includes(query);

        const matchesBalance =
          balanceFilter === "all" ||
          (balanceFilter === "with-customer" &&
            balance !== null &&
            balance > 0) ||
          (balanceFilter === "extra-returned" &&
            balance !== null &&
            balance < 0) ||
          (balanceFilter === "balanced" && balance === 0);

        return matchesSearch && matchesBalance;
      })
      .sort((a, b) => {
        if (sortBy === "delivered-desc") {
          return getDelivered(b) - getDelivered(a);
        }
        if (sortBy === "name-asc") {
          return getProductName(a).localeCompare(getProductName(b));
        }
        return Math.abs(getBalance(b) ?? 0) - Math.abs(getBalance(a) ?? 0);
      });
  }, [safeProducts, search, balanceFilter, sortBy]);

  function resetFilters() {
    setSearch("");
    setBalanceFilter("all");
    setSortBy("balance-desc");
  }

  function exportCsv() {
    if (!filteredProducts.length) return;

    const headers = [
      "Product",
      "Unit",
      "Delivered",
      "Returned",
      "Balance",
      "Status",
    ];
    const rows = filteredProducts.map((product) => {
      const balance = getBalance(product);
      const status = getBalanceStatus(balance);
      return [
        getProductName(product),
        product.unit ?? "",
        getDelivered(product),
        getReturned(product),
        balance ?? "",
        status.label,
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
    link.download = "unbalanced-products.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  const recoveryPercent =
    summary.totalDelivered > 0
      ? Math.min(
          100,
          Math.round((summary.totalReturned / summary.totalDelivered) * 100)
        )
      : 100;

  return (
    <section
      aria-labelledby="unbalanced-products-title"
      className="min-w-0 space-y-3.5 sm:space-y-5 font-sans text-[#20223A]"
    >
      {/* EXECUTIVE DARK HERO HEADER */}
      <header className="relative overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#2E3154] bg-gradient-to-br from-[#20223A] via-[#282B4A] to-[#1A1C30] p-4 text-white shadow-[0_12px_32px_rgba(32,34,58,0.12)] sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-indigo-500/20 blur-2xl" />

        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex size-10 sm:size-11 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-indigo-200">
              <Scale size={20} aria-hidden="true" />
            </div>

            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
                <Sparkles size={10} aria-hidden="true" />
                Container Reconciliation
              </span>

              <h2
                id="unbalanced-products-title"
                className="mt-1.5 text-base sm:text-xl font-extrabold tracking-tight text-white"
              >{amritStaticT("Unbalanced Products")}</h2>

              <p className="mt-0.5 text-[11px] sm:text-xs text-slate-300">
                {customer?.name
                  ? `Empty jar & container ledger for ${customer.name}`
                  : "Product-wise delivered vs. returned container balance"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {filteredProducts.length > 0 && (
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-bold text-white transition hover:bg-white/20 active:scale-95"
              >
                <ArrowDownToLine size={14} aria-hidden="true" />
                <span className="hidden sm:inline">{amritStaticT("Export CSV")}</span>
              </button>
            )}

            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                className="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-xl bg-white px-3 text-xs font-bold text-[#20223A] shadow-2xs transition hover:bg-indigo-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  size={14}
                  className={loading ? "animate-spin" : ""}
                  aria-hidden="true"
                />
                <span>{amritStaticT("Refresh")}</span>
              </button>
            )}
          </div>
        </div>

        {/* Recovery Efficiency Bar */}
        {safeProducts.length > 0 && (
          <div className="relative mt-4 rounded-2xl border border-white/10 bg-black/20 p-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-300">
                Container Return Rate
              </span>
              <span className="font-extrabold text-indigo-200 tabular-nums">
                {recoveryPercent}% ({formatNumber(summary.totalReturned)} /{" "}
                {formatNumber(summary.totalDelivered)})
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-emerald-400 transition-all duration-500"
                style={{ width: `${recoveryPercent}%` }}
              />
            </div>
          </div>
        )}
      </header>

      {/* LOADING STATE */}
      {loading && safeProducts.length === 0 ? (
        <div className="flex min-h-44 flex-col items-center justify-center rounded-[20px] border border-[#E6E4DD] bg-white p-6 text-center shadow-2xs">
          <RefreshCw
            size={24}
            className="animate-spin text-indigo-600"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-bold text-[#20223A]">{amritStaticT("Loading product balances...")}</p>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-xs sm:text-sm text-rose-900"
        >
          <AlertCircle
            size={18}
            className="mt-0.5 shrink-0 text-rose-600"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="font-bold">Unable to load product balances</p>
            <p className="mt-0.5 break-words text-rose-800">{error}</p>
          </div>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="shrink-0 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
            >{amritStaticT("Retry")}</button>
          )}
        </div>
      ) : (
        <>
          {/* SUMMARY METRICS (2x2 Mobile, 4-col Desktop) */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 xl:grid-cols-4">
            <SummaryCard
              label={amritStaticT("Tracked Items")}
              value={safeProducts.length}
              description={amritStaticT("Products with jar activity")}
              icon={Package}
              tone="indigo"
            />

            <SummaryCard
              label={amritStaticT("Total Delivered")}
              value={summary.totalDelivered}
              description={amritStaticT("Containers sent out")}
              icon={ArrowUpRight}
              tone="amber"
            />

            <SummaryCard
              label={amritStaticT("Total Returned")}
              value={summary.totalReturned}
              description={amritStaticT("Empty containers received")}
              icon={ArrowDownLeft}
              tone="emerald"
            />

            <SummaryCard
              label={amritStaticT("With Customer")}
              value={summary.customerHas}
              description={amritStaticT("Unreturned containers due")}
              icon={Boxes}
              tone="rose"
            />
          </div>

          {summary.extraReturned > 0 && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/80 px-4 py-3">
              <AlertCircle
                size={17}
                className="mt-0.5 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <div>
                <p className="text-xs font-extrabold text-amber-950">
                  Extra Returned: {formatNumber(summary.extraReturned)} units
                </p>
                <p className="mt-0.5 text-[11px] leading-4 text-amber-800">
                  Returned quantity exceeds delivered quantity for one or more items. Verify opening delivery balances if needed.
                </p>
              </div>
            </div>
          )}

          {/* FILTER & SEARCH TOOLBAR */}
          <section className="rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* Pill Filter Tabs */}
              <div
                role="group"
                aria-label={amritStaticT("Filter by container balance status")}
                className="flex items-center gap-1 overflow-x-auto rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {[
                  {
                    key: "all",
                    label: "All",
                    count: safeProducts.length,
                  },
                  {
                    key: "with-customer",
                    label: "With Customer",
                    count: summary.withCustomerCount,
                  },
                  {
                    key: "extra-returned",
                    label: "Extra Returned",
                    count: summary.extraReturnedCount,
                  },
                  {
                    key: "balanced",
                    label: "Balanced",
                    count: summary.balancedCount,
                  },
                ].map((tab) => {
                  const active = balanceFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setBalanceFilter(tab.key)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${
                        active
                          ? "bg-[#20223A] text-white shadow-2xs"
                          : "text-slate-600 hover:text-[#20223A]"
                      }`}
                    >
                      <span>{amritStaticT(tab.label)}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] tabular-nums ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-white text-slate-500 border border-[#ECEAE2]"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Search & Sort Controls */}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative min-w-0 sm:w-56">
                  <Search
                    size={15}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder={amritStaticT("Search product or SKU...")}
                    aria-label={amritStaticT("Search products")}
                    className="h-9 sm:h-10 w-full min-w-0 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] pl-9 pr-8 text-xs sm:text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                  />

                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      aria-label={amritStaticT("Clear search")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/60 hover:text-[#20223A]"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <div className="relative sm:w-44">
                  <ArrowUpDown
                    size={14}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <select
                    value={sortBy}
                    onChange={(event) => setSortBy(event.target.value)}
                    aria-label={amritStaticT("Sort products")}
                    className="h-9 sm:h-10 w-full appearance-none rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] pl-8 pr-3 text-xs font-bold text-[#20223A] outline-none focus:border-indigo-500 focus:bg-white"
                  >
                    <option value="balance-desc">Highest Balance</option>
                    <option value="delivered-desc">Most Delivered</option>
                    <option value="name-asc">Product Name (A–Z)</option>
                  </select>
                </div>
              </div>
            </div>

            {(search || balanceFilter !== "all" || sortBy !== "balance-desc") && (
              <div className="mt-2.5 flex justify-end border-t border-[#F1EFEA] pt-2">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  <span>{amritStaticT("Reset Filters")}</span>
                </button>
              </div>
            )}
          </section>

          {/* PRODUCT LIST */}
          <section className="min-w-0 space-y-3">
            <div className="flex items-center justify-between gap-3 px-0.5">
              <h3 className="text-xs sm:text-sm font-extrabold text-[#20223A]">{amritStaticT("Product-wise Container Balance")}</h3>

              <span className="rounded-full border border-[#ECEAE2] bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-600 tabular-nums">
                {filteredProducts.length}{" " + amritStaticT("of") + " "}{safeProducts.length}
              </span>
            </div>

            {safeProducts.length === 0 ? (
              <div className="rounded-[20px] border border-dashed border-[#E6E4DD] bg-white px-4 py-12 text-center">
                <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
                  <Package size={24} aria-hidden="true" />
                </div>
                <p className="mt-3.5 text-sm font-extrabold text-[#20223A]">
                  No jar transactions found
                </p>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-slate-500">
                  Product-wise container balance details will appear once delivered or returned jar entries are recorded.
                </p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-[#E6E4DD] bg-white p-8 text-center">
                <Search
                  size={24}
                  className="mx-auto text-slate-300"
                  aria-hidden="true"
                />
                <p className="mt-2.5 text-sm font-extrabold text-[#20223A]">
                  No matching products
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                >{amritStaticT("Clear filters")}</button>
              </div>
            ) : (
              <>
                {/* Mobile cards */}
                <ResponsiveOnly at="md" wide={false}>{()=>(<div data-jv-motion-list="true" className="grid grid-cols-1 gap-2.5 md:hidden">
                  {filteredProducts.map((product, index) => (
                    <ProductBalanceCard
                      key={product.productId || product.id || index}
                      product={product}
                    />
                  ))}
                </div>)}</ResponsiveOnly>

                {/* Desktop table */}
                <ResponsiveOnly at="md" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-hidden rounded-[20px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)] md:block">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#ECEAE2] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          <th className="px-5 py-3.5">{amritStaticT("Product")}</th>
                          <th className="px-5 py-3.5 text-right">{amritStaticT("Delivered")}</th>
                          <th className="px-5 py-3.5 text-right">{amritStaticT("Returned")}</th>
                          <th className="px-5 py-3.5 text-right">{amritStaticT("Balance")}</th>
                          <th className="px-5 py-3.5 text-right">{amritStaticT("Status")}</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-[#F1EFEA]">
                        {filteredProducts.map((product, index) => {
                          const delivered = getDelivered(product);
                          const returned = getReturned(product);
                          const balance = getBalance(product);
                          const status = getBalanceStatus(balance);
                          const ratio =
                            delivered > 0
                              ? Math.min(
                                  100,
                                  Math.round((returned / delivered) * 100)
                                )
                              : 0;

                          return (
                            <tr
                              key={product.productId || product.id || index}
                              className="transition-colors hover:bg-[#FAF9F5]"
                            >
                              <td className="px-5 py-3.5">
                                <div className="flex items-center gap-3">
                                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700">
                                    <Droplets size={17} aria-hidden="true" />
                                  </span>

                                  <div className="min-w-0 flex-1">
                                    <p className="text-[13px] font-bold text-[#20223A]">
                                      {getProductName(product)}
                                    </p>
                                    <div className="mt-1 flex items-center gap-2">
                                      <span className="text-[11px] text-slate-500">
                                        {product.unit
                                          ? `Unit: ${product.unit}`
                                          : "Container"}
                                      </span>
                                      {delivered > 0 && (
                                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#ECEAE2]">
                                          <div
                                            className={`h-full rounded-full ${
                                              balance > 0
                                                ? "bg-rose-500"
                                                : balance < 0
                                                  ? "bg-amber-500"
                                                  : "bg-emerald-500"
                                            }`}
                                            style={{ width: `${ratio}%` }}
                                          />
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>

                              <td className="px-5 py-3.5 text-right text-xs font-bold tabular-nums text-[#20223A]">
                                {formatNumber(delivered)}
                              </td>

                              <td className="px-5 py-3.5 text-right text-xs font-bold tabular-nums text-[#20223A]">
                                {formatNumber(returned)}
                              </td>

                              <td
                                className={`px-5 py-3.5 text-right text-sm font-extrabold tabular-nums ${
                                  balance > 0
                                    ? "text-rose-600"
                                    : balance < 0
                                      ? "text-amber-700"
                                      : "text-emerald-700"
                                }`}
                              >
                                {balance === null
                                  ? "—"
                                  : formatNumber(Math.abs(balance))}
                              </td>

                              <td className="px-5 py-3.5 text-right">
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${status.className}`}
                                >
                                  {status.label}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>)}</ResponsiveOnly>
              </>
            )}
          </section>
        </>
      )}
    </section>
  );
}

export default memo(UnbalancedProductsSection);
