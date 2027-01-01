import ResponsiveOnly from "../../../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../../../i18n/LanguageProvider";
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  FileText,
  IndianRupee,
  ChevronRight,
  Receipt,
  Wallet,
  CircleCheck,
  Clock3,
  AlertCircle,
  X,
  ArrowDownToLine,
  Sparkles,
  UserRound,
  HandCoins,
} from "lucide-react";

import paymentService from "../../../../payments/services/paymentService";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const mobileCurrency = (value) =>
  `₹${new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0))}/-`;

const getDateValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value).slice(0, 10)
    : date.toISOString().slice(0, 10);
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function formatPeriodHeading(startValue, endValue, fallbackDate) {
  const start = startValue ? new Date(startValue) : null;
  const end = endValue ? new Date(endValue) : null;

  if (
    start &&
    end &&
    !Number.isNaN(start.getTime()) &&
    !Number.isNaN(end.getTime())
  ) {
    const startDay = String(start.getDate()).padStart(2, "0");
    const endDay = String(end.getDate()).padStart(2, "0");
    const endMonth = end.toLocaleDateString("en-US", { month: "long" });
    const endYear = end.getFullYear();

    if (
      start.getMonth() === end.getMonth() &&
      start.getFullYear() === end.getFullYear()
    ) {
      return `${startDay} - ${endDay} ${endMonth}, ${endYear}`;
    }

    const startMonth = start.toLocaleDateString("en-US", { month: "short" });
    return `${startDay} ${startMonth} - ${endDay} ${endMonth}, ${endYear}`;
  }

  return formatDate(fallbackDate);
}

const getAmount = (invoice, ...keys) => {
  for (const key of keys) {
    if (invoice[key] !== undefined && invoice[key] !== null) {
      return Number(invoice[key]) || 0;
    }
  }
  return 0;
};

const getPayable = (invoice) =>
  getAmount(
    invoice,
    "amountToPay",
    "amount_to_pay",
    "payableAmount",
    "payable_amount",
    "totalAmount",
    "total_amount",
    "total",
    "amount"
  );

const getPaid = (invoice) =>
  getAmount(invoice, "paidAmount", "paid_amount", "amount_paid");

const getStatus = (invoice) => {
  const rawStatus = String(invoice.status || "").toLowerCase();
  const total = getPayable(invoice);
  const paid = getPaid(invoice);

  if (total > 0 && paid >= total) return "Paid";
  if (["paid", "completed", "settled"].includes(rawStatus)) return "Paid";
  if (paid > 0) return "Partial";
  if (["partial", "partially_paid"].includes(rawStatus)) return "Partial";
  if (["unpaid", "pending", "due"].includes(rawStatus)) return "Unpaid";

  return "Unpaid";
};

const getInvoiceNumber = (invoice) =>
  invoice.invoiceNumber ||
  invoice.invoice_number ||
  invoice.invoiceNo ||
  invoice.invoice_no ||
  invoice.id ||
  "—";

const getInvoiceDate = (invoice) =>
  invoice.invoiceDate || invoice.invoice_date || invoice.date;

