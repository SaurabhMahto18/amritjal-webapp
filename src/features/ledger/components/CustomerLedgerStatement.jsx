import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useMemo } from "react";
import {
  CalendarDays,
  Download,
  FileText,
  MapPin,
  Phone,
  Printer,
  UserRound,
  Wallet,
  X,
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

export default function CustomerLedgerStatement({
  customer,
  transactions = [],
  fromDate = "",
  toDate = "",
  onClose,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const statement = useMemo(() => {
    const sorted = [...transactions].sort((a, b) => {
      const dateDifference = String(a.date || "").localeCompare(
        String(b.date || "")
      );
      if (dateDifference !== 0) return dateDifference;

      return String(a.createdAt || "").localeCompare(
        String(b.createdAt || "")
      );
    });

    const openingBalance = Number(customer?.openingBalance || 0);
    let runningBalance = openingBalance;
    let totalDebit = 0;
    let totalCredit = 0;

    const enriched = sorted.map((item) => {
      const debit = Number(item.debit || 0);
      const credit = Number(item.credit || 0);
      totalDebit += debit;
      totalCredit += credit;
      runningBalance += debit - credit;

      return {
        ...item,
        debit,
        credit,
        computedBalance:
          item.balance !== undefined && item.balance !== null
            ? Number(item.balance)
            : runningBalance,
      };
    });

    return {
      transactions: enriched,
      totalDebit,
      totalCredit,
      openingBalance,
      closingBalance: openingBalance + totalDebit - totalCredit,
    };
  }, [transactions, customer]);

  function handleExportCsv() {
    if (!customer) return;

    const headers = [
      "Date",
      "Description",
      "Reference",
      "Debit (INR)",
      "Credit (INR)",
      "Balance (INR)",
    ];

    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

    const rows = statement.transactions.map((tx) => [
      formatDate(tx.date),
      tx.description || tx.type || "",
      tx.reference || "",
      tx.debit || 0,
      tx.credit || 0,
      tx.computedBalance ?? 0,
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${String(customer.name || "customer")
      .toLowerCase()
      .replace(/\s+/g, "-")}-statement.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (!customer) {
    return (
      <div className="rounded-2xl border border-[#E6E3DC] bg-white p-8 text-center shadow-2xs">
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5]">
          <UserRound size={24} />
        </div>
        <h2 className="mt-3 text-sm font-extrabold text-[#20223A]">{amritStaticT("Select a customer")}</h2>
        <p className="mt-1 text-xs text-slate-500">
          Choose a customer account to generate their ledger statement.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3.5 text-[#20223A]">
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }

          #customer-ledger-statement,
          #customer-ledger-statement * {
            visibility: visible !important;
          }

          #customer-ledger-statement {
            position: absolute !important;
            inset: 0 auto auto 0 !important;
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            background: #ffffff !important;
            color: #000000 !important;
          }

          #customer-ledger-statement .no-print {
            display: none !important;
          }

          #customer-ledger-statement .print-only-table {
            display: block !important;
          }

          #customer-ledger-statement .mobile-statement-cards {
            display: none !important;
          }

          #customer-ledger-statement table {
            width: 100% !important;
            min-width: 0 !important;
            font-size: 9.5px !important;
          }

          #customer-ledger-statement th,
          #customer-ledger-statement td {
            padding: 5px 6px !important;
            border: 1px solid #cbd5e1 !important;
          }

          #customer-ledger-statement tr {
            break-inside: avoid;
          }

          @page {
            size: A4 portrait;
            margin: 10mm;
          }
        }
      `}</style>

      {/* ACTION BAR */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E6E3DC] bg-white px-3.5 py-2.5 shadow-2xs sm:px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8.5 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
            <FileText size={16} />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-[#20223A] sm:text-base">{amritStaticT("Customer Statement")}</h2>
            <p className="hidden text-[11px] text-slate-400 sm:block">
              Detailed account ledger & running balance
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!statement.transactions.length}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-white px-3 text-xs font-bold text-[#20223A] transition hover:bg-[#FAF9F5] disabled:opacity-45"
          >
            <Download size={14} />
            <span className="hidden sm:inline">CSV</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#4F46E5] px-3.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#4338CA]"
          >
            <Printer size={14} />
            <span>{amritStaticT("Print")}</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={amritStaticT("Close statement")}
              className="inline-flex size-9 items-center justify-center rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] text-slate-600 transition hover:bg-slate-100 hover:text-[#20223A]"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* PRINTABLE & RESPONSIVE STATEMENT SHEET */}
      <div
        id="customer-ledger-statement"
        className="space-y-4 rounded-2xl border border-[#E6E3DC] bg-white p-3.5 shadow-2xs sm:space-y-5 sm:p-6"
      >
        {/* EXECUTIVE HEADER */}
        <header className="flex flex-col gap-3 rounded-2xl bg-[#20223A] p-4 text-white sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-200">
              AMRIT JAL · ACCOUNT STATEMENT
            </p>
            <h1 className="mt-1 text-lg font-extrabold tracking-tight sm:text-2xl">
              {customer.name}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
              {customer.code && <span>{amritStaticT("ID:") + " "}{customer.code}</span>}
              {customer.phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone size={11} />
                  {customer.phone}
                </span>
              )}
              {customer.address && (
                <span className="inline-flex items-center gap-1">
                  <MapPin size={11} />
                  {customer.address}
                </span>
              )}
            </div>
          </div>

          <div className="border-t border-white/15 pt-2.5 text-left sm:border-0 sm:pt-0 sm:text-right">
            <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-indigo-200">
              <CalendarDays size={11} />
              <span>Statement Period</span>
            </p>
            <p className="mt-0.5 text-xs font-extrabold text-white sm:text-sm">
              {fromDate ? formatDate(fromDate) : "Beginning"} –{" "}
              {toDate ? formatDate(toDate) : "Present"}
            </p>
            <p className="mt-0.5 text-[10px] text-slate-400">
              Generated: {formatDate(new Date().toISOString())}
            </p>
          </div>
        </header>

        {/* COMPACT 4-METRIC SUMMARY GRID */}
        <section className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          <SummaryBox
            label="Opening Balance"
            value={currency(statement.openingBalance)}
          />
          <SummaryBox
            label="Total Debit"
            value={currency(statement.totalDebit)}
            tone="amber"
          />
          <SummaryBox
            label="Total Credit"
            value={currency(statement.totalCredit)}
            tone="emerald"
          />
          <SummaryBox
            label="Closing Balance"
            value={currency(statement.closingBalance)}
            highlighted
          />
        </section>

        {/* TRANSACTION ACTIVITY */}
        <section>
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#20223A] sm:text-sm">
              <Wallet size={16} className="text-[#4F46E5]" />
              <span>Transaction Activity</span>
            </h3>
            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-[#4F46E5]">
              {statement.transactions.length}{" " + amritStaticT("entries")}</span>
          </div>

          {/* MOBILE COMPACT CARDS */}
          <div className="mobile-statement-cards space-y-2 md:hidden">
            {statement.transactions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E6E3DC] bg-[#FAF9F5] py-8 text-center text-xs text-slate-500">
                No transactions available for this statement.
              </div>
            ) : (
              statement.transactions.map((tx) => (
                <article
                  key={tx.id}
                  className="rounded-xl border border-[#E6E3DC] bg-[#FAF9F5]/65 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-[#20223A]">
                        {tx.description || tx.type || "Entry"}
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        {formatDate(tx.date)}
                        {tx.reference ? ` · ${tx.reference}` : ""}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      {tx.debit > 0 && (
                        <p className="text-xs font-extrabold tabular-nums text-rose-600">
                          +{currency(tx.debit)}
                        </p>
                      )}
                      {tx.credit > 0 && (
                        <p className="text-xs font-extrabold tabular-nums text-emerald-700">
                          −{currency(tx.credit)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-between border-t border-[#E6E3DC]/70 pt-1.5 text-[11px]">
                    <span className="text-slate-500">{amritStaticT("Running Balance")}</span>
                    <strong className="tabular-nums text-[#20223A]">
                      {currency(tx.computedBalance)}
                    </strong>
                  </div>
                </article>
              ))
            )}
          </div>

          {/* DESKTOP & PRINT TABLE */}
          <div className="print-only-table hidden overflow-x-auto rounded-2xl border border-[#E6E3DC] md:block">
            <table className="w-full min-w-[760px] text-left text-xs sm:text-sm">
              <thead className="border-b border-[#E6E3DC] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3.5 py-3">{amritStaticT("Date")}</th>
                  <th className="px-3.5 py-3">{amritStaticT("Description")}</th>
                  <th className="px-3.5 py-3">{amritStaticT("Reference")}</th>
                  <th className="px-3.5 py-3 text-right">{amritStaticT("Debit")}</th>
                  <th className="px-3.5 py-3 text-right">{amritStaticT("Credit")}</th>
                  <th className="px-3.5 py-3 text-right">{amritStaticT("Balance")}</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E6E3DC]/70">
                {statement.transactions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      No transactions available for this statement.
                    </td>
                  </tr>
                ) : (
                  statement.transactions.map((transaction) => (
                    <tr
                      key={transaction.id}
                      className="transition hover:bg-[#FAF9F5]/70"
                    >
                      <td className="whitespace-nowrap px-3.5 py-3 text-slate-500">
                        {formatDate(transaction.date)}
                      </td>

                      <td className="px-3.5 py-3 font-bold text-[#20223A]">
                        {transaction.description || transaction.type}
                      </td>

                      <td className="break-all px-3.5 py-3 text-xs text-slate-400">
                        {transaction.reference || "—"}
                      </td>

                      <td className="whitespace-nowrap px-3.5 py-3 text-right font-semibold tabular-nums text-rose-600">
                        {transaction.debit > 0
                          ? currency(transaction.debit)
                          : "—"}
                      </td>

                      <td className="whitespace-nowrap px-3.5 py-3 text-right font-semibold tabular-nums text-emerald-700">
                        {transaction.credit > 0
                          ? currency(transaction.credit)
                          : "—"}
                      </td>

                      <td className="whitespace-nowrap px-3.5 py-3 text-right font-extrabold tabular-nums text-[#20223A]">
                        {currency(transaction.computedBalance)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>

              <tfoot className="border-t-2 border-[#E6E3DC] bg-[#FAF9F5]">
                <tr className="font-extrabold">
                  <td
                    colSpan={3}
                    className="px-3.5 py-3 text-right text-[#20223A]"
                  >{amritStaticT("Total")}</td>
                  <td className="whitespace-nowrap px-3.5 py-3 text-right tabular-nums text-rose-600">
                    {currency(statement.totalDebit)}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3 text-right tabular-nums text-emerald-700">
                    {currency(statement.totalCredit)}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3 text-right tabular-nums text-[#20223A]">
                    {currency(statement.closingBalance)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <footer className="border-t border-[#E6E3DC] pt-3 text-center text-[11px] text-slate-400">
          This statement reflects the recorded account transactions. Contact
          Amrit Jal if any entry requires clarification.
        </footer>
      </div>
    </div>
  );
}

function SummaryBox({ label, value, tone = "default", highlighted = false }) {
  const valueColors = {
    default: "text-[#20223A]",
    amber: "text-rose-600",
    emerald: "text-emerald-700",
  };

  return (
    <div
      className={`rounded-xl border p-3 sm:p-3.5 ${
        highlighted
          ? "border-[#20223A] bg-[#20223A] text-white"
          : "border-[#E6E3DC] bg-[#FAF9F5]/70"
      }`}
    >
      <p
        className={`text-[10px] font-bold uppercase tracking-wider ${
          highlighted ? "text-indigo-200" : "text-slate-500"
        }`}
      >
        {label}
      </p>
      <p
        className={`mt-1 break-words text-sm font-extrabold tabular-nums sm:text-base ${
          highlighted ? "text-amber-400" : valueColors[tone]
        }`}
      >
        {value}
      </p>
    </div>
  );
}
