import { useRef } from "react";
import {
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Droplets,
  Hash,
  Printer,
  Share2,
  ShieldCheck,
  UserCheck,
  UserRound,
  X,
} from "lucide-react";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const methodLabels = {
  cash: "Cash",
  upi: "UPI",
  bank_transfer: "Bank Transfer",
  card: "Card",
  cheque: "Cheque",
  wallet: "Wallet",
  other: "Other",
};

const formatDate = (value) => {
  if (!value) return "—";

  const parts = String(value).split("-");
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }

  return value;
};

/**
 * Printable & shareable executive receipt component.
 *
 * Props:
 * payment: {
 *   id, customerName, customerPhone, amount, date, method,
 *   referenceNo, employeeName, notes, customerId, createdAt
 * }
 * businessName: optional business name
 * businessSubtitle: optional business description
 * onClose: optional callback for closing the receipt
 */
export default function PaymentReceipt({
  payment,
  businessName = "Amrit Jal",
  businessSubtitle = "R.O. Mineral Water Supplier",
  onClose,
}) {
  const receiptRef = useRef(null);

  if (!payment) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm font-medium text-amber-800">
        No payment details are available for this receipt.
      </div>
    );
  }

  const paymentId = payment.id
    ? String(payment.id).slice(0, 8).toUpperCase()
    : "N/A";

  const receiptNo = `AJ-PAY-${paymentId}`;
  const method = methodLabels[payment.method] || payment.method || "Other";

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppShare = () => {
    const lines = [
      `*${businessName}* — Payment Receipt`,
      `Receipt No: *${receiptNo}*`,
      `Customer: *${payment.customerName || "Customer"}*`,
      `Amount Paid: *${currency(payment.amount)}*`,
      `Mode: ${method}`,
      `Date: ${formatDate(payment.date)}`,
      payment.referenceNo ? `Ref No: ${payment.referenceNo}` : "",
      "",
      `Thank you for your payment!`,
    ]
      .filter(Boolean)
      .join("\n");

    const cleanPhone = String(payment.customerPhone || "").replace(/\D/g, "");
    const phoneParam =
      cleanPhone.length === 10
        ? `91${cleanPhone}`
        : cleanPhone.length > 10
        ? cleanPhone
        : "";

    const url = phoneParam
      ? `https://wa.me{phoneParam}?text=${encodeURIComponent(lines)}`
      : `https://wa.me{encodeURIComponent(lines)}`;

    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <section className="mx-auto w-full max-w-2xl">
      {/* Top Action Bar (Hidden when printing) */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6E3DC] bg-white p-3.5 shadow-2xs print:hidden sm:px-5">
        <div>
          <h2 className="text-base font-bold text-[#20223A] sm:text-lg">
            Payment Receipt
          </h2>
          <p className="text-xs text-slate-500">
            Print a physical copy or share directly on WhatsApp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100/80 sm:text-sm"
          >
            <Share2 size={15} />
            WhatsApp
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#4338CA] focus:outline-none focus:ring-4 focus:ring-indigo-100 sm:text-sm"
          >
            <Printer size={16} />
            Print Receipt
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] p-2 text-slate-600 transition hover:bg-slate-100 hover:text-[#20223A]"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Printable Receipt Card */}
      <article
        ref={receiptRef}
        data-payment-receipt
        className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-sm print:rounded-none print:border print:border-slate-300 print:shadow-none"
      >
        {/* Brand Banner */}
        <header className="relative bg-[#20223A] px-6 py-7 text-white sm:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#4F46E5] text-white shadow-md ring-1 ring-white/15">
                <Droplets size={24} />
              </div>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                  {businessName}
                </h1>
                <p className="mt-0.5 text-xs font-medium text-indigo-200 sm:text-sm">
                  {businessSubtitle}
                </p>
              </div>
            </div>

            <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <CheckCircle2 size={14} />
              Paid
            </div>
          </div>
        </header>

        {/* Receipt Meta Strip */}
        <div className="grid grid-cols-2 gap-4 border-b border-[#E6E3DC] bg-[#FAF9F5] px-6 py-4 sm:px-8">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Receipt Number
            </p>
            <p className="mt-0.5 font-mono text-sm font-bold text-[#20223A]">
              {receiptNo}
            </p>
          </div>

          <div className="text-right">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Receipt Date
            </p>
            <p className="mt-0.5 text-sm font-bold text-[#20223A]">
              {formatDate(payment.date)}
            </p>
          </div>
        </div>

        {/* Receipt Body */}
        <div className="space-y-6 p-6 sm:p-8">
          {/* Customer Details */}
          <div className="flex flex-col justify-between gap-4 border-b border-dashed border-[#E6E3DC] pb-6 sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#4F46E5]">
                <UserRound size={14} />
                Received From
              </div>
              <p className="mt-1 text-lg font-extrabold text-[#20223A]">
                {payment.customerName || "Unknown Customer"}
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-500 sm:text-sm">
                {payment.customerPhone || "Phone number not available"}
              </p>
            </div>

            {payment.employeeName && (
              <div className="rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-3.5 py-2.5 sm:text-right">
                <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <UserCheck size={12} className="text-[#4F46E5]" />
                  Collected By
                </p>
                <p className="mt-0.5 text-xs font-bold text-[#20223A]">
                  {payment.employeeName}
                </p>
              </div>
            )}
          </div>

          {/* Highlighted Amount Box */}
          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Total Amount Received
              </span>
              <span className="text-3xl font-extrabold tracking-tight tabular-nums text-emerald-700 sm:text-4xl">
                {currency(payment.amount)}
              </span>
            </div>

            {/* Transaction Breakdown Grid */}
            <div className="mt-5 grid grid-cols-1 gap-3 border-t border-emerald-200/70 pt-4 sm:grid-cols-3">
              <div className="flex items-center gap-2.5 rounded-xl bg-white/90 p-3 ring-1 ring-emerald-100">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-[#4F46E5]">
                  <CreditCard size={16} />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-slate-400">
                    Payment Mode
                  </p>
                  <p className="truncate text-xs font-bold text-[#20223A] sm:text-sm">
                    {method}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl bg-white/90 p-3 ring-1 ring-emerald-100">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-[#4F46E5]">
                  <CalendarDays size={16} />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-slate-400">
                    Payment Date
                  </p>
                  <p className="truncate text-xs font-bold text-[#20223A] sm:text-sm">
                    {formatDate(payment.date)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl bg-white/90 p-3 ring-1 ring-emerald-100">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-[#4F46E5]">
                  <Hash size={16} />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-slate-400">
                    Reference No.
                  </p>
                  <p className="truncate font-mono text-xs font-bold text-[#20223A]">
                    {payment.referenceNo || "—"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Optional Notes */}
          {payment.notes && (
            <div className="rounded-xl border border-[#E6E3DC] bg-[#FAF9F5]/70 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Payment Notes
              </p>
              <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-700 sm:text-sm">
                {payment.notes}
              </p>
            </div>
          )}

          {/* Footer / Signatory */}
          <div className="flex flex-col justify-between gap-6 border-t border-dashed border-[#E6E3DC] pt-6 sm:flex-row sm:items-end">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#20223A]">
                <ShieldCheck size={16} className="text-[#4F46E5]" />
                <span>Verified Payment Acknowledgement</span>
              </div>
              <p className="text-xs text-slate-500">
                Computer-generated receipt from {businessName}.
              </p>
              <p className="text-[11px] text-slate-400">
                Thank you for choosing {businessName}!
              </p>
            </div>

            <div className="text-left sm:text-right">
              <div className="inline-block min-w-[150px] border-t border-slate-300 pt-1.5 text-center">
                <p className="text-[11px] font-semibold text-slate-500">
                  Authorized Signatory
                </p>
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* Bottom Close Button (Hidden when printing) */}
      {onClose && (
        <div className="mt-4 flex justify-end print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E6E3DC] bg-white px-5 py-2.5 text-sm font-semibold text-[#20223A] transition hover:bg-[#FAF9F5]"
          >
            Close Receipt
          </button>
        </div>
      )}

      <style>{`
        @media print {
          body {
            background: white !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          body * {
            visibility: hidden !important;
          }

          [data-payment-receipt],
          [data-payment-receipt] * {
            visibility: visible !important;
          }

          [data-payment-receipt] {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
          }

          @page {
            size: A4;
            margin: 14mm;
          }
        }
      `}</style>
    </section>
  );
}