function StatusBadge({ status }) {
  const styles = {
    Paid: "border-emerald-200/80 bg-emerald-50 text-emerald-700",
    Partial: "border-amber-200/80 bg-amber-50 text-amber-800",
    Unpaid: "border-rose-200/80 bg-rose-50 text-rose-700",
  };

  const icons = {
    Paid: <CircleCheck size={12} aria-hidden="true" />,
    Partial: <Clock3 size={12} aria-hidden="true" />,
    Unpaid: <AlertCircle size={12} aria-hidden="true" />,
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] sm:text-xs font-extrabold ${
        styles[status] || styles.Unpaid
      }`}
    >
      {icons[status] || icons.Unpaid}
      <span>{status}</span>
    </span>
  );
}

function SummaryCard({ title, value, icon, subtitle, tone = "indigo" }) {
  const tones = {
    indigo: "bg-indigo-50 text-indigo-700 ring-indigo-100",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    rose: "bg-rose-50 text-rose-700 ring-rose-100",
  };

  const valueColors = {
    indigo: "text-[#20223A]",
    emerald: "text-emerald-700",
    rose: "text-rose-700",
  };

  return (
    <article className="min-w-0 rounded-2xl border border-[#E6E4DD] bg-white p-3 shadow-[0_6px_20px_rgba(32,34,58,0.035)] transition-all hover:border-indigo-200/80 sm:p-4">
      <div className="flex min-w-0 items-start justify-between gap-1.5">
        <p className="min-w-0 truncate text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {title}
        </p>
        <span
          className={`flex size-7 sm:size-9 shrink-0 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}
        >
          {icon}
        </span>
      </div>
      <p
        className={`mt-1.5 truncate text-xs sm:text-xl lg:text-2xl font-extrabold tracking-tight tabular-nums ${
          valueColors[tone] || valueColors.indigo
        }`}
      >
        {value}
      </p>
      {subtitle && (
        <p className="mt-0.5 hidden truncate text-[11px] text-slate-500 sm:block">
          {subtitle}
        </p>
      )}
    </article>
  );
}

