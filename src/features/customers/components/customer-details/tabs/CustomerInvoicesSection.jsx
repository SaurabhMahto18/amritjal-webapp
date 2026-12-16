import { useMemo, useState } from "react";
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
  CalendarDays,
} from "lucide-react";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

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

const getAmount = (invoice, ...keys) => {
  for (const key of keys) {
    if (invoice[key] !== undefined && invoice[key] !== null) {
      return Number(invoice[key]) || 0;
    }
  }
  return 0;
};

const getStatus = (invoice) => {
  const rawStatus = String(invoice.status || "").toLowerCase();

  const total = getAmount(
    invoice,
    "amountToPay",
    "amount_to_pay",
    "payableAmount",
    "payable_amount",
    "totalAmount",
    "total_amount",
    "amount"
  );

  const paid = getAmount(invoice, "paidAmount", "paid_amount");

  if (["paid", "completed", "settled"].includes(rawStatus)) return "Paid";
  if (["partial", "partially_paid"].includes(rawStatus)) return "Partial";
  if (["unpaid", "pending", "due"].includes(rawStatus)) return "Unpaid";

  if (total > 0 && paid >= total) return "Paid";
  if (paid > 0) return "Partial";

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
      <p className="mt-1.5 truncate text-xs sm:text-xl lg:text-2xl font-extrabold tracking-tight text-[#20223A] tabular-nums">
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
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const safeInvoices = Array.isArray(invoices) ? invoices : [];

  const statusCounts = useMemo(() => {
    return safeInvoices.reduce(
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
  }, [safeInvoices]);

  const filteredInvoices = useMemo(() => {
    const query = search.trim().toLowerCase();

    return safeInvoices.filter((invoice) => {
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
  }, [safeInvoices, search, statusFilter, fromDate, toDate, customer?.name]);

  const totals = useMemo(() => {
    return filteredInvoices.reduce(
      (result, invoice) => {
        const total = getAmount(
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

        const paid = getAmount(invoice, "paidAmount", "paid_amount");

        result.total += total;
        result.paid += paid;
        result.due += Math.max(0, total - paid);

        return result;
      },
      { total: 0, paid: 0, due: 0 }
    );
  }, [filteredInvoices]);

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
      "Date",
      "Charges",
      "Discount",
      "Payable",
      "Paid",
      "Balance Due",
      "Status",
    ];

    const rows = filteredInvoices.map((inv) => {
      const payable = getAmount(
        inv,
        "amountToPay",
        "amount_to_pay",
        "payableAmount",
        "payable_amount",
        "totalAmount",
        "total_amount",
        "total",
        "amount"
      );
      const paid = getAmount(inv, "paidAmount", "paid_amount");
      return [
        getInvoiceNumber(inv),
        getDateValue(getInvoiceDate(inv)),
        getAmount(inv, "additionalCharges", "additional_charges", "extraCharges"),
        getAmount(inv, "discount"),
        payable,
        paid,
        Math.max(0, payable - paid),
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
                  {filteredInvoices.length} Invoices
                </span>
              </div>

              <h2
                id="customer-invoices-heading"
                className="mt-1.5 text-base sm:text-xl font-extrabold tracking-tight text-white"
              >
                Invoices & Billing
              </h2>

              <p className="mt-0.5 text-[11px] sm:text-xs text-slate-300">
                Billing statements, discounts & payment status for{" "}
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
              <span>Export CSV</span>
            </button>
          )}
        </div>

        {/* Collection Progress Strip */}
        {safeInvoices.length > 0 && (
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

      {/* 3-COLUMN SUMMARY METRICS */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3.5">
        <SummaryCard
          title="Total Billed"
          value={currency(totals.total)}
          icon={<FileText size={17} aria-hidden="true" />}
          subtitle="Filtered invoice sum"
          tone="indigo"
        />
        <SummaryCard
          title="Amount Paid"
          value={currency(totals.paid)}
          icon={<Wallet size={17} aria-hidden="true" />}
          subtitle="Settled against bills"
          tone="emerald"
        />
        <SummaryCard
          title="Pending Due"
          value={currency(totals.due)}
          icon={<IndianRupee size={17} aria-hidden="true" />}
          subtitle="Remaining unpaid balance"
          tone="rose"
        />
      </div>

      {/* SEARCH & STATUS PILL FILTER BAR */}
      <section className="rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Status Pill Switcher */}
          <div
            role="group"
            aria-label="Filter invoices by payment status"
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
                  <span>{tab.label}</span>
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
                placeholder="Search invoice #..."
                aria-label="Search invoices"
                className="h-10 w-full min-w-0 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] pl-9 pr-8 text-xs sm:text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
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
                title="Reset all filters"
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-xl px-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100 hover:text-[#20223A]"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Date Range Drawer */}
        {showFilters && (
          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-[#F1EFEA] pt-3 sm:grid-cols-2">
            <label className="block text-[11px] font-bold text-slate-600">
              From Date
              <input
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) => setFromDate(event.target.value)}
                className="mt-1.5 h-10 w-full min-w-0 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs sm:text-sm font-bold text-[#20223A] outline-none focus:border-indigo-500 focus:bg-white"
              />
            </label>

            <label className="block text-[11px] font-bold text-slate-600">
              To Date
              <input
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

      {/* INVOICE REGISTER */}
      <section className="min-w-0 overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] px-4 py-3.5 sm:px-5">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-[#20223A]">
              Invoice History
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Click any invoice to view full itemized breakdown
            </p>
          </div>
          <span className="rounded-full border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-0.5 text-[11px] font-bold text-slate-600 tabular-nums">
            Showing {filteredInvoices.length} of {safeInvoices.length}
          </span>
        </div>

        {loading ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2.5 p-12 text-xs sm:text-sm font-bold text-[#20223A]"
          >
            <span className="size-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
            <span>Loading invoices...</span>
          </div>
        ) : error ? (
          <div role="alert" className="flex flex-col items-center p-10 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
              <AlertCircle size={24} aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-extrabold text-[#20223A]">
              Unable to load invoices
            </p>
            <p className="mt-1 text-xs text-rose-600">{error}</p>
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-14 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
              <FileText size={26} aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-base font-extrabold text-[#20223A]">
              {safeInvoices.length ? "No matching invoices" : "No invoices yet"}
            </h3>
            <p className="mt-1 max-w-sm text-xs sm:text-sm text-slate-500">
              {safeInvoices.length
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
                <span>Clear Filters</span>
              </button>
            )}
          </div>
        ) : (
          <>
            {/* DESKTOP TABLE (>= 1024px) */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#ECEAE2] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Invoice</th>
                    <th className="px-5 py-3.5">Billing Period</th>
                    <th className="px-5 py-3.5 text-right">Charges</th>
                    <th className="px-5 py-3.5 text-right">Discount</th>
                    <th className="px-5 py-3.5 text-right">Payable</th>
                    <th className="px-5 py-3.5 text-center">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F1EFEA]">
                  {filteredInvoices.map((invoice) => {
                    const number = getInvoiceNumber(invoice);
                    const start = invoice.startDate || invoice.start_date;
                    const end = invoice.endDate || invoice.end_date;
                    const date = getInvoiceDate(invoice);

                    const charges = getAmount(
                      invoice,
                      "additionalCharges",
                      "additional_charges",
                      "extraCharges"
                    );

                    const discount = getAmount(invoice, "discount");

                    const payable = getAmount(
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

                        <td className="px-5 py-3.5 text-right text-xs font-semibold tabular-nums text-slate-700">
                          {currency(charges)}
                        </td>

                        <td className="px-5 py-3.5 text-right text-xs font-semibold tabular-nums text-slate-700">
                          {currency(discount)}
                        </td>

                        <td className="px-5 py-3.5 text-right text-sm font-extrabold tabular-nums text-[#20223A]">
                          {currency(payable)}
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
                            <span>View</span>
                            <ChevronRight size={14} aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* MOBILE & TABLET CARDS (< 1024px) */}
            <div className="space-y-2.5 bg-[#FAF9F5] p-2.5 sm:p-4 lg:hidden">
              {filteredInvoices.map((invoice) => {
                const number = getInvoiceNumber(invoice);
                const start = invoice.startDate || invoice.start_date;
                const end = invoice.endDate || invoice.end_date;
                const date = getInvoiceDate(invoice);

                const payable = getAmount(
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

                const paid = getAmount(invoice, "paidAmount", "paid_amount");
                const due = Math.max(0, payable - paid);
                const status = getStatus(invoice);

                return (
                  <button
                    key={invoice.id || number}
                    type="button"
                    onClick={() => openInvoice(invoice)}
                    disabled={!onInvoiceClick}
                    className="block w-full min-w-0 rounded-2xl border border-[#E6E4DD] bg-white p-3.5 text-left shadow-2xs transition hover:border-indigo-200 active:scale-[0.99] disabled:cursor-default sm:p-4"
                  >
                    <div className="flex min-w-0 items-start justify-between gap-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700">
                          <Receipt size={17} aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs sm:text-sm font-extrabold text-[#20223A]">
                            {number}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-slate-500">
                            <CalendarDays size={11} aria-hidden="true" />
                            <span>
                              {start && end
                                ? `${formatDate(start)} – ${formatDate(end)}`
                                : formatDate(date)}
                            </span>
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={status} />
                    </div>

                    <div className="mt-3 grid grid-cols-3 divide-x divide-[#ECEAE2] rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] py-2 text-center">
                      <div className="min-w-0 px-1.5">
                        <p className="text-[10px] font-semibold text-slate-500">
                          Payable
                        </p>
                        <p className="mt-0.5 truncate text-xs sm:text-sm font-extrabold text-[#20223A] tabular-nums">
                          {currency(payable)}
                        </p>
                      </div>
                      <div className="min-w-0 px-1.5">
                        <p className="text-[10px] font-semibold text-slate-500">
                          Paid
                        </p>
                        <p className="mt-0.5 truncate text-xs sm:text-sm font-extrabold text-emerald-700 tabular-nums">
                          {currency(paid)}
                        </p>
                      </div>
                      <div className="min-w-0 px-1.5">
                        <p className="text-[10px] font-semibold text-slate-500">
                          Due
                        </p>
                        <p
                          className={`mt-0.5 truncate text-xs sm:text-sm font-extrabold tabular-nums ${
                            due > 0 ? "text-rose-600" : "text-slate-400"
                          }`}
                        >
                          {currency(due)}
                        </p>
                      </div>
                    </div>

                    {onInvoiceClick && (
                      <div className="mt-2.5 flex items-center justify-end gap-1 text-[11px] font-extrabold text-indigo-700">
                        <span>View Invoice Details</span>
                        <ChevronRight size={14} aria-hidden="true" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </section>
    </section>
  );
}
