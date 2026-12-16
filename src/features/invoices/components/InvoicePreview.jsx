import { useMemo } from "react";
import {
  CalendarDays,
  FileText,
  MapPin,
  Package,
  Phone,
  UserRound,
} from "lucide-react";

const currency = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getValue = (...values) =>
  values.find((value) => value !== undefined && value !== null);

export default function InvoicePreview({
  invoice = {},
  customer = null,
  items = [],
}) {
  const deliveryItems = Array.isArray(items) ? items : [];

  const deliverySubtotal = useMemo(() => {
    const suppliedSubtotal = getValue(invoice.subtotal);

    if (suppliedSubtotal !== undefined) {
      return Number(suppliedSubtotal) || 0;
    }

    return deliveryItems.reduce(
      (sum, item) => sum + (Number(item.amount) || 0),
      0
    );
  }, [invoice.subtotal, deliveryItems]);

  const capsuleQty = Math.max(
    0,
    Number(
      getValue(invoice.capsuleJarLostQty, invoice.capsule_jar_lost_qty, 0)
    ) || 0
  );

  const thermalQty = Math.max(
    0,
    Number(
      getValue(invoice.thermalJarLostQty, invoice.thermal_jar_lost_qty, 0)
    ) || 0
  );

  const dispenserQty = Math.max(
    0,
    Number(
      getValue(invoice.dispenserJarLostQty, invoice.dispenser_jar_lost_qty, 0)
    ) || 0
  );

  const lostJarItems = [
    {
      type: "Capsule Jar",
      quantity: capsuleQty,
      rate: 200,
      amount: capsuleQty * 200,
    },
    {
      type: "Thermal Jar",
      quantity: thermalQty,
      rate: 600,
      amount: thermalQty * 600,
    },
    {
      type: "Dispenser Jar",
      quantity: dispenserQty,
      rate: 150,
      amount: dispenserQty * 150,
    },
  ].filter((item) => item.quantity > 0);

  const calculatedLostCharges = lostJarItems.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const lostCharges =
    Number(getValue(invoice.lostJarCharges, calculatedLostCharges)) || 0;

  const extraCharges =
    Number(
      getValue(invoice.additionalCharges, invoice.additional_charges, 0)
    ) || 0;

  const discountAmount = Math.max(
    0,
    Number(getValue(invoice.discountAmount, invoice.discount_amount, 0)) || 0
  );

  const computedTotal = Math.max(
    0,
    deliverySubtotal + lostCharges + extraCharges - discountAmount
  );

  const suppliedTotal = getValue(invoice.totalAmount, invoice.total_amount);
  const finalTotal =
    suppliedTotal !== undefined ? Number(suppliedTotal) || 0 : computedTotal;

  const paidAmount =
    Number(
      getValue(
        invoice.paidAmount,
        invoice.paid_amount,
        invoice.amount_paid,
        0
      )
    ) || 0;

  const balance = Math.max(finalTotal - paidAmount, 0);

  const invoiceLabel = getValue(
    invoice.invoiceNumber,
    invoice.invoice_number,
    "DRAFT PREVIEW"
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white text-[#20223A] shadow-2xs">
      {/* Executive Deep Ink Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 bg-[#20223A] px-4 py-4 text-white sm:px-6 sm:py-5">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#4F46E5] text-white shadow-xs">
            <FileText size={19} />
          </div>
          <div>
            <p className="text-base font-extrabold tracking-tight sm:text-xl">
              AMRIT JAL
            </p>
            <p className="text-[11px] text-indigo-200 sm:text-xs">
              Water Jar Delivery Service
            </p>
          </div>
        </div>

        <div className="text-right">
          <span className="inline-block rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-indigo-200">
            {invoiceLabel}
          </span>
          <p className="mt-1 text-xs font-semibold text-slate-300">
            Issued: {formatDate(invoice.invoiceDate ?? invoice.invoice_date)}
          </p>
        </div>
      </header>

      <div className="space-y-4 p-3.5 sm:space-y-5 sm:p-6">
        {/* Customer & Billing Period Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
          <div className="rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/75 p-3.5 sm:p-4">
            <div className="mb-2 flex items-center gap-1.5 text-[#4F46E5]">
              <UserRound size={15} />
              <span className="text-[10px] font-extrabold uppercase tracking-wider">
                Bill To
              </span>
            </div>

            <p className="text-sm font-extrabold text-[#20223A]">
              {customer?.name || "Customer name"}
            </p>

            {customer?.phone && (
              <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <Phone size={12} className="text-slate-400" />
                <span>{customer.phone}</span>
              </p>
            )}

            {customer?.address && (
              <p className="mt-1 flex items-start gap-1.5 whitespace-pre-line text-xs text-slate-600">
                <MapPin size={12} className="mt-0.5 shrink-0 text-slate-400" />
                <span>{customer.address}</span>
              </p>
            )}

            {!customer && (
              <p className="mt-1 text-xs text-slate-400">
                Select a customer to display billing details.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/75 p-3.5 sm:p-4">
            <div className="mb-2 flex items-center gap-1.5 text-[#4F46E5]">
              <CalendarDays size={15} />
              <span className="text-[10px] font-extrabold uppercase tracking-wider">
                Billing Period
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Invoice Date</span>
                <span className="font-bold text-[#20223A]">
                  {formatDate(invoice.invoiceDate ?? invoice.invoice_date)}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Period From</span>
                <span className="font-bold text-[#20223A]">
                  {formatDate(invoice.periodStart ?? invoice.period_start)}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Period To</span>
                <span className="font-bold text-[#20223A]">
                  {formatDate(invoice.periodEnd ?? invoice.period_end)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Delivery Line Items */}
        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#20223A]">
              Delivery Details
            </h3>
            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-[#4F46E5]">
              {deliveryItems.length} item{deliveryItems.length === 1 ? "" : "s"}
            </span>
          </div>

          {deliveryItems.length > 0 ? (
            <>
              {/* Mobile Stacked Item List */}
              <div className="divide-y divide-[#E6E3DC] overflow-hidden rounded-2xl border border-[#E6E3DC] md:hidden">
                {deliveryItems.map((item, index) => (
                  <div
                    key={item.id || item.deliveryId || index}
                    className="flex items-center justify-between gap-3 bg-white px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#20223A]">
                        {item.description || "Water jar delivery"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {formatDate(item.deliveryDate ?? item.delivery_date)} ·{" "}
                        {Number(item.quantity) || 0} × {currency(item.rate)}
                      </p>
                    </div>
                    <p className="shrink-0 text-xs font-extrabold tabular-nums text-[#20223A]">
                      {currency(item.amount)}
                    </p>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto rounded-2xl border border-[#E6E3DC] md:block">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="border-b border-[#E6E3DC] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Description</th>
                      <th className="px-4 py-3 text-right">Qty</th>
                      <th className="px-4 py-3 text-right">Rate</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#E6E3DC]/70">
                    {deliveryItems.map((item, index) => (
                      <tr key={item.id || item.deliveryId || index}>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                          {formatDate(item.deliveryDate ?? item.delivery_date)}
                        </td>
                        <td className="px-4 py-3 font-bold text-[#20223A]">
                          {item.description || "Water jar delivery"}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-700">
                          {Number(item.quantity) || 0}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-600">
                          {currency(item.rate)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-extrabold tabular-nums text-[#20223A]">
                          {currency(item.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#E6E3DC] bg-[#FAF9F5] px-4 py-8 text-center text-xs font-medium text-slate-500">
              Selected deliveries will appear here.
            </div>
          )}
        </div>

        {/* Lost-Jar Charges (Shown when applicable) */}
        {lostJarItems.length > 0 && (
          <div>
            <div className="mb-2 flex items-center gap-1.5">
              <Package size={15} className="text-amber-600" />
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#20223A]">
                Lost Jar Charges
              </h3>
            </div>

            <div className="divide-y divide-amber-200/70 overflow-hidden rounded-2xl border border-amber-200 bg-amber-50/40">
              {lostJarItems.map((item) => (
                <div
                  key={item.type}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-bold text-[#20223A]">{item.type}</span>
                    <span className="ml-2 text-slate-500">
                      ({item.quantity} × {currency(item.rate)})
                    </span>
                  </div>
                  <span className="font-extrabold tabular-nums text-amber-900">
                    {currency(item.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Amount Breakdown Summary */}
        <div className="flex justify-end">
          <div className="w-full max-w-md space-y-2 rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/80 p-3.5 text-xs sm:p-4 sm:text-sm">
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-600">Delivery Subtotal</span>
              <span className="font-bold tabular-nums text-[#20223A]">
                {currency(deliverySubtotal)}
              </span>
            </div>

            {lostCharges > 0 && (
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-600">Lost-Jar Charges</span>
                <span className="font-bold tabular-nums text-[#20223A]">
                  + {currency(lostCharges)}
                </span>
              </div>
            )}

            {extraCharges > 0 && (
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-600">Additional Charges</span>
                <span className="font-bold tabular-nums text-[#20223A]">
                  + {currency(extraCharges)}
                </span>
              </div>
            )}

            {discountAmount > 0 && (
              <div className="flex items-center justify-between gap-4 text-emerald-700">
                <span>Discount</span>
                <span className="font-bold tabular-nums">
                  − {currency(discountAmount)}
                </span>
              </div>
            )}

            <div className="mt-2 flex items-center justify-between gap-3 rounded-xl bg-[#20223A] px-3.5 py-3 text-white">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-200">
                Total Amount
              </span>
              <span className="text-lg font-extrabold tabular-nums text-emerald-400 sm:text-xl">
                {currency(finalTotal)}
              </span>
            </div>

            {paidAmount > 0 && (
              <>
                <div className="flex items-center justify-between gap-4 pt-1 text-emerald-700">
                  <span>Amount Paid</span>
                  <span className="font-bold tabular-nums">
                    {currency(paidAmount)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-[#E6E3DC] pt-2">
                  <span className="font-bold text-[#20223A]">Balance Due</span>
                  <span
                    className={`font-extrabold tabular-nums ${
                      balance > 0 ? "text-rose-600" : "text-emerald-700"
                    }`}
                  >
                    {currency(balance)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Notes */}
        {invoice.notes?.trim() && (
          <div className="rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] p-3.5">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Notes
            </p>
            <p className="mt-1 whitespace-pre-line text-xs leading-5 text-slate-600">
              {invoice.notes}
            </p>
          </div>
        )}

        <footer className="border-t border-[#E6E3DC] pt-3 text-center">
          <p className="text-[11px] font-medium text-slate-400">
            Thank you for choosing Amrit Jal.
          </p>
        </footer>
      </div>
    </section>
  );
}
