import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  BadgePercent,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Download,
  FileText,
  Pencil,
  Phone,
  Plus,
  ReceiptText,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Wallet,
  X,
  XCircle,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";
import { getInvoices } from "../services/invoiceService";

// ========================================
// FORMATTERS & HELPERS
// ========================================

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const compactCurrency = (value) => {
  const num = Number(value) || 0;
  if (Math.abs(num) >= 100000) {
    return `₹${(num / 100000).toFixed(2)}L`;
  }
  return currency(num);
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const formatShortDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
  }).format(date);
};

const toISODate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getDateRange = (filter) => {
  const today = new Date();
  let start;
  let end = new Date(today);

  switch (filter) {
    case "last7":
      start = new Date(today);
      start.setDate(today.getDate() - 6);
      break;
    case "last15":
      start = new Date(today);
      start.setDate(today.getDate() - 14);
      break;
    case "last30":
      start = new Date(today);
      start.setDate(today.getDate() - 29);
      break;
    case "thisMonth":
      start = new Date(today.getFullYear(), today.getMonth(), 1);
      break;
    case "previousMonth":
      start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      end = new Date(today.getFullYear(), today.getMonth(), 0);
      break;
    default:
      return { startDate: "", endDate: "" };
  }

  return {
    startDate: toISODate(start),
    endDate: toISODate(end),
  };
};

// ========================================
// STATUS HELPERS
// ========================================

const getStatus = (invoice) => {
  const rawStatus = String(invoice.status || "").toLowerCase();

  if (rawStatus === "void") return "Void";
  if (rawStatus === "draft") return "Draft";

  const total = Number(invoice.totalAmount ?? invoice.total_amount ?? 0);
  const paid = Number(invoice.paidAmount ?? invoice.amount_paid ?? 0);

  if (rawStatus === "paid" || (total > 0 && paid >= total)) return "Paid";
  if (rawStatus === "partially_paid" || paid > 0) return "Partially Paid";

  return "Unpaid";
};

const getStatusKey = (status) => status.toLowerCase().replace(/\s+/g, "_");

const getStatusClass = (status) => {
  const styles = {
    Paid: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    "Partially Paid": "bg-amber-50 text-amber-700 ring-amber-200/80",
    Unpaid: "bg-rose-50 text-rose-700 ring-rose-200/80",
    Draft: "bg-slate-100 text-slate-600 ring-slate-200",
    Void: "bg-slate-100 text-slate-400 ring-slate-200",
  };

  return styles[status] || styles.Unpaid;
};

// ========================================
// SEO CONFIG & HELPER
// ========================================

const SEO = {
  title: "Invoices & Billing | JalVyapar",
  description:
    "Manage customer invoices, payments, outstanding balances, billing records and invoice history with JalVyapar.",
  robots: "noindex, nofollow, noarchive",
};

function upsertMeta(name, content) {
  const existing = document.head.querySelector(`meta[name="${name}"]`);
  const tag = existing || document.createElement("meta");
  const prevContent = existing?.getAttribute("content") ?? null;

  tag.setAttribute("name", name);
  tag.setAttribute("content", content);
  if (!existing) document.head.appendChild(tag);

  return { tag, existed: Boolean(existing), prevContent };
}

const PAGE_BATCH_SIZE = 25;

// ========================================
// SUB-COMPONENTS
// ========================================

function StatusBadge({ status }) {
  const dotClass = {
    Paid: "bg-emerald-600",
    "Partially Paid": "bg-amber-500",
    Unpaid: "bg-rose-500",
    Draft: "bg-slate-500",
    Void: "bg-slate-400",
  };

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-lg px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset sm:px-2.5 sm:py-1 sm:text-[11px] ${getStatusClass(
        status
      )}`}
    >
      <span
        className={`mr-1.5 size-1.5 rounded-full ${
          dotClass[status] || "bg-rose-500"
        }`}
      />
      {status}
    </span>
  );
}

function CustomerAvatar({ name, compact = false }) {
  const initials = String(name || "C")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-xl bg-indigo-50 font-extrabold text-[#4F46E5] ring-1 ring-indigo-100 ${
        compact ? "size-9 text-xs" : "size-10 text-xs sm:text-sm"
      }`}
    >
      {initials || "C"}
    </div>
  );
}

