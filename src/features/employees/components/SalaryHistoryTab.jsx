import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Calendar,
  CheckCircle2,
  Plus,
  RotateCcw,
  Wallet,
  X,
  Loader2,
  Sparkles,
} from "lucide-react";

import { employeeService } from "../services/employeeService";
import { calculatePayroll, formatINR } from "../utils/payroll";
import { Empty, ErrorText, StatusPill, dateLabel } from "./shared";

function todayLocal() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const blank = () => ({
  transaction_date: todayLocal(),
  transaction_type: "salary_payment",
  amount: "",
  notes: "",
});

const TRANSACTION_TYPES = [
  {
    value: "salary_payment",
    label: "Salary Payment",
    short: "Salary",
    group: "payout",
    description: "Regular monthly salary payout",
  },
  {
    value: "salary_advance",
    label: "Salary Advance",
    short: "Advance",
    group: "deduction",
    description: "Advance paid before settlement",
  },
  {
    value: "bonus",
    label: "Bonus",
    short: "Bonus",
    group: "addition",
    description: "Extra incentive or performance bonus",
  },
  {
    value: "personal_expense",
    label: "Personal Expense",
    short: "Expense",
    group: "deduction",
    description: "Employee expense paid by business",
  },
  {
    value: "adjustment",
    label: "Adjustment",
    short: "Adjustment",
    group: "addition",
    description: "Salary correction or adjustment",
  },
];

const VIEW_TABS = [
  { id: "all", label: "All Entries" },
  { id: "payout", label: "Salary Paid" },
  { id: "deduction", label: "Advances & Exp." },
  { id: "addition", label: "Bonus & Adj." },
];

