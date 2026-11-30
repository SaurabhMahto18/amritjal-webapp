
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Banknote,
  Plus,
  Wallet,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";

import { employeeService } from "../services/employeeService";
import { calculatePayroll, formatINR } from "../utils/payroll";

import {
  Empty,
  ErrorText,
  LoadingButton,
  StatusPill,
  dateLabel,
} from "./shared";

// Local date helper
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

const transactionTypes = [
  {
    value: "salary_payment",
    label: "Salary Payment",
    description: "Regular monthly salary payment",
  },
  {
    value: "salary_advance",
    label: "Salary Advance",
    description: "Advance paid before salary settlement",
  },
  {
    value: "bonus",
    label: "Bonus",
    description: "Extra incentive or bonus",
  },
  {
    value: "personal_expense",
    label: "Personal Expense",
    description: "Employee expense paid by business",
  },
  {
    value: "adjustment",
    label: "Adjustment",
    description: "Salary correction or adjustment",
  },
];

function InputField({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  min,
  step,
  placeholder,
}) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}

      <input
        type={type}
        value={value}
        required={required}
        min={min}
        step={step}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
      />
    </label>
  );
}

function SummaryItem({ label, value, emphasis = false }) {
  return (
    <div
      className={`rounded-xl p-3 ${
        emphasis ? "border border-cyan-100 bg-cyan-50" : "bg-slate-50"
      }`}
    >
      <p className="text-xs text-slate-500">{label}</p>

      <p className="mt-1 font-semibold tabular-nums text-slate-900">
        {formatINR(value)}
      </p>
    </div>
  );
}

