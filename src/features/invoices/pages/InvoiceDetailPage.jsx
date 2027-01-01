import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  CreditCard,
  Download,
  FileText,
  LoaderCircle,
  MapPin,
  MessageCircle,
  Package,
  Pencil,
  Phone,
  Printer,
  ReceiptText,
  RefreshCw,
  UserRound,
  Wallet,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";
import { getInvoiceById } from "../services/invoiceService";
import {
  formatCurrency,
  formatDate,
  formatInvoiceNumber,
  toNumber,
} from "../utils/invoiceUtils";
import InvoiceStatusBadge from "../components/InvoiceStatusBadge";

// ========================================
// HELPERS & SEO
// ========================================

function getPaymentStatus(total, paid, status) {
  const normalized = String(status || "").toLowerCase();
  if (normalized === "void") return "Voided";
  if (normalized === "draft") return "Draft";
  if (total > 0 && paid >= total) return "Fully Paid";
  if (paid > 0) return "Partially Paid";
  return "Payment Pending";
}

const SEO = {
  description:
    "View customer invoice details, billing period, delivery items, payments and outstanding balance in JalVyapar.",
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

const cardClass = "rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs";

const sectionTitleClass = "text-sm font-extrabold text-[#20223A] sm:text-base";

// ========================================
// SUB-COMPONENTS
// ========================================

function InfoItem({ label, value, icon: Icon }) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      {Icon && (
        <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50/80 text-[#4F46E5]">
          <Icon size={14} />
        </div>
      )}

      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          {label}
        </p>
        <p className="mt-0.5 break-words text-xs font-bold text-[#20223A] sm:text-sm">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

function AmountRow({ label, value, valueClass = "" }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <span className="text-xs font-medium text-slate-500 sm:text-sm">
        {label}
      </span>
      <span
        className={`text-xs font-bold tabular-nums text-[#20223A] sm:text-sm ${valueClass}`}
      >
        {formatCurrency(value)}
      </span>
    </div>
  );
}

function LoadingState() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <main className="flex min-h-[70dvh] items-center justify-center bg-[#FAF9F5] px-4">
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#E6E3DC] bg-white px-8 py-8 shadow-2xs">
        <LoaderCircle size={26} className="animate-spin text-[#4F46E5]" />
        <p className="text-xs font-bold text-[#20223A]">{amritStaticT("Loading invoice details...")}</p>
      </div>
    </main>
  );
}