export default function SalaryHistoryTab({ employee, month }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [transactions, setTransactions] = useState([]);
  const [form, setForm] = useState(blank);
  const [activeGroup, setActiveGroup] = useState("all");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [mobileModalOpen, setMobileModalOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      setError("");
      const result = await employeeService.transactions(employee.id);
      setTransactions(result || []);
    } catch (e) {
      setError(e);
    }
  }, [employee.id]);

  useEffect(() => {
    load();
  }, [load]);

  const payroll = useMemo(
    () => calculatePayroll(employee, transactions, month),
    [employee, transactions, month]
  );

  const filteredTransactions = useMemo(() => {
    if (activeGroup === "all") return payroll.transactions;
    return payroll.transactions.filter((t) => {
      const meta = TRANSACTION_TYPES.find(
        (item) => item.value === t.transaction_type
      );
      return meta?.group === activeGroup;
    });
  }, [payroll.transactions, activeGroup]);

  function change(key, value) {
    setForm((old) => ({ ...old, [key]: value }));
  }

  function resetForm() {
    setForm(blank());
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const amount = Number(form.amount);

      if (!form.transaction_date) {
        throw new Error("Select a transaction date.");
      }
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error("Enter a valid amount greater than zero.");
      }
      if (!form.transaction_type) {
        throw new Error("Select a transaction category.");
      }

      await employeeService.addTransaction({
        employee_id: employee.id,
        transaction_date: form.transaction_date,
        transaction_type: form.transaction_type,
        amount,
        notes: form.notes.trim() || null,
      });

      resetForm();
      setSuccess("Salary entry recorded.");
      setMobileModalOpen(false);
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  const paidPercent =
    payroll.netPayable > 0
      ? Math.min(Math.round((payroll.paid / payroll.netPayable) * 100), 100)
      : 0;

  return (
    <div className="space-y-3.5 pb-24 lg:pb-6">
      <ErrorText error={error} />

      {success && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label={amritStaticT("Dismiss")}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* 2-COLUMN SPLIT WORKSPACE */}
      <div className="grid grid-cols-1 items-start gap-3.5 lg:grid-cols-[330px_1fr] lg:gap-4">
        {/* LEFT COLUMN: DARK SLATE PAYOUT CARD + STATEMENT */}
        <aside className="space-y-3">
          {/* Light Grey Balance Payable Card */}
          <section className="rounded-2xl border border-slate-200/90 bg-slate-100/90 p-4 text-slate-900 shadow-2xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Remaining Payable · {month}
                </p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums tracking-tight text-slate-900">
                  {formatINR(payroll.remainingPayable)}
                </p>
              </div>

              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-2xs ring-1 ring-slate-200/80">
                <Wallet size={16} />
              </span>
            </div>

            {/* Payout Progress Bar */}
            <div className="mt-3.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500">
                  {payroll.overpaid
                    ? `Overpaid by ${formatINR(payroll.overpaid)}`
                    : `Paid: ${formatINR(payroll.paid)}`}
                </span>
                <span className="font-bold tabular-nums text-indigo-600">
                  {paidPercent}%
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white ring-1 ring-inset ring-slate-200/70">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all"
                  style={{ width: `${paidPercent}%` }}
                />
              </div>
            </div>
          </section>


          {/* Compact Statement Breakdown Card */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
            <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Payroll Statement")}</h3>
              <span className="text-[11px] font-semibold text-slate-400">
                {month}
              </span>
            </div>

            <dl className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Base Fixed Salary</dt>
                <dd className="font-bold tabular-nums text-slate-900">
                  {formatINR(payroll.fixedSalary)}
                </dd>
              </div>

              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Bonus & Pos. Adj.</dt>
                <dd className="font-bold tabular-nums text-emerald-600">
                  +{formatINR(payroll.additions)}
                </dd>
              </div>

              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Advances & Expenses</dt>
                <dd className="font-bold tabular-nums text-rose-600">
                  -{formatINR(payroll.deductions)}
                </dd>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-[#faf8f5] px-2.5 py-2 font-bold">
                <dt className="text-slate-700">Net Payable</dt>
                <dd className="tabular-nums text-indigo-600">
                  {formatINR(payroll.netPayable)}
                </dd>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <dt className="text-slate-500">Total Paid Out</dt>
                <dd className="font-bold tabular-nums text-slate-900">
                  {formatINR(payroll.paid)}
                </dd>
              </div>
            </dl>
          </section>
        </aside>

        {/* RIGHT COLUMN: INLINE QUICK-ADD + TRANSACTION LEDGER */}
        <div className="min-w-0 space-y-3.5">
          {/* Desktop Inline Quick-Entry Strip */}
          <form
            onSubmit={submit}
            className="hidden rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs lg:block"
          >
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                Quick Record Entry
              </span>
              <span className="text-[11px] text-slate-400">
                Instant payroll ledger entry
              </span>
            </div>

            <div className="grid grid-cols-[1.2fr_1fr_0.9fr_1.3fr_auto] items-end gap-2">
              <label className="block">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Category")}</span>
                <select
                  value={form.transaction_type}
                  onChange={(e) => change("transaction_type", e.target.value)}
                  className="h-9 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
                >
                  {TRANSACTION_TYPES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Date")}</span>
                <input
                  type="date"
                  required
                  value={form.transaction_date}
                  onChange={(e) => change("transaction_date", e.target.value)}
                  className="h-9 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-2.5 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Amount (₹)")}</span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={form.amount}
                  onChange={(e) => change("amount", e.target.value)}
                  placeholder="0"
                  className="h-9 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-2.5 text-xs font-bold tabular-nums text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Notes")}</span>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => change("notes", e.target.value)}
                  placeholder={amritStaticT("Cash / UPI / remark")}
                  className="h-9 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-2.5 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                />
              </label>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Plus size={14} />
                )}
                <span>{amritStaticT("Add")}</span>
              </button>
            </div>
          </form>

          {/* Ledger Card */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-3 sm:px-4">
              <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {VIEW_TABS.map((tab) => {
                  const active = activeGroup === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveGroup(tab.id)}
                      className={`h-8 shrink-0 rounded-xl px-3 text-xs font-semibold transition ${active
                          ? "bg-indigo-600 text-white shadow-2xs"
                          : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <span className="text-[11px] font-semibold text-slate-400">
                {filteredTransactions.length}{" " + amritStaticT("entries")}</span>
            </div>

            {filteredTransactions.length ? (
              <>
                {/* Mobile Cards */}
                <ResponsiveOnly at="sm" wide={false}>{()=>(<div data-jv-motion-list="true" className="divide-y divide-slate-100 sm:hidden">
                  {filteredTransactions.map((t) => {
                    const meta = TRANSACTION_TYPES.find(
                      (item) => item.value === t.transaction_type
                    );
                    const isAddition = meta?.group === "addition";

                    return (
                      <article
                        key={t.id}
                        className="flex items-center gap-3 px-3.5 py-3"
                      >
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${isAddition
                              ? "bg-emerald-50 text-emerald-600"
                              : "bg-indigo-50 text-indigo-600"
                            }`}
                        >
                          {isAddition ? (
                            <ArrowDownLeft size={15} />
                          ) : (
                            <ArrowUpRight size={15} />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-slate-900">
                            {meta?.label ||
                              String(t.transaction_type || "Entry").replaceAll(
                                "_",
                                " "
                              )}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500">
                            {dateLabel(t.transaction_date)} ·{" "}
                            {t.notes || t.reference || "No remark"}
                          </p>
                        </div>

                        <p className="shrink-0 text-xs font-extrabold tabular-nums text-slate-900">
                          {formatINR(t.amount)}
                        </p>
                      </article>
                    );
                  })}
                </div>)}</ResponsiveOnly>

                {/* Desktop Table */}
                <ResponsiveOnly at="sm" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto sm:block">
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead className="border-b border-slate-100 bg-[#faf8f5]/80 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">{amritStaticT("Date")}</th>
                        <th className="px-4 py-3">{amritStaticT("Category")}</th>
                        <th className="px-4 py-3">{amritStaticT("Notes / Reference")}</th>
                        <th className="px-4 py-3 text-right">{amritStaticT("Amount")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredTransactions.map((t) => (
                        <tr
                          key={t.id}
                          className="transition hover:bg-[#faf8f5]/60"
                        >
                          <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-700">
                            <span className="inline-flex items-center gap-1.5">
                              <Calendar size={12} className="text-slate-400" />
                              {dateLabel(t.transaction_date)}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <StatusPill value={t.transaction_type} />
                          </td>
                          <td className="px-4 py-3 text-slate-500">
                            {t.notes || t.reference || "—"}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-extrabold tabular-nums text-slate-900">
                            {formatINR(t.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>)}</ResponsiveOnly>
              </>
            ) : (
              <div className="p-6">
                <Empty>No salary entries found for this filter.</Empty>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* MOBILE FLOATING BUTTON */}
      <button
        type="button"
        onClick={() => {
          setError("");
          setSuccess("");
          setMobileModalOpen(true);
        }}
        className="fixed bottom-20 right-4 z-40 inline-flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700 active:scale-95 lg:hidden"
      >
        <Plus size={16} />
        <span>Add Entry</span>
      </button>

      {/* MOBILE ADD TRANSACTION BOTTOM SHEET */}
      {mobileModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-[#161822]/55 p-0 backdrop-blur-[2px] lg:hidden"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busy) {
              setMobileModalOpen(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-salary-modal-title"
            className="max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-slate-200/80 bg-[#faf8f5] shadow-2xl"
          >
            <header className="flex items-center justify-between bg-[#161822] px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <Sparkles size={15} className="text-amber-400" />
                <h3
                  id="mobile-salary-modal-title"
                  className="text-xs font-bold uppercase tracking-wider"
                >{amritStaticT("Add Salary Entry")}</h3>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => setMobileModalOpen(false)}
                aria-label={amritStaticT("Close modal")}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-slate-300"
              >
                <X size={15} />
              </button>
            </header>

            <form onSubmit={submit} className="space-y-3.5 p-4">
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                <div className="flex flex-wrap gap-1.5">
                  {TRANSACTION_TYPES.map((item) => {
                    const active = form.transaction_type === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => change("transaction_type", item.value)}
                        className={`h-8 rounded-xl border px-2.5 text-xs font-semibold transition ${active
                            ? "border-indigo-600 bg-indigo-600 text-white"
                            : "border-slate-200 bg-[#faf8f5]/70 text-slate-700"
                          }`}
                      >
                        {item.short}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Date *
                    </span>
                    <input
                      type="date"
                      required
                      value={form.transaction_date}
                      onChange={(e) =>
                        change("transaction_date", e.target.value)
                      }
                      className="h-10 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Amount (₹) *")}</span>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={form.amount}
                      onChange={(e) => change("amount", e.target.value)}
                      placeholder="0"
                      className="h-10 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-3 text-xs font-bold text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Notes (Optional)")}</span>
                  <input
                    type="text"
                    value={form.notes}
                    onChange={(e) => change("notes", e.target.value)}
                    placeholder={amritStaticT("Cash / UPI / remark")}
                    className="h-10 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </label>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={resetForm}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
                >
                  <RotateCcw size={14} />
                  <span>{amritStaticT("Reset")}</span>
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 text-xs font-semibold text-white shadow-sm"
                >
                  {busy ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Banknote size={14} />
                  )}
                  <span>{busy ? amritStaticT("Saving...") : amritStaticT("Save Entry")}</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