export default function SalaryHistoryTab({ employee, month }) {
  const [transactions, setTransactions] = useState([]);
  const [form, setForm] = useState(blank);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Salary entry is opened from the floating action button.
  const [formOpen, setFormOpen] = useState(false);
  const [payrollBreakdownOpen, setPayrollBreakdownOpen] = useState(false);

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

  const selectedType = transactionTypes.find(
    (item) => item.value === form.transaction_type
  );

  function change(key, value) {
    setForm((old) => ({
      ...old,
      [key]: value,
    }));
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

      setSuccess("Salary transaction saved successfully.");
      setFormOpen(false);

      await load();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 pb-24 sm:space-y-5 sm:pb-4">
      {/* PAYROLL OVERVIEW */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-slate-900 px-3 py-2.5 text-white sm:px-4 sm:py-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-300">
                Balance payable · {month}
              </p>
              <p className="mt-0.5 text-xl font-bold leading-6 tracking-tight sm:text-2xl">
                {formatINR(payroll.remainingPayable)}
              </p>
              <p className="mt-0.5 text-[10px] text-slate-300">
                {payroll.overpaid
                  ? `Overpaid by ${formatINR(payroll.overpaid)}`
                  : `${formatINR(payroll.paid)} paid so far`}
              </p>
            </div>
            <div className="rounded-lg bg-white/10 p-2 text-cyan-200">
              <Wallet size={18} />
            </div>
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-white/10 pt-2.5">
            <div>
              <p className="text-[9px] leading-3 text-slate-300">Fixed salary</p>
              <p className="mt-0.5 text-xs font-semibold leading-4">{formatINR(payroll.fixedSalary)}</p>
            </div>
            <div>
              <p className="text-[9px] leading-3 text-slate-300">Additions</p>
              <p className="mt-0.5 text-xs font-semibold leading-4 text-emerald-300">{formatINR(payroll.additions)}</p>
            </div>
            <div className="min-w-0">
              <p className="text-[9px] leading-3 text-slate-300">Deductions</p>
              <p className="mt-0.5 text-xs font-semibold leading-4 text-rose-300">{formatINR(payroll.deductions)}</p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPayrollBreakdownOpen((value) => !value)}
          aria-expanded={payrollBreakdownOpen}
          className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
        >
          <span>Payroll breakdown</span>
          <span className="flex items-center gap-2 text-slate-500">
            {payrollBreakdownOpen ? "Hide details" : "View details"}
            <span className={`transition-transform ${payrollBreakdownOpen ? "rotate-180" : ""}`}>⌄</span>
          </span>
        </button>

        {payrollBreakdownOpen && (
          <div className="grid grid-cols-2 gap-2 border-t border-slate-100 bg-slate-50/70 p-3 sm:grid-cols-4">
            <SummaryItem label="Bonus" value={payroll.bonus} />
            <SummaryItem label="Positive adjustments" value={payroll.posAdj} />
            <SummaryItem label="Personal expenses" value={payroll.personalExpenses} />
            <SummaryItem label="Salary advances" value={payroll.salaryAdvances} />
            <SummaryItem label="Negative adjustments" value={payroll.negAdj} />
            <SummaryItem label="Net payable" value={payroll.netPayable} emphasis />
            <SummaryItem label="Paid" value={payroll.paid} />
            <SummaryItem label="Remaining" value={payroll.remainingPayable} emphasis />
          </div>
        )}
      </section>

      <ErrorText error={error} />

      {success && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 size={16} />
          {success}
        </div>
      )}

      {/* SALARY TRANSACTION HISTORY */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Salary activity</h3>
            <p className="mt-0.5 text-[10px] text-slate-500">{month} · {payroll.transactions.length} transactions</p>
          </div>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
            {formatINR(payroll.paid)} paid
          </span>
        </div>

        {payroll.transactions.length ? (
          <>
            {/* Mobile transaction cards */}
            <div className="divide-y divide-slate-100 sm:hidden">
              {payroll.transactions.map((t) => {
                const type = transactionTypes.find((item) => item.value === t.transaction_type);
                return (
                  <article key={t.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
                      <Banknote size={17} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-800">{type?.label || String(t.transaction_type || "Transaction").replaceAll("_", " ")}</p>
                      <p className="mt-0.5 truncate text-[10px] text-slate-500">
                        {dateLabel(t.transaction_date)} · {t.notes || t.reference || "No reference"}
                      </p>
                    </div>
                    <p className="shrink-0 text-xs font-bold tabular-nums text-slate-900">{formatINR(t.amount)}</p>
                  </article>
                );
              })}
            </div>

            {/* Desktop transaction table */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-[10px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Transaction type</th>
                    <th className="px-4 py-3 font-semibold">Reference / notes</th>
                    <th className="px-4 py-3 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payroll.transactions.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{dateLabel(t.transaction_date)}</td>
                      <td className="px-4 py-3"><StatusPill value={t.transaction_type} /></td>
                      <td className="px-4 py-3 text-slate-500">{t.notes || t.reference || "—"}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">{formatINR(t.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <Empty>No salary transactions recorded for this month.</Empty>
        )}
      </section>

      {/* FLOATING ADD TRANSACTION ACTION */}
      <button
        type="button"
        onClick={() => {
          setError("");
          setSuccess("");
          setFormOpen(true);
        }}
        className="fixed bottom-20 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-cyan-700 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-900/20 transition hover:bg-cyan-800 active:scale-95 sm:bottom-6 sm:right-7"
      >
        <Plus size={18} />
        Add transaction
      </button>

      {/* ADD TRANSACTION MODAL */}
      {formOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busy) setFormOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="salary-entry-title"
            className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:max-w-xl sm:rounded-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3.5">
              <div>
                <h3 id="salary-entry-title" className="text-sm font-bold text-slate-900">Add salary transaction</h3>
                <p className="mt-0.5 text-[10px] text-slate-500">Payment, advance, bonus or adjustment</p>
              </div>
              <button type="button" disabled={busy} onClick={() => setFormOpen(false)} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 disabled:opacity-50">
                Close
              </button>
            </div>

            <form onSubmit={submit} className="space-y-4 p-4">
              <label className="block text-xs font-semibold text-slate-700">
                Transaction type
                <select
                  required
                  value={form.transaction_type}
                  onChange={(event) => change("transaction_type", event.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-normal outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
                >
                  {transactionTypes.map((item) => (
                    <option key={item.value} value={item.value}>{item.label}</option>
                  ))}
                </select>
              </label>

              {selectedType && (
                <p className="rounded-xl bg-slate-50 px-3 py-2.5 text-[11px] text-slate-600">
                  {selectedType.description}
                </p>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <InputField
                  label="Transaction date"
                  type="date"
                  value={form.transaction_date}
                  onChange={(value) => change("transaction_date", value)}
                  required
                />
                <InputField
                  label="Amount (₹)"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={form.amount}
                  onChange={(value) => change("amount", value)}
                  placeholder="Enter amount"
                />
              </div>

              <InputField
                label="Payment reference / notes (optional)"
                value={form.notes}
                onChange={(value) => change("notes", value)}
                placeholder="Cash / UPI / reason"
              />

              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={busy}
                  onClick={resetForm}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <RotateCcw size={15} />
                  Reset
                </button>
                <LoadingButton busy={busy}>
                  <Plus size={16} />
                  Save transaction
                </LoadingButton>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
