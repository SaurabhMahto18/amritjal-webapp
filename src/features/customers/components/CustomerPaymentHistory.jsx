import {
  Wallet,
  CalendarDays,
  IndianRupee,
  CreditCard,
  ReceiptText,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

function getAmount(payment) {
  return (
    Number(
      payment?.amount ??
        payment?.payment_amount ??
        payment?.paymentAmount ??
        0
    ) || 0
  );
}

function getPaymentDate(payment) {
  return (
    payment?.payment_date ??
    payment?.paymentDate ??
    payment?.date ??
    payment?.created_at ??
    payment?.createdAt ??
    ""
  );
}

function getMethod(payment) {
  return (
    payment?.payment_method ??
    payment?.paymentMethod ??
    payment?.method ??
    "Not specified"
  );
}

function getReference(payment) {
  return (
    payment?.reference_number ??
    payment?.referenceNumber ??
    payment?.transaction_id ??
    payment?.transactionId ??
    payment?.notes ??
    "—"
  );
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function SummaryCard({ title, value, icon: Icon, tone }) {
  const tones = {
    teal: "bg-teal-50 text-teal-700",
    blue: "bg-blue-50 text-blue-700",
    emerald: "bg-emerald-50 text-emerald-700",
  };

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-slate-500 sm:text-sm">{title}</p>
        <span
          className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${
            tones[tone] || tones.teal
          }`}
        >
          <Icon size={18} />
        </span>
      </div>
      <p className="mt-2 break-words text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
        {value}
      </p>
    </article>
  );
}

function LoadingState() {
  return (
    <div className="space-y-3 p-4 sm:p-5" aria-label="Loading payment records">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="flex animate-pulse items-center justify-between gap-4"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="size-10 shrink-0 rounded-xl bg-slate-100" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-3 w-32 max-w-full rounded bg-slate-100" />
              <div className="h-2.5 w-20 max-w-full rounded bg-slate-100" />
            </div>
          </div>
          <div className="h-4 w-20 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center px-5 py-10 text-center sm:py-12">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
        <Wallet size={26} />
      </div>
      <h3 className="mt-4 text-sm font-bold text-slate-900">
        No payment records
      </h3>
      <p className="mt-1 max-w-sm text-sm leading-6 text-slate-500">
        Payments recorded for this customer will appear here.
      </p>
    </div>
  );
}

export default function CustomerPaymentHistory({
  payments = [],
  loading = false,
  error = "",
  onRetry,
}) {
  const records = Array.isArray(payments) ? payments : [];

  const sortedPayments = [...records].sort((a, b) => {
    const dateA = new Date(getPaymentDate(a)).getTime() || 0;
    const dateB = new Date(getPaymentDate(b)).getTime() || 0;
    return dateB - dateA;
  });

  const totalReceived = records.reduce(
    (sum, payment) => sum + getAmount(payment),
    0
  );

  const paymentMethods = new Set(
    records
      .map((payment) => String(getMethod(payment)).trim().toLowerCase())
      .filter((method) => method && method !== "not specified")
  );

  return (
    <section className="space-y-4">
      <header className="flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <Wallet size={21} />
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-slate-900 sm:text-lg">
            Payment History
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Recorded payments for this customer
          </p>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Unable to load payment history</p>
            <p className="mt-1 break-words leading-5">{error}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                disabled={loading}
                className="mt-2 rounded-md font-semibold underline underline-offset-2 hover:text-rose-950 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Try again
              </button>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <SummaryCard
          title="Payment Entries"
          value={records.length}
          icon={ReceiptText}
          tone="teal"
        />
        <SummaryCard
          title="Total Received"
          value={currency(totalReceived)}
          icon={IndianRupee}
          tone="emerald"
        />
        <div className="col-span-2 sm:col-span-1">
          <SummaryCard
            title="Payment Methods"
            value={paymentMethods.size}
            icon={CreditCard}
            tone="blue"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Payment Register
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {records.length} recorded{" "}
              {records.length === 1 ? "payment" : "payments"}
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
            {currency(totalReceived)}
          </span>
        </div>

        {loading ? (
          <LoadingState />
        ) : error && records.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-slate-500">
            Payment records could not be displayed.
          </div>
        ) : records.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <div className="divide-y divide-slate-100 md:hidden">
              {sortedPayments.map((payment, index) => (
                <article
                  key={payment.id ?? `${getPaymentDate(payment)}-${index}`}
                  className="p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                        <Wallet size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">
                          {formatDate(getPaymentDate(payment))}
                        </p>
                        <p className="mt-1 break-words text-xs text-slate-500">
                          {getMethod(payment)}
                        </p>
                      </div>
                    </div>
                    <p className="shrink-0 text-sm font-bold text-emerald-700">
                      {currency(getAmount(payment))}
                    </p>
                  </div>
                  {getReference(payment) !== "—" && (
                    <p className="mt-3 break-words rounded-lg bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-500">
                      {getReference(payment)}
                    </p>
                  )}
                </article>
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[650px] text-left">
                <thead>
                  <tr className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5 font-semibold">Payment Date</th>
                    <th className="px-5 py-3.5 font-semibold">Method</th>
                    <th className="px-5 py-3.5 font-semibold">
                      Reference / Notes
                    </th>
                    <th className="px-5 py-3.5 text-right font-semibold">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedPayments.map((payment, index) => (
                    <tr
                      key={payment.id ?? `${getPaymentDate(payment)}-${index}`}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="whitespace-nowrap px-5 py-4 text-sm font-medium text-slate-700">
                        <span className="inline-flex items-center gap-2">
                          <CalendarDays
                            size={15}
                            className="text-slate-400"
                          />
                          {formatDate(getPaymentDate(payment))}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700">
                          <CreditCard size={14} />
                          {getMethod(payment)}
                        </span>
                      </td>
                      <td className="max-w-[280px] px-5 py-4 text-sm text-slate-500">
                        <span className="break-words">
                          {getReference(payment)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-bold text-emerald-700">
                        {currency(getAmount(payment))}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-200 bg-slate-50">
                    <td
                      colSpan={3}
                      className="px-5 py-4 text-sm font-bold text-slate-800"
                    >
                      Total recorded payments
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-bold text-emerald-700">
                      {currency(totalReceived)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-xs leading-5 text-blue-800">
        <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
        <p>
          Summary totals are calculated from the payment records passed into
          this component. They should be reconciled with the payment service
          before being used as accounting figures.
        </p>
      </div>
    </section>
  );
}