function MobileCompactSummary({ summary, loading }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const collectionPct =
    summary.total > 0
      ? Math.min(100, Math.round((summary.paid / summary.total) * 100))
      : 100;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-[#2E3154] bg-gradient-to-br from-[#20223A] via-[#282B4A] to-[#1A1C30] text-white shadow-md sm:hidden">
      <div className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-indigo-500/20 blur-2xl" />

      <div className="relative flex items-start justify-between gap-2 px-3.5 pt-3.5 pb-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-indigo-200">
              <Sparkles size={9} /> Billing
            </span>
            <span className="text-[10px] font-bold text-slate-300 tabular-nums">
              {loading ? "—" : `${summary.count} Bills`}
            </span>
          </div>

          <p className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-200">
            Total Invoiced
          </p>
          <p className="truncate text-xl font-extrabold tabular-nums tracking-tight text-white">
            {loading ? "—" : compactCurrency(summary.total)}
          </p>
        </div>

        {/* Highlighted Advance Pill on Mobile when Extra Amount Exists */}
        <div className="shrink-0 text-right">
          {summary.advance > 0 ? (
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1.5">
              <p className="text-[9px] font-extrabold uppercase tracking-wider text-emerald-300">
                Extra Advance
              </p>
              <p className="mt-0.5 text-xs font-extrabold tabular-nums text-emerald-300">
                +{loading ? "—" : compactCurrency(summary.advance)}
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 bg-white/10 px-2.5 py-1.5">
              <p className="text-[9px] font-bold uppercase tracking-wider text-indigo-200">
                Collected
              </p>
              <p className="mt-0.5 text-xs font-extrabold tabular-nums text-white">
                {loading ? "—" : `${collectionPct}%`}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 4-Column Bottom Metrics Strip */}
      <div className="relative grid grid-cols-4 border-t border-white/10 bg-black/20 text-center">
        <div className="min-w-0 px-1.5 py-2">
          <p className="text-[8px] font-bold uppercase tracking-wider text-emerald-300">
            Collected
          </p>
          <p className="mt-0.5 truncate text-[11px] font-extrabold tabular-nums text-emerald-400">
            {loading ? "—" : compactCurrency(summary.paid)}
          </p>
        </div>

        <div className="min-w-0 border-l border-white/10 px-1.5 py-2">
          <p className="text-[8px] font-bold uppercase tracking-wider text-amber-300">{amritStaticT("Due")}</p>
          <p className="mt-0.5 truncate text-[11px] font-extrabold tabular-nums text-amber-400">
            {loading ? "—" : compactCurrency(summary.due)}
          </p>
        </div>

        <div className="min-w-0 border-l border-white/10 px-1.5 py-2">
          <p className="text-[8px] font-bold uppercase tracking-wider text-teal-300">{amritStaticT("Advance")}</p>
          <p className="mt-0.5 truncate text-[11px] font-extrabold tabular-nums text-teal-300">
            {loading
              ? "—"
              : summary.advance > 0
              ? `+${compactCurrency(summary.advance)}`
              : "₹0"}
          </p>
        </div>

        <div className="min-w-0 border-l border-white/10 px-1.5 py-2">
          <p className="text-[8px] font-bold uppercase tracking-wider text-indigo-200">{amritStaticT("Unpaid")}</p>
          <p className="mt-0.5 truncate text-[11px] font-extrabold tabular-nums text-white">
            {loading ? "—" : summary.unpaid}
          </p>
        </div>
      </div>
    </section>
  );
}

function DesktopExecutiveHeader({
  summary,
  loading,
  onExportCsv,
  hasInvoices,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const collectionPct =
    summary.total > 0
      ? Math.min(100, Math.round((summary.paid / summary.total) * 100))
      : 100;

  return (
    <section className="hidden space-y-3.5 sm:block">
      {/* Executive Dark Hero Banner */}
      <header className="relative overflow-hidden rounded-[24px] border border-[#2E3154] bg-gradient-to-br from-[#20223A] via-[#282B4A] to-[#1A1C30] p-5 text-white shadow-[0_12px_32px_rgba(32,34,58,0.12)] lg:p-6">
        <div className="pointer-events-none absolute -right-12 -top-12 size-56 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-indigo-200">
              <ReceiptText size={23} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
                  <Sparkles size={10} />
                  Billing & Invoices
                </span>
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-bold text-slate-200 tabular-nums">
                  {loading ? "—" : `${summary.count} Active Bills`}
                </span>
                {summary.advance > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/35 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-300 tabular-nums">
                    <CheckCircle2 size={11} />
                    Extra Advance Credit: +{currency(summary.advance)}
                  </span>
                )}
              </div>

              <h1 className="mt-1.5 text-xl font-extrabold tracking-tight text-white lg:text-2xl">{amritStaticT("Invoices & Customer Statements")}</h1>
              <p className="mt-0.5 text-xs text-slate-300">
                Track billed amounts, collected payments, pending dues & extra customer advances
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onExportCsv}
              disabled={!hasInvoices}
              className="inline-flex h-10.5 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-4 text-xs font-bold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Download size={15} />
              <span>{amritStaticT("Export CSV")}</span>
            </button>

            <Link
              to="/invoices/new"
              className="inline-flex h-10.5 items-center gap-1.5 rounded-xl bg-white px-4 text-xs font-extrabold text-[#20223A] shadow-sm transition hover:bg-indigo-50"
            >
              <Plus size={16} />
              <span>Create Invoice</span>
            </Link>
          </div>
        </div>

        {/* Collection Progress Strip */}
        <div className="relative mt-4 rounded-2xl border border-white/10 bg-black/20 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-300">
              Overall Invoice Collection Progress
            </span>
            <span className="font-extrabold text-indigo-200 tabular-nums">
              {loading
                ? "—"
                : `${collectionPct}% Collected (${currency(
                    summary.paid
                  )} / ${currency(summary.total)})`}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-emerald-400 to-teal-300 transition-all duration-500"
              style={{ width: `${collectionPct}%` }}
            />
          </div>
        </div>
      </header>

      {/* 5-CARD KPI STRIP (INCLUDES EXTRA ADVANCE CREDIT CARD) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <article className="rounded-2xl border border-[#E6E3DC] bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Total Invoiced
            </p>
            <span className="flex size-8 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
              <FileText size={16} />
            </span>
          </div>
          <p className="mt-2 truncate text-lg font-extrabold tabular-nums text-[#20223A] xl:text-xl">
            {loading ? "—" : currency(summary.total)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {summary.count} active bill{summary.count === 1 ? "" : "s"}
          </p>
        </article>

        <article className="rounded-2xl border border-[#E6E3DC] bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Amount Collected
            </p>
            <span className="flex size-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 size={16} />
            </span>
          </div>
          <p className="mt-2 truncate text-lg font-extrabold tabular-nums text-emerald-700 xl:text-xl">
            {loading ? "—" : currency(summary.paid)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Settled against bills
          </p>
        </article>

        <article className="rounded-2xl border border-[#E6E3DC] bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Outstanding Due
            </p>
            <span className="flex size-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Wallet size={16} />
            </span>
          </div>
          <p className="mt-2 truncate text-lg font-extrabold tabular-nums text-rose-600 xl:text-xl">
            {loading ? "—" : currency(summary.due)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Pending collection
          </p>
        </article>

        <article
          className={`rounded-2xl border p-4 shadow-2xs transition ${
            summary.advance > 0
              ? "border-emerald-300 bg-gradient-to-br from-emerald-50/90 to-white"
              : "border-[#E6E3DC] bg-white"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              Extra Advance
            </p>
            <span className="flex size-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Sparkles size={16} />
            </span>
          </div>
          <p className="mt-2 truncate text-lg font-extrabold tabular-nums text-emerald-700 xl:text-xl">
            {loading
              ? "—"
              : summary.advance > 0
              ? `+${currency(summary.advance)}`
              : currency(0)}
          </p>
          <p className="mt-0.5 text-[11px] text-emerald-700/80">
            {summary.advance > 0
              ? "Overpaid customer credit"
              : "No extra advance"}
          </p>
        </article>

        <article className="rounded-2xl border border-[#E6E3DC] bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Unpaid / Partial
            </p>
            <span className="flex size-8 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
              <BadgePercent size={16} />
            </span>
          </div>
          <p className="mt-2 truncate text-lg font-extrabold tabular-nums text-[#20223A] xl:text-xl">
            {loading ? "—" : summary.unpaid.toLocaleString("en-IN")}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Bills needing follow-up
          </p>
        </article>
      </div>
    </section>
  );
}

function InvoiceMobileCard({ invoice, onOpen, onDelete, deleting }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const status = getStatus(invoice);
  const canDelete = Number(invoice.paidAmount || 0) <= 0 && status !== "Paid";
  const hasAdvance = Number(invoice.advanceAmount || 0) > 0;

  return (
    <article
      onClick={() => onOpen(invoice)}
      className="cursor-pointer rounded-2xl border border-[#E6E3DC] bg-white p-3 shadow-2xs transition hover:border-indigo-200 active:bg-[#FAF9F5]/80"
    >
      <div className="flex items-start gap-2.5">
        <CustomerAvatar name={invoice.customerName} compact />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-1.5">
            <p className="truncate text-[13px] font-extrabold leading-tight text-[#20223A]">
              {invoice.customerName || "Customer"}
            </p>
            <StatusBadge status={status} />
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
            <span className="font-bold text-[#4F46E5]">
              {invoice.invoiceNumber || "Invoice"}
            </span>
            {invoice.customerCode && (
              <span className="text-slate-400">· {invoice.customerCode}</span>
            )}
            <span className="text-slate-400">
              · {formatDate(invoice.invoiceDate)}
            </span>
          </div>

          {invoice.customerPhone && (
            <a
              href={`tel:${invoice.customerPhone}`}
              onClick={(e) => e.stopPropagation()}
              className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700"
            >
              <Phone size={10} />
              <span>{invoice.customerPhone}</span>
            </a>
          )}
        </div>
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-xl border border-[#E6E3DC]/70 bg-[#FAF9F5] px-2.5 py-2">
        <div className="min-w-0">
          <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Total")}</p>
          <p className="mt-0.5 truncate text-xs font-extrabold tabular-nums text-[#20223A]">
            {currency(invoice.totalAmount)}
          </p>
        </div>

        <div className="min-w-0 border-l border-[#E6E3DC] pl-2">
          <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Paid")}</p>
          <p className="mt-0.5 truncate text-xs font-extrabold tabular-nums text-emerald-700">
            {currency(invoice.paidAmount)}
          </p>
        </div>

        <div className="min-w-0 border-l border-[#E6E3DC] pl-2 text-right">
          <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
            {hasAdvance ? amritStaticT("Advance") : amritStaticT("Due")}
          </p>
          <p
            className={`mt-0.5 truncate text-xs font-extrabold tabular-nums ${
              hasAdvance
                ? "text-emerald-700"
                : invoice.balanceAmount > 0
                ? "text-rose-600"
                : "text-slate-600"
            }`}
          >
            {hasAdvance
              ? `+${currency(invoice.advanceAmount)}`
              : currency(invoice.balanceAmount)}
          </p>
        </div>
      </div>

      {(invoice.periodStart || invoice.discountAmount > 0) && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500">
          {invoice.periodStart && invoice.periodEnd ? (
            <span className="inline-flex items-center gap-1">
              <CalendarDays size={10} className="text-slate-400" />
              <span>
                Period: {formatShortDate(invoice.periodStart)} –{" "}
                {formatShortDate(invoice.periodEnd)}
              </span>
            </span>
          ) : (
            <span />
          )}

          {invoice.discountAmount > 0 && (
            <span className="font-semibold text-emerald-700">
              Disc: −{currency(invoice.discountAmount)}
            </span>
          )}
        </div>
      )}

      <div
        onClick={(e) => e.stopPropagation()}
        className="mt-2.5 flex items-center gap-1.5 border-t border-[#E6E3DC]/60 pt-2"
      >
        <Link
          to={`/invoices/${invoice.id}`}
          className="inline-flex h-8.5 flex-1 items-center justify-center gap-1 rounded-xl bg-[#4F46E5] px-3 text-[11px] font-bold text-white shadow-2xs transition hover:bg-[#4338CA] touch-manipulation"
        >
          <span>{amritStaticT("View")}</span>
          <ArrowUpRight size={13} />
        </Link>

        {status !== "Void" && (
          <Link
            to={`/invoices/${invoice.id}/edit`}
            aria-label={`Edit invoice ${invoice.invoiceNumber || ""}`}
            className="inline-flex h-8.5 items-center justify-center gap-1 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-3 text-[11px] font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5] touch-manipulation"
          >
            <Pencil size={12} />
            <span>{amritStaticT("Edit")}</span>
          </Link>
        )}

        <button
          type="button"
          onClick={() => onDelete(invoice)}
          disabled={!canDelete || deleting}
          title={
            !canDelete
              ? amritStaticT("Invoices with recorded payments cannot be deleted")
              : amritStaticT("Delete invoice")
          }
          aria-label={`Delete invoice ${invoice.invoiceNumber || ""}`}
          className="inline-flex size-8.5 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50/70 text-rose-600 transition hover:bg-rose-100 disabled:opacity-40 touch-manipulation"
        >
          {deleting ? (
            <RefreshCw size={13} className="animate-spin" />
          ) : (
            <Trash2 size={13} />
          )}
        </button>
      </div>
    </article>
  );
}

// ========================================
// INVOICES PAGE
// ========================================

export default function InvoicesPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const navigate = useNavigate();

  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(PAGE_BATCH_SIZE);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [businessId, setBusinessId] = useState("");
  const [deletingInvoiceId, setDeletingInvoiceId] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");

  // ======================================
  // SEO & SCHEMA
  // ======================================

  useEffect(() => {
    const previousTitle = document.title;
    document.title = SEO.title;

    const description = upsertMeta("description", SEO.description);
    const robots = upsertMeta("robots", SEO.robots);
    const googlebot = upsertMeta("googlebot", SEO.robots);

    const existingCanonical = document.querySelector('link[rel="canonical"]');
    const canonical = existingCanonical || document.createElement("link");
    const prevHref = existingCanonical?.getAttribute("href");
    canonical.setAttribute("rel", "canonical");
    canonical.setAttribute("href", `${window.location.origin}/invoices`);
    if (!existingCanonical) document.head.appendChild(canonical);

    const schemaScript = document.createElement("script");
    schemaScript.type = "application/ld+json";
    schemaScript.id = "amrit-jal-invoices-schema";
    schemaScript.text = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: SEO.title,
      description: SEO.description,
      isPartOf: {
        "@type": "WebApplication",
        name: "Amrit Jal",
      },
    });
    document.head.appendChild(schemaScript);

    return () => {
      document.title = previousTitle;

      for (const item of [description, robots, googlebot]) {
        if (item.existed) {
          if (item.prevContent === null) item.tag.removeAttribute("content");
          else item.tag.setAttribute("content", item.prevContent);
        } else {
          item.tag.remove();
        }
      }

      if (existingCanonical) {
        if (prevHref) canonical.setAttribute("href", prevHref);
        else canonical.removeAttribute("href");
      } else {
        canonical.remove();
      }

      schemaScript.remove();
    };
  }, []);

  // ======================================
  // FAST LOAD INVOICES + LIVE PAYMENT SYNC
  // ======================================

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please log in to view invoices.");

      const { data: business, error: businessError } = await supabase
        .from("businesses")
        .select("id")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (businessError) throw businessError;
      if (!business) throw new Error("Business not found.");

      setBusinessId(business.id);

      const [invoiceData, paymentsResult] = await Promise.all([
        getInvoices(business.id),
        supabase
          .from("payments")
          .select("customer_id, amount, purpose")
          .eq("business_id", business.id),
      ]);

      const customerPaidPool = new Map();
      for (const pay of paymentsResult.data || []) {
        if (pay.purpose && pay.purpose !== "customer_payment") continue;
        const cid = String(pay.customer_id || "");
        if (!cid) continue;
        customerPaidPool.set(
          cid,
          (customerPaidPool.get(cid) || 0) + (Number(pay.amount) || 0)
        );
      }

      const missingCustomerIds = [
        ...new Set(
          invoiceData
            .filter((inv) => !inv.customers?.name && inv.customer_id)
            .map((inv) => inv.customer_id)
        ),
      ];

      let customerMap = new Map();

      if (missingCustomerIds.length > 0) {
        const { data: customerData } = await supabase
          .from("customers")
          .select("id, name, code, phone")
          .eq("business_id", business.id)
          .in("id", missingCustomerIds);

        customerMap = new Map((customerData ?? []).map((c) => [c.id, c]));
      }

      const invoicesByCustomer = new Map();
      for (const inv of invoiceData) {
        if (String(inv.status || "").toLowerCase() === "void") continue;
        const cid = String(inv.customer_id || "");
        if (!invoicesByCustomer.has(cid)) invoicesByCustomer.set(cid, []);
        invoicesByCustomer.get(cid).push(inv);
      }

      const allocatedMap = new Map();
      invoicesByCustomer.forEach((custInvoices, cid) => {
        const sorted = [...custInvoices].sort((a, b) => {
          const da = new Date(a.invoice_date || a.created_at || 0).getTime();
          const db = new Date(b.invoice_date || b.created_at || 0).getTime();
          return da - db;
        });

        let pool = customerPaidPool.get(cid) || 0;
        sorted.forEach((inv, idx) => {
          const total = Number(inv.total_amount || 0);
          const dbPaid = Number(inv.amount_paid || 0);
          const settled = Math.max(dbPaid, Math.min(total, pool));
          pool = Math.max(0, pool - settled);

          const isLast = idx === sorted.length - 1;
          const advanceAmount = isLast ? pool : 0;

          const nextStatus =
            total > 0 && settled >= total
              ? "paid"
              : settled > 0
              ? "partial"
              : inv.status || "unpaid";

          allocatedMap.set(inv.id, {
            paid: settled,
            advanceAmount,
            status: nextStatus,
          });
        });
      });

      const normalizedInvoices = invoiceData.map((invoice) => {
        const fallbackCustomer = customerMap.get(invoice.customer_id);
        const subtotal = Number(invoice.subtotal || 0);
        const discount = Number(invoice.discount_amount || 0);
        const total = Number(invoice.total_amount || 0);
        const alloc = allocatedMap.get(invoice.id);
        const paid = alloc ? alloc.paid : Number(invoice.amount_paid || 0);
        const advanceAmount = alloc ? alloc.advanceAmount : 0;
        const resolvedStatus = alloc ? alloc.status : invoice.status;

        return {
          ...invoice,
          status: resolvedStatus,
          customerName:
            invoice.customers?.name ||
            fallbackCustomer?.name ||
            invoice.customerName ||
            "Customer",
          customerCode:
            invoice.customers?.code ||
            fallbackCustomer?.code ||
            invoice.customerCode ||
            "",
          customerPhone:
            invoice.customers?.phone ||
            fallbackCustomer?.phone ||
            invoice.customerPhone ||
            "",
          invoiceNumber: invoice.invoice_number,
          invoiceDate: invoice.invoice_date,
          periodStart: invoice.period_start,
          periodEnd: invoice.period_end,
          subtotal,
          discountAmount: discount,
          totalAmount: total,
          paidAmount: paid,
          amount_paid: paid,
          balanceAmount: Math.max(0, total - paid),
          advanceAmount,
        };
      });

      setInvoices(normalizedInvoices);
    } catch (err) {
      console.error("Failed to load invoices:", err);
      setError(err?.message || "Unable to load invoices.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInvoices();

    const onUpdated = () => void loadInvoices();
    window.addEventListener("amrit-jal-invoices-updated", onUpdated);
    window.addEventListener("amrit-jal-payments-updated", onUpdated);
    return () => {
      window.removeEventListener("amrit-jal-invoices-updated", onUpdated);
      window.removeEventListener("amrit-jal-payments-updated", onUpdated);
    };
  }, [loadInvoices]);

  useEffect(() => {
    setVisibleLimit(PAGE_BATCH_SIZE);
  }, [deferredSearch, statusFilter, dateFilter, startDate, endDate]);

  // ======================================
  // DELETE INVOICE
  // ======================================

  async function deleteInvoice(invoice) {
    if (!businessId) {
      setActionError(
        "Business information is not available. Refresh and try again."
      );
      return;
    }

    if (Number(invoice.amount_paid ?? invoice.paidAmount ?? 0) > 0) {
      setActionError(
        "This invoice has recorded payments and cannot be deleted."
      );
      return;
    }

    const invoiceLabel =
      invoice.invoice_number || invoice.invoiceNumber || "this invoice";

    const confirmed = window.confirm(
      `Delete ${invoiceLabel}? This permanently removes the invoice and its invoice lines. This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingInvoiceId(invoice.id);
    setActionError("");
    setActionMessage("");

    try {
      const { data: allocations, error: allocationError } = await supabase
        .from("payment_allocations")
        .select("id")
        .eq("business_id", businessId)
        .eq("invoice_id", invoice.id)
        .limit(1);

      if (allocationError) throw allocationError;

      if (allocations?.length) {
        throw new Error(
          "This invoice has payment allocations and cannot be deleted. Keep it for the accounting record."
        );
      }

      const { data: deletedRows, error: deleteError } = await supabase
        .from("invoices")
        .delete()
        .eq("id", invoice.id)
        .eq("business_id", businessId)
        .select("id");

      if (deleteError) throw deleteError;

      if (!deletedRows?.length) {
        throw new Error(
          "Invoice was not deleted. Check your permissions and try again."
        );
      }

      setActionMessage(`Invoice ${invoiceLabel} deleted successfully.`);
      await loadInvoices();
    } catch (err) {
      console.error("Failed to delete invoice:", err);
      setActionError(err?.message || "Unable to delete invoice.");
    } finally {
      setDeletingInvoiceId("");
    }
  }

  // ======================================
  // FILTERED INVOICES & SUMMARY (WITH ADVANCE)
  // ======================================

  const effectiveDateRange = useMemo(() => {
    if (dateFilter === "custom") return { startDate, endDate };
    if (dateFilter === "all") return { startDate: "", endDate: "" };
    return getDateRange(dateFilter);
  }, [dateFilter, startDate, endDate]);

  const filteredInvoices = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase();

    return invoices.filter((invoice) => {
      const customer = String(invoice.customerName || "").toLowerCase();
      const number = String(invoice.invoiceNumber || "").toLowerCase();
      const date = String(invoice.invoiceDate || "").slice(0, 10);
      const status = getStatus(invoice);

      const matchesSearch =
        !term ||
        customer.includes(term) ||
        number.includes(term) ||
        String(invoice.customerCode || "").toLowerCase().includes(term) ||
        String(invoice.customerPhone || "").includes(term);

      const matchesStatus =
        statusFilter === "all" || getStatusKey(status) === statusFilter;

      const matchesStartDate =
        !effectiveDateRange.startDate || date >= effectiveDateRange.startDate;

      const matchesEndDate =
        !effectiveDateRange.endDate || date <= effectiveDateRange.endDate;

      return matchesSearch && matchesStatus && matchesStartDate && matchesEndDate;
    });
  }, [invoices, deferredSearch, statusFilter, effectiveDateRange]);

  const visibleInvoices = useMemo(
    () => filteredInvoices.slice(0, visibleLimit),
    [filteredInvoices, visibleLimit]
  );

  const hasMore = visibleLimit < filteredInvoices.length;

  const summary = useMemo(() => {
    return filteredInvoices.reduce(
      (acc, invoice) => {
        const status = getStatus(invoice);
        if (status === "Void") return acc;

        const total = Number(invoice.totalAmount || 0);
        const paid = Number(invoice.paidAmount || 0);
        const advance = Number(invoice.advanceAmount || 0);

        acc.total += total;
        acc.paid += paid;
        acc.due += Math.max(total - paid, 0);
        acc.advance += advance;
        acc.count += 1;

        if (status === "Unpaid" || status === "Partially Paid") {
          acc.unpaid += 1;
        }

        return acc;
      },
      { total: 0, paid: 0, due: 0, advance: 0, count: 0, unpaid: 0 }
    );
  }, [filteredInvoices]);

  function handleExportCsv() {
    if (!filteredInvoices.length) return;
    const headers = [
      "Invoice No",
      "Customer",
      "Phone",
      "Invoice Date",
      "Subtotal",
      "Discount",
      "Total Amount",
      "Amount Paid",
      "Balance Due",
      "Advance Paid",
      "Status",
    ];
    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const rows = filteredInvoices.map((inv) => [
      inv.invoiceNumber || "",
      inv.customerName || "",
      inv.customerPhone || "",
      formatDate(inv.invoiceDate),
      inv.subtotal ?? 0,
      inv.discountAmount ?? 0,
      inv.totalAmount ?? 0,
      inv.paidAmount ?? 0,
      inv.balanceAmount ?? 0,
      inv.advanceAmount ?? 0,
      getStatus(inv),
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `amrit-jal-invoices-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function applyDateFilter(value) {
    setDateFilter(value);
    if (value !== "custom") {
      setStartDate("");
      setEndDate("");
    }
  }

  function resetFilters() {
    setSearch("");
    setStatusFilter("all");
    setDateFilter("all");
    setStartDate("");
    setEndDate("");
  }

  const hasActiveFilters =
    search.trim() !== "" ||
    statusFilter !== "all" ||
    dateFilter !== "all" ||
    Boolean(startDate) ||
    Boolean(endDate);

  const statusOptions = [
    { value: "all", label: "All" },
    { value: "paid", label: "Paid" },
    { value: "partially_paid", label: "Partial" },
    { value: "unpaid", label: "Unpaid" },
    { value: "draft", label: "Draft" },
    { value: "void", label: "Void" },
  ];

  const dateOptions = [
    { value: "all", label: "All dates" },
    { value: "last7", label: "7 days" },
    { value: "last15", label: "15 days" },
    { value: "last30", label: "30 days" },
    { value: "thisMonth", label: "This month" },
    { value: "previousMonth", label: "Previous month" },
    { value: "custom", label: "Custom" },
  ];

  // ======================================
  // RENDER
  // ======================================

  return (
    <main className="min-h-screen bg-[#FAF9F5] px-2.5 pt-2.5 pb-24 text-[#20223A] sm:px-5 sm:py-6 sm:pb-10 lg:px-8">
      <div className="mx-auto max-w-[1600px] space-y-3 sm:space-y-4">
        {/* ERROR */}
        {error && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 sm:p-4 sm:text-sm"
          >
            <div className="flex items-start gap-2">
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadInvoices()}
              className="inline-flex shrink-0 items-center gap-1 font-bold"
            >
              <RefreshCw size={13} />{" " + amritStaticT("Retry")}</button>
          </div>
        )}

        {/* REDESIGNED MOBILE HEADER & 4-COLUMN SUMMARY */}
        <ResponsiveOnly at="sm" wide={false}>{()=>(<MobileCompactSummary summary={summary} loading={loading} />)}</ResponsiveOnly>

        {/* REDESIGNED DESKTOP EXECUTIVE HEADER + 5-CARD KPI STRIP */}
        <ResponsiveOnly at="sm" wide={true}>{()=>(<DesktopExecutiveHeader
          summary={summary}
          loading={loading}
          onExportCsv={handleExportCsv}
          hasInvoices={filteredInvoices.length > 0}
        />)}</ResponsiveOnly>

        {/* SEARCH + FILTERS */}
        <section data-aj-mobile-toolbar className="rounded-2xl border border-[#E6E3DC] bg-white p-2.5 shadow-2xs sm:p-4">
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={amritStaticT("Search customer, invoice no, phone...")}
                aria-label={amritStaticT("Search invoices")}
                className="h-9.5 w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F5]/70 pl-9 pr-8 text-xs text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-indigo-50 sm:h-10.5 sm:text-sm"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label={amritStaticT("Clear search")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-[#20223A]"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              className={`inline-flex h-9.5 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition touch-manipulation sm:h-10.5 sm:px-3.5 sm:text-sm ${
                filtersOpen || hasActiveFilters
                  ? "border-indigo-200 bg-indigo-50 text-[#4F46E5]"
                  : "border-[#E6E3DC] bg-white text-[#20223A] hover:bg-[#FAF9F5]"
              }`}
            >
              <SlidersHorizontal size={15} />
              <span className="hidden sm:inline">{amritStaticT("Filters")}</span>
              {hasActiveFilters && (
                <span className="size-1.5 rounded-full bg-[#4F46E5]" />
              )}
              <ChevronDown
                size={14}
                className={`transition-transform ${
                  filtersOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => void loadInvoices()}
              disabled={loading}
              aria-label={amritStaticT("Refresh invoices")}
              title={amritStaticT("Refresh")}
              className="flex size-9.5 shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white text-[#20223A] transition hover:bg-[#FAF9F5] disabled:opacity-50 touch-manipulation sm:size-10.5"
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin text-[#4F46E5]" : ""}
              />
            </button>
          </div>

          {/* QUICK STATUS FILTER */}
          <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {statusOptions.map((option) => {
              const active = statusFilter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setStatusFilter(option.value)}
                  aria-pressed={active}
                  className={`min-h-7.5 shrink-0 rounded-full border px-3 text-[11px] font-bold transition touch-manipulation sm:min-h-8 sm:text-xs ${
                    active
                      ? "border-[#4F46E5] bg-[#4F46E5] text-white shadow-2xs"
                      : "border-[#E6E3DC] bg-[#FAF9F5]/60 text-slate-600 hover:border-indigo-200 hover:bg-white hover:text-[#20223A]"
                  }`}
                >
                  {amritStaticT(option.label)}
                </button>
              );
            })}
          </div>

          {/* EXPANDED FILTERS */}
          {filtersOpen && (
            <div className="mt-3.5 space-y-3.5 border-t border-[#E6E3DC] pt-3.5">
              <div>
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Invoice date range
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {dateOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => applyDateFilter(option.value)}
                      aria-pressed={dateFilter === option.value}
                      className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition touch-manipulation ${
                        dateFilter === option.value
                          ? "border-[#4F46E5] bg-[#4F46E5] text-white"
                          : "border-[#E6E3DC] bg-[#FAF9F5]/70 text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5]"
                      }`}
                    >
                      {amritStaticT(option.label)}
                    </button>
                  ))}
                </div>
              </div>

              {dateFilter === "custom" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="text-[11px] font-bold uppercase tracking-wide text-[#20223A]">{amritStaticT("From date")}<input
                      type="date"
                      value={startDate}
                      max={endDate || undefined}
                      onChange={(event) => setStartDate(event.target.value)}
                      className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F5]/70 px-3 text-xs font-semibold text-[#20223A] outline-none focus:border-[#4F46E5] focus:bg-white sm:text-sm"
                    />
                  </label>
                  <label className="text-[11px] font-bold uppercase tracking-wide text-[#20223A]">{amritStaticT("To date")}<input
                      type="date"
                      value={endDate}
                      min={startDate || undefined}
                      onChange={(event) => setEndDate(event.target.value)}
                      className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F5]/70 px-3 text-xs font-semibold text-[#20223A] outline-none focus:border-[#4F46E5] focus:bg-white sm:text-sm"
                    />
                  </label>
                </div>
              )}

              {hasActiveFilters && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[#4F46E5] hover:bg-indigo-50"
                  >
                    <RotateCcw size={13} />
                    <span>{amritStaticT("Reset filters")}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* ACTION FEEDBACK */}
        {(actionMessage || actionError) && (
          <div
            role={actionError ? "alert" : "status"}
            className={`flex items-start justify-between gap-3 rounded-2xl border px-3.5 py-3 text-xs font-medium sm:text-sm ${
              actionError
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            <span>{actionError || actionMessage}</span>
            <button
              type="button"
              onClick={() => {
                setActionError("");
                setActionMessage("");
              }}
              className="shrink-0 rounded-md p-0.5 opacity-70 hover:opacity-100"
              aria-label={amritStaticT("Dismiss message")}
            >
              <XCircle size={16} />
            </button>
          </div>
        )}

        {/* INVOICE RECORDS */}
        <section className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs">
          <div className="flex items-center justify-between gap-3 border-b border-[#E6E3DC] bg-[#FAF9F5] px-3.5 py-3 sm:px-5 sm:py-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5] ring-1 ring-indigo-100">
                <ReceiptText size={17} />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-[#20223A] sm:text-base">{amritStaticT("Invoice Records")}</h2>
                <p className="text-[11px] text-slate-500">{amritStaticT("Showing")}{" "}
                  <strong className="text-[#20223A]">
                    {visibleInvoices.length}
                  </strong>{" "}{amritStaticT("of") + " "}{filteredInvoices.length} invoice
                  {filteredInvoices.length === 1 ? "" : "s"}
                </p>
              </div>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="shrink-0 text-xs font-bold text-[#4F46E5] hover:underline"
              >{amritStaticT("Clear filters")}</button>
            )}
          </div>

          {loading ? (
            <div className="flex min-h-52 flex-col items-center justify-center gap-2.5 text-slate-500">
              <RefreshCw size={22} className="animate-spin text-[#4F46E5]" />
              <p className="text-xs font-semibold">{amritStaticT("Loading invoices...")}</p>
            </div>
          ) : filteredInvoices.length === 0 ? (
            <div className="flex min-h-56 flex-col items-center justify-center px-5 py-12 text-center">
              <div className="flex size-13 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5]">
                <FileText size={25} />
              </div>
              <h3 className="mt-3 text-sm font-extrabold text-[#20223A]">
                {invoices.length === 0
                  ? amritStaticT("No invoices created yet")
                  : amritStaticT("No matching invoices")}
              </h3>
              <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
                {invoices.length === 0
                  ? "Create your first invoice to start managing customer billing."
                  : "Try another search or change the selected filters."}
              </p>

              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-white px-4 text-xs font-bold text-[#20223A] hover:bg-[#FAF9F5]"
                >
                  <RotateCcw size={14} />{" " + amritStaticT("Clear filters")}</button>
              ) : (
                <Link
                  to="/invoices/new"
                  className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#4338CA]"
                >
                  <Plus size={15} /> Create Invoice
                </Link>
              )}
            </div>
          ) : (
            <>
              {/* COMPACT MOBILE CARDS */}
              <ResponsiveOnly at="md" wide={false}>{()=>(<div data-jv-motion-list="true" className="space-y-2 bg-[#FAF9F5]/60 p-2.5 md:hidden">
                {visibleInvoices.map((invoice) => (
                  <InvoiceMobileCard
                    key={invoice.id}
                    invoice={invoice}
                    onOpen={(inv) => navigate(`/invoices/${inv.id}`)}
                    onDelete={deleteInvoice}
                    deleting={deletingInvoiceId === invoice.id}
                  />
                ))}
              </div>)}</ResponsiveOnly>

              {/* DETAILED DESKTOP TABLE */}
              <ResponsiveOnly at="md" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[1000px] text-left text-sm">
                  <thead className="border-b border-[#E6E3DC] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">{amritStaticT("Customer / Invoice")}</th>
                      <th className="px-4 py-3.5">{amritStaticT("Invoice Date")}</th>
                      <th className="px-4 py-3.5 text-right">{amritStaticT("Total Amount")}</th>
                      <th className="px-4 py-3.5 text-right">{amritStaticT("Amount Paid")}</th>
                      <th className="px-4 py-3.5 text-right">{amritStaticT("Due / Advance")}</th>
                      <th className="px-4 py-3.5">{amritStaticT("Status")}</th>
                      <th className="px-5 py-3.5 text-right">{amritStaticT("Actions")}</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#E6E3DC]/70">
                    {visibleInvoices.map((invoice) => {
                      const status = getStatus(invoice);
                      const hasAdvance = Number(invoice.advanceAmount || 0) > 0;

                      return (
                        <tr
                          key={invoice.id}
                          onClick={() => navigate(`/invoices/${invoice.id}`)}
                          className="group cursor-pointer transition hover:bg-[#FAF9F5]/85"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <CustomerAvatar name={invoice.customerName} />
                              <div className="min-w-0">
                                <p className="max-w-56 truncate font-bold text-[#20223A] group-hover:text-[#4F46E5]">
                                  {invoice.customerName || "Customer"}
                                </p>
                                <p className="mt-0.5 text-xs font-semibold text-[#4F46E5]">
                                  {invoice.invoiceNumber ||
                                    "Invoice number unavailable"}
                                  {invoice.customerCode
                                    ? ` · ${invoice.customerCode}`
                                    : ""}
                                </p>
                                {invoice.customerPhone && (
                                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                                    <Phone size={10} />
                                    {invoice.customerPhone}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                            <p className="font-semibold text-[#20223A]">
                              {formatDate(invoice.invoiceDate)}
                            </p>
                            {invoice.periodStart && invoice.periodEnd && (
                              <p className="mt-0.5 text-[11px] text-slate-400">
                                {formatDate(invoice.periodStart)} –{" "}
                                {formatDate(invoice.periodEnd)}
                              </p>
                            )}
                          </td>

                          <td className="whitespace-nowrap px-4 py-3.5 text-right">
                            <p className="font-extrabold tabular-nums text-[#20223A]">
                              {currency(invoice.totalAmount)}
                            </p>
                            <p className="mt-0.5 text-[10px] text-slate-400">
                              Sub: {currency(invoice.subtotal)}
                            </p>
                            {invoice.discountAmount > 0 && (
                              <p className="text-[10px] font-semibold text-emerald-600">
                                Disc: −{currency(invoice.discountAmount)}
                              </p>
                            )}
                          </td>

                          <td className="whitespace-nowrap px-4 py-3.5 text-right font-bold tabular-nums text-emerald-700">
                            {currency(invoice.paidAmount)}
                          </td>

                          <td className="whitespace-nowrap px-4 py-3.5 text-right font-extrabold tabular-nums">
                            {hasAdvance ? (
                              <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700 ring-1 ring-emerald-200/70">
                                +{currency(invoice.advanceAmount)}{" " + amritStaticT("Adv")}</span>
                            ) : (
                              <span
                                className={
                                  invoice.balanceAmount > 0
                                    ? "text-rose-600"
                                    : "text-slate-600"
                                }
                              >
                                {currency(invoice.balanceAmount)}
                              </span>
                            )}
                          </td>

                          <td className="px-4 py-3.5">
                            <StatusBadge status={status} />
                          </td>

                          <td
                            onClick={(e) => e.stopPropagation()}
                            className="px-5 py-3.5"
                          >
                            <div className="flex items-center justify-end gap-1.5">
                              <Link
                                to={`/invoices/${invoice.id}`}
                                title="View invoice"
                                aria-label={`View invoice ${
                                  invoice.invoiceNumber || ""
                                }`}
                                className="inline-flex h-8.5 items-center gap-1 rounded-xl border border-[#E6E3DC] bg-white px-2.5 text-xs font-semibold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5]"
                              >
                                <span>{amritStaticT("Open")}</span>
                                <ArrowUpRight size={13} />
                              </Link>

                              {status !== "Void" && (
                                <Link
                                  to={`/invoices/${invoice.id}/edit`}
                                  title="Edit invoice"
                                  aria-label={`Edit invoice ${
                                    invoice.invoiceNumber || ""
                                  }`}
                                  className="inline-flex size-8.5 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5]"
                                >
                                  <Pencil size={14} />
                                </Link>
                              )}

                              <button
                                type="button"
                                onClick={() => void deleteInvoice(invoice)}
                                disabled={
                                  Number(invoice.paidAmount || 0) > 0 ||
                                  deletingInvoiceId === invoice.id
                                }
                                title={
                                  Number(invoice.paidAmount || 0) > 0
                                    ? amritStaticT("Invoices with recorded payments cannot be deleted")
                                    : amritStaticT("Delete invoice")
                                }
                                aria-label={`Delete invoice ${
                                  invoice.invoiceNumber || ""
                                }`}
                                className="inline-flex size-8.5 items-center justify-center rounded-xl border border-rose-200 bg-rose-50/70 text-rose-600 transition hover:bg-rose-100 disabled:opacity-40"
                              >
                                {deletingInvoiceId === invoice.id ? (
                                  <RefreshCw
                                    size={14}
                                    className="animate-spin"
                                  />
                                ) : (
                                  <Trash2 size={14} />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>)}</ResponsiveOnly>

              {/* PROGRESSIVE LOAD MORE */}
              {hasMore && (
                <div className="border-t border-[#E6E3DC] bg-white p-3 text-center">
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleLimit((prev) => prev + PAGE_BATCH_SIZE)
                    }
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-5 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5]"
                  >{amritStaticT("Load More (")}{filteredInvoices.length - visibleLimit}{" "}{amritStaticT("remaining)")}</button>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 border-t border-[#E6E3DC] bg-[#FAF9F5] px-4 py-3 text-xs font-medium text-slate-500 sm:px-5">
                <p>{amritStaticT("Showing")}{" "}
                  <strong className="text-[#20223A]">
                    {visibleInvoices.length}
                  </strong>{" "}{amritStaticT("of") + " "}{filteredInvoices.length} invoice record(s)
                </p>
                <p className="text-slate-400">Amounts in INR (₹)</p>
              </div>
            </>
          )}
        </section>

        {/* MOBILE FLOATING CREATE ACTION */}
        <Link
          to="/invoices/new"
          className="fixed bottom-5 right-4 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-[#4F46E5] px-5 text-sm font-bold text-white shadow-lg shadow-indigo-950/25 transition hover:bg-[#4338CA] active:scale-95 touch-manipulation sm:hidden"
        >
          <Plus size={18} />
          <span>Create Invoice</span>
        </Link>
      </div>
    </main>
  );
}