export default function CustomerInvoicesSection({
  customer,
  invoices = [],
  loading = false,
  error = "",
  onInvoiceClick,
  onQuickPayClick,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [liveTotalPaid, setLiveTotalPaid] = useState(null);

  const safeInvoices = Array.isArray(invoices) ? invoices : [];

  // Load customer's total received payments directly and listen for live updates
  useEffect(() => {
    let active = true;

    async function loadCustomerPaidTotal() {
      if (!customer?.id) return;
      try {
        const list = await paymentService.getCustomerPayments(customer.id);
        if (!active) return;
        const sum = (Array.isArray(list) ? list : []).reduce(
          (acc, p) => acc + (Number(p.amount ?? p.payment_amount ?? 0) || 0),
          0
        );
        setLiveTotalPaid(sum);
      } catch (err) {
        console.warn("Could not load customer payments for invoice sync:", err);
      }
    }

    void loadCustomerPaidTotal();
    window.addEventListener("amrit-jal-payments-updated", loadCustomerPaidTotal);
    return () => {
      active = false;
      window.removeEventListener(
        "amrit-jal-payments-updated",
        loadCustomerPaidTotal
      );
    };
  }, [customer?.id]);

  // Allocate received payments across invoices (oldest first); extra goes to Advance on latest invoice
  const settledInvoices = useMemo(() => {
    if (liveTotalPaid === null) return safeInvoices;

    const sorted = [...safeInvoices].sort((a, b) => {
      const da = new Date(getInvoiceDate(a) || a.created_at || 0).getTime();
      const db = new Date(getInvoiceDate(b) || b.created_at || 0).getTime();
      return da - db;
    });

    let remainingPool = Math.max(0, liveTotalPaid);
    const settledMap = new Map();

    sorted.forEach((inv, index) => {
      const totalAmt = getPayable(inv);
      const dbPaid = getPaid(inv);
      const isLast = index === sorted.length - 1;

      let effectivePaid = dbPaid;
      if (remainingPool > 0 || liveTotalPaid > 0) {
        if (isLast) {
          effectivePaid = Math.max(dbPaid, remainingPool);
          remainingPool = 0;
        } else {
          const take = Math.min(totalAmt, remainingPool);
          effectivePaid = Math.max(dbPaid, take);
          remainingPool = Math.max(0, remainingPool - effectivePaid);
        }
      }

      const nextStatus =
        totalAmt > 0 && effectivePaid >= totalAmt
          ? "paid"
          : effectivePaid > 0
          ? "partial"
          : "unpaid";

      settledMap.set(inv.id || getInvoiceNumber(inv), {
        ...inv,
        paidAmount: effectivePaid,
        paid_amount: effectivePaid,
        amount_paid: effectivePaid,
        status: nextStatus,
      });
    });

    return safeInvoices.map(
      (inv) => settledMap.get(inv.id || getInvoiceNumber(inv)) || inv
    );
  }, [safeInvoices, liveTotalPaid]);

  const statusCounts = useMemo(() => {
    return settledInvoices.reduce(
      (acc, inv) => {
        const s = getStatus(inv).toLowerCase();
        acc.all += 1;
        if (s === "paid") acc.paid += 1;
        else if (s === "partial") acc.partial += 1;
        else acc.unpaid += 1;
        return acc;
      },
      { all: 0, paid: 0, partial: 0, unpaid: 0 }
    );
  }, [settledInvoices]);

  const filteredInvoices = useMemo(() => {
    const query = search.trim().toLowerCase();

    return settledInvoices.filter((invoice) => {
      const invoiceNumber = String(getInvoiceNumber(invoice)).toLowerCase();
      const date = getDateValue(getInvoiceDate(invoice));
      const status = getStatus(invoice).toLowerCase();

      const matchesSearch =
        !query ||
        invoiceNumber.includes(query) ||
        String(customer?.name || "").toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" || status === statusFilter;

      const matchesFrom = !fromDate || (date && date >= fromDate);
      const matchesTo = !toDate || (date && date <= toDate);

      return matchesSearch && matchesStatus && matchesFrom && matchesTo;
    });
  }, [settledInvoices, search, statusFilter, fromDate, toDate, customer?.name]);

  const totals = useMemo(() => {
    return filteredInvoices.reduce(
      (result, invoice) => {
        const total = getPayable(invoice);
        const paid = getPaid(invoice);

        result.total += total;
        result.paid += paid;
        result.due += Math.max(0, total - paid);
        result.advance += Math.max(0, paid - total);

        return result;
      },
      { total: 0, paid: 0, due: 0, advance: 0 }
    );
  }, [filteredInvoices]);

  const netDiff = totals.total - totals.paid;
  const hasNetAdvance = netDiff < 0;
  const netAdvanceAmount = Math.abs(Math.min(0, netDiff));
  const netPendingDue = Math.max(0, netDiff);

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setFromDate("");
    setToDate("");
  };

  const exportCsv = () => {
    if (!filteredInvoices.length) return;

    const headers = [
      "Invoice Number",
      "Billing Period",
      "Invoice Amount",
      "Paid",
      "Balance Due",
      "Advance Paid",
      "Status",
    ];

    const rows = filteredInvoices.map((inv) => {
      const payable = getPayable(inv);
      const paid = getPaid(inv);
      return [
        getInvoiceNumber(inv),
        formatPeriodHeading(
          inv.startDate || inv.start_date,
          inv.endDate || inv.end_date,
          getInvoiceDate(inv)
        ),
        payable,
        paid,
        Math.max(0, payable - paid),
        Math.max(0, paid - payable),
        getStatus(inv),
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
    link.download = "customer-invoices.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const hasFilters = Boolean(
    search || statusFilter !== "all" || fromDate || toDate
  );

  const openInvoice = (invoice) => {
    if (onInvoiceClick) onInvoiceClick(invoice);
  };

  const collectionRate =
    totals.total > 0
      ? Math.min(100, Math.round((totals.paid / totals.total) * 100))
      : 100;

  return (
    <section
      aria-labelledby="customer-invoices-heading"
      className="min-w-0 space-y-3.5 sm:space-y-5 font-sans text-[#20223A]"
    >
      {/* EXECUTIVE DARK HERO HEADER */}
      <header className="relative overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#2E3154] bg-gradient-to-br from-[#20223A] via-[#282B4A] to-[#1A1C30] p-4 text-white shadow-[0_12px_32px_rgba(32,34,58,0.12)] sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-indigo-500/20 blur-2xl" />

        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex size-10 sm:size-11 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-indigo-200">
              <Receipt size={20} aria-hidden="true" />
            </span>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
                  <Sparkles size={10} aria-hidden="true" />
                  Billing & Statements
                </span>

                <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-200 tabular-nums">
                  {filteredInvoices.length}{" " + amritStaticT("Invoices")}</span>
              </div>

              <h2
                id="customer-invoices-heading"
                className="mt-1.5 text-base sm:text-xl font-extrabold tracking-tight text-white"
              >{amritStaticT("Invoices & Billing")}</h2>

              <p className="mt-0.5 text-[11px] sm:text-xs text-slate-300">
                Billing statements, paid amounts & advance balance for{" "}
                <strong className="font-bold text-white">
                  {customer?.name || "this customer"}
                </strong>
              </p>
            </div>
          </div>

          {filteredInvoices.length > 0 && (
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex h-9 sm:h-10 shrink-0 items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-bold text-[#20223A] shadow-2xs transition hover:bg-indigo-50 active:scale-95"
            >
              <ArrowDownToLine size={14} aria-hidden="true" />
              <span>{amritStaticT("Export CSV")}</span>
            </button>
          )}
        </div>

        {/* Collection Progress Strip */}
        {settledInvoices.length > 0 && (
          <div className="relative mt-4 rounded-2xl border border-white/10 bg-black/20 p-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-300">
                Invoice Collection Rate
              </span>
              <span className="font-extrabold text-indigo-200 tabular-nums">
                {collectionRate}% Collected ({currency(totals.paid)} /{" "}
                {currency(totals.total)})
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-emerald-400 transition-all duration-500"
                style={{ width: `${collectionRate}%` }}
              />
            </div>
          </div>
        )}
      </header>

      {/* 3-COLUMN SUMMARY METRICS (AUTO SWITCHES DUE TO ADVANCE) */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3.5">
        <SummaryCard
          title={amritStaticT("Total Billed")}
          value={currency(totals.total)}
          icon={<FileText size={17} aria-hidden="true" />}
          subtitle={amritStaticT("Filtered invoice sum")}
          tone="indigo"
        />
        <SummaryCard
          title={amritStaticT("Amount Paid")}
          value={currency(totals.paid)}
          icon={<Wallet size={17} aria-hidden="true" />}
          subtitle={amritStaticT("Total settled amount")}
          tone="emerald"
        />
        {hasNetAdvance ? (
          <SummaryCard
            title={amritStaticT("Advance Paid")}
            value={currency(netAdvanceAmount)}
            icon={<CircleCheck size={17} aria-hidden="true" />}
            subtitle={amritStaticT("Extra credit balance")}
            tone="emerald"
          />
        ) : (
          <SummaryCard
            title={amritStaticT("Pending Due")}
            value={currency(netPendingDue)}
            icon={<IndianRupee size={17} aria-hidden="true" />}
            subtitle={amritStaticT("Remaining unpaid balance")}
            tone="rose"
          />
        )}
      </div>

      {/* SEARCH & STATUS PILL FILTER BAR */}
      <section className="rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Status Pill Switcher */}
          <div
            role="group"
            aria-label={amritStaticT("Filter invoices by payment status")}
            className="flex items-center gap-1 overflow-x-auto rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {[
              { key: "all", label: "All", count: statusCounts.all },
              { key: "paid", label: "Paid", count: statusCounts.paid },
              { key: "partial", label: "Partial", count: statusCounts.partial },
              { key: "unpaid", label: "Unpaid", count: statusCounts.unpaid },
            ].map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(tab.key)}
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
                        : "border border-[#ECEAE2] bg-white text-slate-500"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Date Drawer Toggle */}
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1 sm:w-60">
              <Search
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={amritStaticT("Search invoice #...")}
                aria-label={amritStaticT("Search invoices")}
                className="h-10 w-full min-w-0 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] pl-9 pr-8 text-xs sm:text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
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

            <button
              type="button"
              onClick={() => setShowFilters((value) => !value)}
              aria-expanded={showFilters}
              className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition ${
                showFilters || fromDate || toDate
                  ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                  : "border-[#E6E4DD] bg-[#FAF9F5] text-[#20223A] hover:bg-white"
              }`}
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              <span>Dates</span>
              {(fromDate || toDate) && (
                <span className="size-1.5 rounded-full bg-indigo-600" />
              )}
            </button>

            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                title={amritStaticT("Reset all filters")}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-xl px-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100 hover:text-[#20223A]"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span className="hidden sm:inline">{amritStaticT("Reset")}</span>
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Date Range Drawer */}
        {showFilters && (
          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-[#F1EFEA] pt-3 sm:grid-cols-2">
            <label className="block text-[11px] font-bold text-slate-600">{amritStaticT("From Date")}<input
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) => setFromDate(event.target.value)}
                className="mt-1.5 h-10 w-full min-w-0 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs sm:text-sm font-bold text-[#20223A] outline-none focus:border-indigo-500 focus:bg-white"
              />
            </label>

            <label className="block text-[11px] font-bold text-slate-600">{amritStaticT("To Date")}<input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) => setToDate(event.target.value)}
                className="mt-1.5 h-10 w-full min-w-0 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs sm:text-sm font-bold text-[#20223A] outline-none focus:border-indigo-500 focus:bg-white"
              />
            </label>
          </div>
        )}
      </section>

      {/* INVOICE REGISTER (PC: Table | Mobile: Screenshot-style Period Cards) */}
      {loading ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2.5 rounded-[20px] border border-[#E6E4DD] bg-white p-12 text-xs sm:text-sm font-bold text-[#20223A]"
        >
          <span className="size-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          <span>{amritStaticT("Loading invoices...")}</span>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-center rounded-[20px] border border-rose-200 bg-white p-10 text-center"
        >
          <div className="flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
            <AlertCircle size={24} aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-extrabold text-[#20223A]">
            Unable to load invoices
          </p>
          <p className="mt-1 text-xs text-rose-600">{error}</p>
        </div>
      ) : filteredInvoices.length === 0 ? (
        <div className="flex flex-col items-center rounded-[20px] border border-[#E6E4DD] bg-white px-5 py-14 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
            <FileText size={26} aria-hidden="true" />
          </span>
          <h3 className="mt-4 text-base font-extrabold text-[#20223A]">
            {settledInvoices.length ? amritStaticT("No matching invoices") : amritStaticT("No invoices yet")}
          </h3>
          <p className="mt-1 max-w-sm text-xs sm:text-sm text-slate-500">
            {settledInvoices.length
              ? "Try adjusting your search or status filter."
              : "Invoices generated for this customer will appear here."}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-indigo-700"
            >
              <X size={15} aria-hidden="true" />
              <span>{amritStaticT("Clear Filters")}</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* PC / DESKTOP VIEW (>= 1024px): CLEAN EXECUTIVE TABLE */}
          <ResponsiveOnly at="lg" wide={true}>{()=>(<section data-jv-motion-list="true" className="hidden min-w-0 overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)] lg:block">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] px-5 py-3.5">
              <div>
                <h3 className="text-base font-extrabold text-[#20223A]">{amritStaticT("Invoice History")}</h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Click any invoice row to open full itemized details
                </p>
              </div>
              <span className="rounded-full border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-0.5 text-[11px] font-bold text-slate-600 tabular-nums">{amritStaticT("Showing") + " "}{filteredInvoices.length}{" " + amritStaticT("of") + " "}{settledInvoices.length}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#ECEAE2] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">{amritStaticT("Invoice Ref")}</th>
                    <th className="px-5 py-3.5">{amritStaticT("Billing Period")}</th>
                    <th className="px-5 py-3.5 text-right">{amritStaticT("Invoice Amount")}</th>
                    <th className="px-5 py-3.5 text-right">{amritStaticT("Paid")}</th>
                    <th className="px-5 py-3.5 text-right">{amritStaticT("Due / Advance")}</th>
                    <th className="px-5 py-3.5 text-center">{amritStaticT("Status")}</th>
                    <th className="px-5 py-3.5 text-right">{amritStaticT("Action")}</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F1EFEA]">
                  {filteredInvoices.map((invoice) => {
                    const number = getInvoiceNumber(invoice);
                    const start = invoice.startDate || invoice.start_date;
                    const end = invoice.endDate || invoice.end_date;
                    const date = getInvoiceDate(invoice);

                    const payable = getPayable(invoice);
                    const paid = getPaid(invoice);
                    const due = Math.max(0, payable - paid);
                    const advance = Math.max(0, paid - payable);
                    const status = getStatus(invoice);

                    return (
                      <tr
                        key={invoice.id || number}
                        onClick={() => openInvoice(invoice)}
                        className={`group transition-colors hover:bg-[#FAF9F5] ${
                          onInvoiceClick ? "cursor-pointer" : ""
                        }`}
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                              <Receipt size={17} aria-hidden="true" />
                            </span>
                            <div>
                              <p className="text-[13px] font-extrabold text-[#20223A]">
                                {number}
                              </p>
                              <p className="mt-0.5 text-[11px] text-slate-400">
                                {customer?.name || "Customer"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-3.5 text-xs font-medium text-slate-600">
                          {start && end
                            ? `${formatDate(start)} – ${formatDate(end)}`
                            : formatDate(date)}
                        </td>

                        <td className="px-5 py-3.5 text-right text-sm font-extrabold tabular-nums text-[#20223A]">
                          {currency(payable)}
                        </td>

                        <td className="px-5 py-3.5 text-right text-xs font-extrabold tabular-nums text-emerald-700">
                          {currency(paid)}
                        </td>

                        <td className="px-5 py-3.5 text-right text-xs font-extrabold tabular-nums">
                          {advance > 0 ? (
                            <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700 ring-1 ring-emerald-200/70">
                              +{currency(advance)}{" " + amritStaticT("Adv")}</span>
                          ) : due > 0 ? (
                            <span className="text-rose-600">
                              {currency(due)}
                            </span>
                          ) : (
                            <span className="text-slate-400">₹0.00</span>
                          )}
                        </td>

                        <td className="px-5 py-3.5 text-center">
                          <StatusBadge status={status} />
                        </td>

                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            disabled={!onInvoiceClick}
                            onClick={(event) => {
                              event.stopPropagation();
                              openInvoice(invoice);
                            }}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 py-1.5 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-40"
                          >
                            <span>{amritStaticT("View")}</span>
                            <ChevronRight size={14} aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>)}</ResponsiveOnly>

          {/* MOBILE & TABLET VIEW (< 1024px): SCREENSHOT-STYLE PERIOD CARDS */}
          <ResponsiveOnly at="lg" wide={false}>{()=>(<div data-jv-motion-list="true" className="space-y-4 lg:hidden">
            {filteredInvoices.map((invoice) => {
              const invoiceRef = getInvoiceNumber(invoice);
              const start = invoice.startDate || invoice.start_date;
              const end = invoice.endDate || invoice.end_date;
              const date = getInvoiceDate(invoice);
              const periodLabel = formatPeriodHeading(start, end, date);

              const invoiceAmount = getPayable(invoice);
              const paid = getPaid(invoice);
              const payableDue = Math.max(0, invoiceAmount - paid);
              const advance = Math.max(0, paid - invoiceAmount);
              const status = getStatus(invoice);

              const avatarRingClass =
                status === "Paid"
                  ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                  : status === "Partial"
                  ? "border-amber-500 bg-amber-50 text-amber-700"
                  : "border-rose-400 bg-indigo-50 text-[#20223A]";

              return (
                <div key={invoice.id || invoiceRef} className="min-w-0">
                  {/* EXTERNAL PERIOD HEADING (e.g., 01 - 30 November, 2026) */}
                  <p className="mb-2 px-1 text-sm font-extrabold tracking-tight text-[#20223A]">
                    {periodLabel}
                  </p>

                  {/* WHITE INVOICE CARD */}
                  <article
                    onClick={() => openInvoice(invoice)}
                    className={`overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white shadow-[0_6px_22px_rgba(32,34,58,0.04)] transition-all active:scale-[0.99] ${
                      onInvoiceClick ? "cursor-pointer" : ""
                    }`}
                  >
                    {/* TOP ROW: CIRCULAR AVATAR + CUSTOMER INFO + ACTION ICON */}
                    <div className="flex items-center gap-3.5 p-4">
                      <div
                        className={`flex size-15 shrink-0 items-center justify-center rounded-full border-[3.5px] shadow-2xs ${avatarRingClass}`}
                      >
                        <UserRound size={28} strokeWidth={1.9} aria-hidden="true" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-base font-extrabold leading-snug text-[#20223A]">
                          {customer?.name || "Customer"}
                        </h3>

                        {customer?.phone && (
                          <p className="mt-0.5 truncate text-xs font-medium text-slate-500 tabular-nums">
                            {customer.phone}
                          </p>
                        )}

                        <p className="mt-0.5 truncate text-xs font-semibold text-slate-600">
                          Invoice Ref:{" "}
                          <span className="font-bold text-[#20223A]">
                            {invoiceRef}
                          </span>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          if (onQuickPayClick) {
                            onQuickPayClick(invoice);
                          } else {
                            openInvoice(invoice);
                          }
                        }}
                        title={
                          status === "Paid"
                            ? amritStaticT("Invoice Paid · View Details")
                            : amritStaticT("Record Payment / View Invoice")
                        }
                        aria-label={`Invoice ${invoiceRef} actions`}
                        className={`flex size-11 shrink-0 items-center justify-center rounded-2xl border transition active:scale-95 ${
                          status === "Paid"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                            : "border-indigo-100 bg-indigo-50/80 text-indigo-600"
                        }`}
                      >
                        {status === "Paid" ? (
                          <CircleCheck size={22} strokeWidth={2.2} />
                        ) : (
                          <HandCoins size={22} strokeWidth={2} />
                        )}
                      </button>
                    </div>

                    {/* DIVIDER + 2-COLUMN AMOUNT SUMMARY */}
                    <div className="grid grid-cols-2 divide-x divide-[#ECEAE2] border-t border-[#ECEAE2] bg-[#FAF9F5]/60 px-2 py-3 text-center">
                      <div className="min-w-0 px-2">
                        <p className="text-[11px] font-medium text-slate-500">
                          Invoice Amount:
                        </p>
                        <p className="mt-0.5 truncate text-sm font-extrabold text-indigo-600 tabular-nums">
                          {mobileCurrency(invoiceAmount)}
                        </p>
                      </div>

                      <div className="min-w-0 px-2">
                        <p className="text-[11px] font-medium text-slate-500">
                          {advance > 0
                            ? "Advance Paid:"
                            : status === "Paid"
                            ? "Paid Amount:"
                            : "Payable Amount:"}
                        </p>
                        <p
                          className={`mt-0.5 truncate text-sm font-extrabold tabular-nums ${
                            advance > 0 || status === "Paid"
                              ? "text-emerald-600"
                              : "text-rose-500"
                          }`}
                        >
                          {advance > 0
                            ? `+${mobileCurrency(advance)}`
                            : status === "Paid"
                            ? mobileCurrency(paid)
                            : mobileCurrency(payableDue)}
                        </p>
                      </div>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>)}</ResponsiveOnly>
        </>
      )}
    </section>
  );
}