function ErrorState({ error, onRetry }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <main className="min-h-[70dvh] bg-[#FAF9F5] p-4 sm:p-6">
      <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 shrink-0 text-rose-600" size={22} />

          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-extrabold text-[#20223A]">{amritStaticT("Unable to load invoice")}</h2>
            <p className="mt-1.5 break-words text-xs leading-5 text-rose-700 sm:text-sm">
              {error}
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#4F46E5] px-4 text-xs font-bold text-white hover:bg-[#4338CA]"
              >
                <RefreshCw size={14} />
                <span>{amritStaticT("Try Again")}</span>
              </button>

              <Link
                to="/invoices"
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-4 text-xs font-bold text-[#20223A] hover:bg-slate-100"
              >
                <ArrowLeft size={14} />
                <span>Back to Invoices</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function PrintOptions({ invoiceId, disabled }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const options = [
    {
      title: "Standard Invoice",
      description: "Full professional invoice · A4",
      icon: FileText,
      path: `/invoices/${invoiceId}/print/standard`,
    },
    {
      title: "Summary Invoice",
      description: "Compact billing summary · A4",
      icon: ReceiptText,
      path: `/invoices/${invoiceId}/print/summary`,
    },
    {
      title: "Detailed Report",
      description: "Detailed invoice report · A4",
      icon: Download,
      path: `/invoices/${invoiceId}/print/report`,
    },
    {
      title: "Thermal Receipt",
      description: "Bluetooth 58 mm or 80 mm roll",
      icon: Printer,
      path: `/invoices/${invoiceId}/print/thermal`,
    },
  ];

  return (
    <div className="relative flex-1 sm:flex-none">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((previous) => !previous)}
        aria-expanded={open}
        className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-4 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50 touch-manipulation sm:w-auto"
      >
        <Printer size={15} />
        <span>Print / Download</span>
        <ChevronDown
          size={14}
          className={`transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label={amritStaticT("Close print options")}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 cursor-default"
          />

          <div className="absolute left-0 top-full z-50 mt-2 w-[min(305px,calc(100vw-24px))] rounded-2xl border border-[#E6E3DC] bg-white p-2 text-[#20223A] shadow-2xl sm:left-auto sm:right-0">
            <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Choose Print Format
            </p>

            <div className="space-y-0.5">
              {options.map((option) => {
                const Icon = option.icon;

                return (
                  <button
                    key={option.title}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      navigate(option.path);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition hover:bg-indigo-50/80"
                  >
                    <div className="flex size-8.5 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
                      <Icon size={16} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#20223A]">
                        {option.title}
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        {option.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="mt-1 border-t border-[#E6E3DC] px-3 pt-2 pb-1 text-[10px] leading-4 text-slate-400">
              Thermal receipt supports 58 mm & 80 mm rolls.
            </p>
          </div>
        </>
      )}
    </div>
  );
}

function SectionHeader({ icon: Icon, title, subtitle, tone = "indigo", right }) {
  const tones = {
    indigo: "bg-indigo-50 text-[#4F46E5] ring-1 ring-indigo-100",
    emerald: "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100",
    amber: "bg-amber-50 text-amber-600 ring-1 ring-amber-100",
  };

  return (
    <div className="mb-3.5 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <div
          className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}
        >
          <Icon size={17} />
        </div>
        <div className="min-w-0">
          <h2 className={sectionTitleClass}>{title}</h2>
          {subtitle && (
            <p className="mt-0.5 text-[11px] text-slate-400">{subtitle}</p>
          )}
        </div>
      </div>
      {right}
    </div>
  );
}

// ========================================
// INVOICE DETAIL PAGE
// ========================================

export default function InvoiceDetailPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { invoiceId } = useParams();
  const navigate = useNavigate();

  const [invoice, setInvoice] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [customerAdvance, setCustomerAdvance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ======================================
  // LOAD INVOICE + LIVE PAYMENT SYNC
  // ======================================

  const loadInvoice = useCallback(async () => {
    if (!invoiceId) {
      setError("Invoice ID is missing from the URL.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please log in to view this invoice.");

      const { data: business, error: businessError } = await supabase
        .from("businesses")
        .select("id")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (businessError) throw businessError;
      if (!business) throw new Error("Your business account was not found.");

      const invoiceData = await getInvoiceById(invoiceId, business.id);

      const [customerResult, paymentsResult, allInvoicesResult] =
        await Promise.all([
          supabase
            .from("customers")
            .select("id, name, code, phone, address, area, jar_rate")
            .eq("id", invoiceData.customer_id)
            .eq("business_id", business.id)
            .maybeSingle(),
          supabase
            .from("payments")
            .select("amount, purpose")
            .eq("business_id", business.id)
            .eq("customer_id", invoiceData.customer_id),
          supabase
            .from("invoices")
            .select("id, total_amount, amount_paid, status, invoice_date, created_at")
            .eq("business_id", business.id)
            .eq("customer_id", invoiceData.customer_id)
            .neq("status", "void")
            .order("invoice_date", { ascending: true })
            .order("created_at", { ascending: true }),
        ]);

      // Allocate total customer payments across invoices (oldest first)
      const totalCustomerPaid = (paymentsResult.data || [])
        .filter((p) => !p.purpose || p.purpose === "customer_payment")
        .reduce((sum, p) => sum + toNumber(p.amount), 0);

      let remainingPool = Math.max(0, totalCustomerPaid);
      let resolvedPaidForThisInvoice = toNumber(invoiceData.amount_paid);
      let resolvedStatusForThisInvoice = invoiceData.status;

      for (const inv of allInvoicesResult.data || []) {
        const invTotal = toNumber(inv.total_amount);
        const settled = Math.min(invTotal, remainingPool);
        remainingPool = Math.max(0, remainingPool - settled);

        const nextStatus =
          invTotal > 0 && settled >= invTotal
            ? "paid"
            : settled > 0
            ? "partial"
            : "unpaid";

        if (String(inv.id) === String(invoiceData.id)) {
          resolvedPaidForThisInvoice = Math.max(
            toNumber(invoiceData.amount_paid),
            settled
          );
          resolvedStatusForThisInvoice =
            String(invoiceData.status || "").toLowerCase() === "void"
              ? "void"
              : nextStatus;
        }
      }

      setCustomerAdvance(remainingPool);
      setInvoice({
        ...invoiceData,
        amount_paid: resolvedPaidForThisInvoice,
        status: resolvedStatusForThisInvoice,
      });
      setCustomer(
        customerResult.data ?? {
          id: invoiceData.customer_id,
          name: invoiceData.customerName,
          phone: invoiceData.customerPhone,
          address: invoiceData.customerAddress,
        }
      );
    } catch (err) {
      console.error("Failed to load invoice:", err);
      setError(err?.message || "Unable to load invoice.");
      setInvoice(null);
      setCustomer(null);
    } finally {
      setLoading(false);
    }
  }, [invoiceId]);

  useEffect(() => {
    void loadInvoice();
  }, [loadInvoice]);

  useEffect(() => {
    const handleSync = () => void loadInvoice();
    window.addEventListener("amrit-jal-payments-updated", handleSync);
    window.addEventListener("amrit-jal-invoices-updated", handleSync);
    return () => {
      window.removeEventListener("amrit-jal-payments-updated", handleSync);
      window.removeEventListener("amrit-jal-invoices-updated", handleSync);
    };
  }, [loadInvoice]);

    // ======================================
  // SEO & STRUCTURED SCHEMA
  // ======================================

  useEffect(() => {
    const previousTitle = document.title;

    const invoiceNumber = invoice?.invoice_number
      ? formatInvoiceNumber(invoice.invoice_number)
      : "Invoice Details";

    document.title = `${invoiceNumber} | Invoice | JalVyapar`;

    const descriptionContent = invoice
      ? `Invoice ${invoiceNumber} for ${
          customer?.name || "customer"
        }. View invoice items, billing period, payment status and outstanding balance in JalVyapar.`
      : SEO.description;

    const description = upsertMeta("description", descriptionContent);
    const robots = upsertMeta("robots", SEO.robots);
    const googlebot = upsertMeta("googlebot", SEO.robots);

    const existingCanonical = document.querySelector('link[rel="canonical"]');
    const canonical = existingCanonical || document.createElement("link");
    const prevHref = existingCanonical?.getAttribute("href");
    canonical.setAttribute("rel", "canonical");
    canonical.setAttribute(
      "href",
      `${window.location.origin}/invoices/${invoiceId || ""}`
    );
    if (!existingCanonical) document.head.appendChild(canonical);

    const schemaScript = document.createElement("script");
    schemaScript.type = "application/ld+json";
    schemaScript.id = "amrit-jal-invoice-detail-schema";
    schemaScript.text = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Invoice",
      identifier: invoiceNumber,
      description: descriptionContent,
      provider: {
        "@type": "Organization",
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
  }, [invoice, customer, invoiceId]);

  // ======================================
  // FINANCIAL VALUES & CONTACT HELPERS
  // ======================================

  const total = toNumber(invoice?.total_amount);
  const paid = toNumber(invoice?.amount_paid);
  const subtotal = toNumber(invoice?.subtotal);
  const discount = toNumber(invoice?.discount_amount);
  const tax = toNumber(invoice?.tax_amount);

  const balance = Math.max(0, total - paid);
  const hasAdvance = balance === 0 && customerAdvance > 0;
  const items = invoice?.items ?? [];
  const paymentStatus = getPaymentStatus(total, paid, invoice?.status);

  if (loading) return <LoadingState />;

  if (error) {
    return <ErrorState error={error} onRetry={() => void loadInvoice()} />;
  }

  if (!invoice) {
    return (
      <ErrorState
        error="Invoice not found."
        onRetry={() => navigate("/invoices")}
      />
    );
  }

  const invoiceNumber = formatInvoiceNumber(invoice.invoice_number);
  const cleanPhone = String(customer?.phone || "").replace(/\D/g, "");
  const whatsappNumber =
    cleanPhone.length === 10
      ? `91${cleanPhone}`
      : cleanPhone.length > 10
      ? cleanPhone
      : "";

  // ======================================
  // MAIN UI
  // ======================================

  return (
    <main className="min-h-screen bg-[#FAF9F5] px-2.5 pt-3 pb-10 text-[#20223A] sm:px-5 sm:py-6 lg:px-8">
      <div className="mx-auto max-w-[1350px] space-y-3.5 sm:space-y-4">
        {/* EXECUTIVE INVOICE HERO WITH ACTIONS */}
        <section data-aj-mobile-summary className="rounded-2xl border border-[#20223A]/15 bg-[#20223A] text-white shadow-sm">
          <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-6">
            <div className="flex min-w-0 items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#4F46E5] text-white shadow-xs sm:size-12">
                  <FileText size={22} />
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-200">
                      Customer Invoice
                    </p>
                    <InvoiceStatusBadge status={invoice.status} />
                  </div>
                  <h1 className="mt-0.5 break-all text-lg font-extrabold tracking-tight text-white sm:text-2xl">
                    {invoiceNumber}
                  </h1>
                  <p className="mt-0.5 text-[11px] text-slate-300 sm:text-xs">
                    Issued {formatDate(invoice.invoice_date)}
                  </p>
                </div>
              </div>
            </div>

            {/* PRINT & EDIT ACTIONS SECTION */}
            <div className="flex w-full items-center gap-2 border-t border-white/10 pt-3 sm:w-auto sm:border-t-0 sm:pt-0">
              <PrintOptions invoiceId={invoiceId} disabled={!invoice} />

              <Link
                to={`/invoices/${invoice.id}/edit`}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 text-xs font-bold text-white shadow-xs transition hover:bg-[#4338CA] sm:flex-none"
              >
                <Pencil size={14} />
                <span>Edit Invoice</span>
              </Link>
            </div>
          </div>

          {/* 3-Column Financial Summary Strip */}
          <div className="grid grid-cols-3 rounded-b-2xl border-t border-white/10 bg-white/5">
            <div className="min-w-0 px-3 py-3 sm:px-6 sm:py-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">{amritStaticT("Total")}</p>
              <p className="mt-1 break-words text-sm font-extrabold tabular-nums text-white sm:text-xl">
                {formatCurrency(total)}
              </p>
            </div>

            <div className="min-w-0 border-l border-white/10 px-3 py-3 sm:px-6 sm:py-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">{amritStaticT("Received")}</p>
              <p className="mt-1 break-words text-sm font-extrabold tabular-nums text-emerald-400 sm:text-xl">
                {formatCurrency(paid)}
              </p>
            </div>

            <div className="min-w-0 border-l border-white/10 bg-white/5 px-3 py-3 sm:px-6 sm:py-4">
              <p
                className={`text-[10px] font-bold uppercase tracking-wider ${
                  hasAdvance ? "text-emerald-300" : "text-amber-300"
                }`}
              >
                {hasAdvance ? amritStaticT("Advance Paid") : amritStaticT("Balance Due")}
              </p>
              <p
                className={`mt-1 break-words text-sm font-extrabold tabular-nums sm:text-xl ${
                  hasAdvance ? "text-emerald-400" : "text-amber-400"
                }`}
              >
                {hasAdvance
                  ? `+${formatCurrency(customerAdvance)}`
                  : formatCurrency(balance)}
              </p>
            </div>
          </div>
        </section>

        {/* CUSTOMER + BILLING DETAILS */}
        <section className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          {/* CUSTOMER CARD */}
          <div className={`${cardClass} p-4 sm:p-5`}>
            <SectionHeader
              icon={UserRound}
              title="Customer Details"
              subtitle="Billed customer profile"
              right={
                <div className="flex items-center gap-1.5">
                  {customer?.phone && (
                    <a
                      href={`tel:${customer.phone}`}
                      aria-label={amritStaticT("Call customer")}
                      className="inline-flex h-8.5 items-center gap-1 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-2.5 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5]"
                    >
                      <Phone size={13} />
                      <span className="hidden sm:inline">Call</span>
                    </a>
                  )}
                  {whatsappNumber && (
                    <a
                      href={`https://wa.me{whatsappNumber}?text=Hello%20${encodeURIComponent(
                        customer.name || "Customer"
                      )},%20I%20am%20reaching%20out%20regarding%20your%20invoice%20${encodeURIComponent(
                        invoiceNumber
                      )}.`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={amritStaticT("WhatsApp customer")}
                      className="inline-flex h-8.5 items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
                    >
                      <MessageCircle size={13} />
                      <span className="hidden sm:inline">{amritStaticT("WhatsApp")}</span>
                    </a>
                  )}
                </div>
              }
            />

            <div className="flex items-center gap-3 rounded-xl border border-[#E6E3DC]/70 bg-[#FAF9F5] p-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-extrabold text-[#4F46E5] ring-1 ring-indigo-100">
                {String(customer?.name || "C")
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part.charAt(0))
                  .join("")
                  .toUpperCase()}
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-[#20223A]">
                  {customer?.name || "Customer"}
                </p>
                {customer?.code && (
                  <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                    Code: {customer.code}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-3.5 pt-1">
              {customer?.phone && (
                <InfoItem label="Mobile" value={customer.phone} icon={Phone} />
              )}
              {customer?.area && (
                <InfoItem label="Area" value={customer.area} icon={MapPin} />
              )}
              {customer?.address && (
                <InfoItem label="Address" value={customer.address} />
              )}
              {customer?.jar_rate != null && (
                <InfoItem
                  label="Default Jar Rate"
                  value={formatCurrency(customer.jar_rate)}
                />
              )}
            </div>
          </div>

          {/* BILLING CARD */}
          <div className={`${cardClass} p-4 sm:p-5`}>
            <SectionHeader
              icon={CalendarDays}
              title="Billing & Period"
              subtitle="Invoice dates and payment status"
              tone="emerald"
            />

            <div className="grid grid-cols-2 gap-3.5">
              <InfoItem
                label="Invoice Date"
                value={formatDate(invoice.invoice_date)}
              />
              <InfoItem
                label="Payment Status"
                value={paymentStatus}
                icon={CreditCard}
              />

              <InfoItem
                label="Billing From"
                value={formatDate(invoice.period_start)}
              />
              <InfoItem
                label="Billing To"
                value={formatDate(invoice.period_end)}
              />

              {invoice.due_date && (
                <InfoItem
                  label="Due Date"
                  value={formatDate(invoice.due_date)}
                  icon={Clock3}
                />
              )}
            </div>
          </div>
        </section>

        {/* INVOICE LINE ITEMS */}
        <section className={`${cardClass} overflow-hidden`}>
          <div className="flex items-center justify-between gap-3 border-b border-[#E6E3DC] bg-[#FAF9F5] px-4 py-3.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5] ring-1 ring-indigo-100">
                <Package size={17} />
              </div>
              <div className="min-w-0">
                <h2 className={sectionTitleClass}>{amritStaticT("Invoice Items")}</h2>
                <p className="text-[11px] text-slate-500">
                  Billed deliveries and extra charges
                </p>
              </div>
            </div>

            <span className="shrink-0 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-[#4F46E5] ring-1 ring-indigo-200/70">
              {items.length}{" " + amritStaticT("item")}{items.length === 1 ? "" : "s"}
            </span>
          </div>

          {items.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <Package className="mx-auto text-slate-300" size={28} />
              <p className="mt-2 text-xs font-bold text-slate-600">
                No invoice items found
              </p>
            </div>
          ) : (
            <>
              {/* MOBILE ITEM LIST */}
              <div className="divide-y divide-[#E6E3DC]/70 md:hidden">
                {items.map((item, index) => (
                  <article key={item.id || index} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-words text-xs font-bold text-[#20223A]">
                          {item.description || "Water jar delivery"}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {formatDate(item.delivery_date)}
                        </p>
                      </div>

                      <p className="shrink-0 text-xs font-extrabold tabular-nums text-[#20223A]">
                        {formatCurrency(item.amount)}
                      </p>
                    </div>

                    <div className="mt-2 flex items-center gap-4 text-[11px] text-slate-500">
                      <span>
                        Qty:{" "}
                        <strong className="text-[#20223A]">
                          {toNumber(item.quantity)}
                        </strong>
                      </span>
                      <span>{amritStaticT("Rate:")}{" "}
                        <strong className="text-[#20223A]">
                          {formatCurrency(item.rate)}
                        </strong>
                      </span>
                    </div>
                  </article>
                ))}
              </div>

              {/* DESKTOP TABLE */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead className="border-b border-[#E6E3DC] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">{amritStaticT("Date")}</th>
                      <th className="px-4 py-3.5">{amritStaticT("Description")}</th>
                      <th className="px-4 py-3.5 text-right">{amritStaticT("Quantity")}</th>
                      <th className="px-4 py-3.5 text-right">{amritStaticT("Rate")}</th>
                      <th className="px-5 py-3.5 text-right">{amritStaticT("Amount")}</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#E6E3DC]/70">
                    {items.map((item, index) => (
                      <tr
                        key={item.id || index}
                        className="transition hover:bg-[#FAF9F5]/70"
                      >
                        <td className="whitespace-nowrap px-5 py-3.5 text-slate-500">
                          {formatDate(item.delivery_date)}
                        </td>
                        <td className="px-4 py-3.5 font-bold text-[#20223A]">
                          {item.description || "Water jar delivery"}
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-slate-700">
                          {toNumber(item.quantity)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-slate-600">
                          {formatCurrency(item.rate)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right font-extrabold tabular-nums text-[#20223A]">
                          {formatCurrency(item.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        {/* NOTES + PAYMENT SUMMARY */}
        <section className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          {/* NOTES */}
          <div className={`${cardClass} p-4 sm:p-5`}>
            <h2 className={sectionTitleClass}>{amritStaticT("Invoice Notes")}</h2>
            <p className="mt-2 whitespace-pre-wrap break-words rounded-xl border border-[#E6E3DC]/70 bg-[#FAF9F5] p-3.5 text-xs leading-5 text-slate-600 sm:text-sm sm:leading-6">
              {invoice.notes || "No additional notes for this invoice."}
            </p>
          </div>

          {/* PAYMENT SUMMARY */}
          <div className={`${cardClass} p-4 sm:p-5`}>
            <SectionHeader
              icon={Wallet}
              title="Payment Summary"
              subtitle="Invoice amount breakdown"
              tone="amber"
            />

            <div className="divide-y divide-[#E6E3DC]/70">
              <AmountRow label="Subtotal" value={subtotal} />

              {discount > 0 && (
                <AmountRow
                  label="Discount"
                  value={-discount}
                  valueClass="text-emerald-700"
                />
              )}

              {tax > 0 && <AmountRow label="Tax" value={tax} />}

              <div className="flex items-center justify-between gap-3 py-3">
                <span className="text-xs font-extrabold text-[#20223A] sm:text-sm">
                  Total Invoice Amount
                </span>
                <span className="text-sm font-extrabold tabular-nums text-[#20223A] sm:text-base">
                  {formatCurrency(total)}
                </span>
              </div>

              <AmountRow
                label="Amount Received"
                value={paid}
                valueClass="text-emerald-700"
              />

              {hasAdvance && (
                <AmountRow
                  label="Customer Advance Credit"
                  value={customerAdvance}
                  valueClass="text-emerald-700"
                />
              )}

              <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-[#20223A] px-4 py-3.5 text-white">
                <div className="min-w-0">
                  <p
                    className={`text-xs font-extrabold ${
                      hasAdvance ? "text-emerald-300" : "text-indigo-200"
                    }`}
                  >
                    {hasAdvance ? "Advance Balance" : "Remaining Balance"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-300">
                    {hasAdvance
                      ? "Extra payment credited to customer"
                      : balance > 0
                      ? "Amount still to be collected"
                      : "Invoice fully settled"}
                  </p>
                </div>

                <p
                  className={`shrink-0 text-base font-extrabold tabular-nums sm:text-xl ${
                    hasAdvance ? "text-emerald-400" : "text-amber-400"
                  }`}
                >
                  {hasAdvance
                    ? `+${formatCurrency(customerAdvance)}`
                    : formatCurrency(balance)}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* PAYMENT STATUS FOOTER NOTE */}
        {invoice.status !== "void" && invoice.status !== "draft" && (
          <div className="flex items-center gap-2 rounded-2xl border border-[#E6E3DC] bg-white px-4 py-3 text-xs font-medium text-slate-600">
            {balance <= 0 ? (
              <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
            ) : (
              <Clock3 size={15} className="shrink-0 text-amber-600" />
            )}
            <span>
              {hasAdvance
                ? `This invoice is fully settled with ${formatCurrency(
                    customerAdvance
                  )} advance credit remaining.`
                : balance <= 0
                ? "This invoice has been fully settled."
                : `${formatCurrency(balance)} is still pending collection.`}
            </span>
          </div>
        )}
      </div>
    </main>
  );
}
