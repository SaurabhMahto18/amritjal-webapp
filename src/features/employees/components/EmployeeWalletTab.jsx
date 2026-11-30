import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Plus,
  CalendarDays,
  CheckCircle2,
  RotateCcw,
  Search,
  X,
  History,
} from "lucide-react";

import { employeeService } from "../services/employeeService";
import { Empty, ErrorText, LoadingButton, dateLabel, money, useFilter } from "./shared";

function todayLocal() {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

const blank = () => ({
  transaction_date: todayLocal(),
  direction: "credit",
  amount: "",
  payment_method: "cash",
  description: "",
});

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100";

function Field({ label, children }) {
  return (
    <label className="block text-xs font-semibold text-slate-600">
      {label}
      {children}
    </label>
  );
}

export default function EmployeeWalletTab({ employee, month }) {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    try {
      setError("");
      const result = await employeeService.walletTransactions(employee.id);
      setRows(result || []);
    } catch (e) {
      setError(e);
    }
  }, [employee.id]);

  useEffect(() => {
    load();
  }, [load]);

  const monthRows = useMemo(
    () => rows.filter((r) => String(r.transaction_date || "").slice(0, 7) === month),
    [rows, month]
  );

  const balance = useMemo(
    () => rows.reduce((sum, r) => {
      const amount = Number(r.amount || 0);
      return sum + (r.direction === "credit" ? amount : -amount);
    }, 0),
    [rows]
  );

  const monthCredit = useMemo(
    () => monthRows.filter((r) => r.direction === "credit")
      .reduce((sum, r) => sum + Number(r.amount || 0), 0),
    [monthRows]
  );

  const monthDebit = useMemo(
    () => monthRows.filter((r) => r.direction === "debit")
      .reduce((sum, r) => sum + Number(r.amount || 0), 0),
    [monthRows]
  );

  const ledgerRows = useMemo(() => {
    const sorted = [...rows].sort((a, b) => {
      const dateCompare = String(a.transaction_date || "").localeCompare(String(b.transaction_date || ""));
      if (dateCompare !== 0) return dateCompare;
      return String(a.created_at || "").localeCompare(String(b.created_at || ""));
    });

    let runningBalance = 0;
    return sorted.map((r) => {
      const amount = Number(r.amount || 0);
      runningBalance += r.direction === "credit" ? amount : -amount;
      return { ...r, running_balance: runningBalance };
    }).reverse();
  }, [rows]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return ledgerRows;
    return ledgerRows.filter((r) =>
      [r.direction, r.description, r.transaction_date, r.payment_method, r.amount]
        .some((value) => String(value ?? "").toLowerCase().includes(term))
    );
  }, [ledgerRows, query]);

  function change(key, value) {
    setForm((old) => ({ ...old, [key]: value }));
  }

  function openModal(direction = "credit") {
    setForm({ ...blank(), direction });
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function closeModal() {
    if (busy) return;
    setModalOpen(false);
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const amount = Number(form.amount);
      if (!form.transaction_date) throw new Error("Select a wallet transaction date.");
      if (!Number.isFinite(amount) || amount <= 0) throw new Error("Enter an amount greater than zero.");
      if (!["credit", "debit"].includes(form.direction)) throw new Error("Select a valid wallet entry type.");
      if (!form.payment_method) throw new Error("Select a payment method.");

      await employeeService.addWalletTransaction({
        employee_id: employee.id,
        transaction_date: form.transaction_date,
        direction: form.direction,
        amount,
        payment_method: form.payment_method,
        description: form.description.trim() || null,
      });

      setForm(blank());
      setSuccess("Wallet entry saved successfully.");
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  const isCredit = form.direction === "credit";

  return (
    <div className="space-y-4 pb-24 sm:space-y-5">
      <ErrorText error={error} />
      {success && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-700">
          <CheckCircle2 size={16} /> {success}
        </div>
      )}

      {/* WALLET BALANCE HERO */}
      <section className="relative overflow-hidden rounded-2xl bg-[#102C46] p-4 text-white shadow-sm sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full border-[22px] border-white/5" />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-300">Available wallet balance</p>
            <p className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{money(balance)}</p>
            <p className="mt-2 text-[11px] text-slate-300">Lifetime balance · {rows.length} transactions</p>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-cyan-200">
            <Wallet size={23} />
          </div>
        </div>
      </section>

      {/* MONTH MOVEMENT */}
      <section className="grid grid-cols-2 gap-2.5">
        <article className="rounded-xl border border-emerald-100 bg-white p-3 shadow-sm">
          <div className="flex items-center gap-1.5 text-emerald-700">
            <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-50"><ArrowDownLeft size={15} /></span>
            <span className="text-[10px] font-bold uppercase tracking-wide">Money added</span>
          </div>
          <p className="mt-2 text-lg font-bold text-slate-900">{money(monthCredit)}</p>
          <p className="mt-0.5 text-[10px] text-slate-400">This month</p>
        </article>
        <article className="rounded-xl border border-rose-100 bg-white p-3 shadow-sm">
          <div className="flex items-center gap-1.5 text-rose-700">
            <span className="flex size-7 items-center justify-center rounded-lg bg-rose-50"><ArrowUpRight size={15} /></span>
            <span className="text-[10px] font-bold uppercase tracking-wide">Money deducted</span>
          </div>
          <p className="mt-2 text-lg font-bold text-slate-900">{money(monthDebit)}</p>
          <p className="mt-0.5 text-[10px] text-slate-400">This month</p>
        </article>
      </section>

      {/* TRANSACTION HISTORY */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <History size={17} className="text-cyan-700" /> Transactions
              </h3>
              <p className="mt-0.5 text-[10px] text-slate-500">Latest wallet activity</p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">{filtered.length} entries</span>
          </div>
          <div className="relative mt-3">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search transactions..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-cyan-600 focus:bg-white"
            />
          </div>
        </div>

        {filtered.length ? (
          <>
            {/* MOBILE TRANSACTION CARDS */}
            <div className="divide-y divide-slate-100 sm:hidden">
              {filtered.map((r) => {
                const credit = r.direction === "credit";
                return (
                  <article key={r.id} className="flex items-center gap-3 px-3.5 py-3">
                    <div className={`flex size-10 shrink-0 items-center justify-center rounded-full ${credit ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
                      {credit ? <ArrowDownLeft size={19} /> : <ArrowUpRight size={19} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-800">{r.description || (credit ? "Wallet credit" : "Wallet debit")}</p>
                      <p className="mt-1 text-[10px] capitalize text-slate-400">{dateLabel(r.transaction_date)} · {(r.payment_method || "cash").replaceAll("_", " ")}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className={`text-sm font-bold tabular-nums ${credit ? "text-emerald-700" : "text-rose-700"}`}>{credit ? "+" : "−"}{money(r.amount)}</p>
                      <p className="mt-1 text-[10px] text-slate-400">Bal. {money(r.running_balance)}</p>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* DESKTOP LEDGER */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((r) => {
                    const credit = r.direction === "credit";
                    return (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">{dateLabel(r.transaction_date)}</td>
                        <td className="px-4 py-3 text-xs font-semibold">{credit ? "Credit" : "Debit"}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">{r.description || "—"}</td>
                        <td className="px-4 py-3 text-xs capitalize text-slate-500">{(r.payment_method || "cash").replaceAll("_", " ")}</td>
                        <td className={`px-4 py-3 text-right text-xs font-bold ${credit ? "text-emerald-700" : "text-rose-700"}`}>{credit ? "+" : "−"}{money(r.amount)}</td>
                        <td className="px-4 py-3 text-right text-xs font-semibold text-slate-800">{money(r.running_balance)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="p-5">
            <Empty>{query ? "No matching wallet transactions." : "No wallet entries found."}</Empty>
          </div>
        )}
      </section>

      {/* FLOATING ADD ACTION */}
      <button
        type="button"
        onClick={() => openModal("credit")}
        className="fixed bottom-20 right-4 z-30 inline-flex items-center gap-2 rounded-full bg-cyan-700 px-4 py-3 text-xs font-bold text-white shadow-lg shadow-cyan-900/20 transition hover:bg-cyan-800 sm:bottom-6 sm:right-8"
      >
        <Plus size={18} /> Add Entry
      </button>

      {/* ADD ENTRY MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:max-w-lg sm:rounded-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Add wallet entry</h3>
                <p className="mt-0.5 text-[10px] text-slate-500">Record money movement for this employee</p>
              </div>
              <button type="button" onClick={closeModal} disabled={busy} aria-label="Close" className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50">
                <X size={17} />
              </button>
            </div>

            <form onSubmit={submit} className="space-y-4 p-4">
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                <button type="button" onClick={() => change("direction", "credit")} className={`flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-xs font-bold transition ${isCredit ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500"}`}>
                  <ArrowDownLeft size={16} /> Credit
                </button>
                <button type="button" onClick={() => change("direction", "debit")} className={`flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-xs font-bold transition ${!isCredit ? "bg-white text-rose-700 shadow-sm" : "text-slate-500"}`}>
                  <ArrowUpRight size={16} /> Debit
                </button>
              </div>

              <div className={`rounded-xl p-3 ${isCredit ? "bg-emerald-50" : "bg-rose-50"}`}>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{isCredit ? "Adding to wallet" : "Deducting from wallet"}</p>
                <p className={`mt-1 text-2xl font-bold ${isCredit ? "text-emerald-700" : "text-rose-700"}`}>{form.amount ? money(Number(form.amount)) : "₹0.00"}</p>
              </div>

              <Field label="Amount (₹)">
                <input autoFocus type="number" min="0.01" step="0.01" required value={form.amount} onChange={(e) => change("amount", e.target.value)} placeholder="Enter amount" className={inputClass} />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Transaction date">
                  <input type="date" required value={form.transaction_date} onChange={(e) => change("transaction_date", e.target.value)} className={inputClass} />
                </Field>
                <Field label="Payment method">
                  <select required value={form.payment_method} onChange={(e) => change("payment_method", e.target.value)} className={inputClass}>
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="bank_transfer">Bank transfer</option>
                    <option value="other">Other</option>
                  </select>
                </Field>
              </div>

              <Field label="Description (optional)">
                <input value={form.description} onChange={(e) => change("description", e.target.value)} placeholder="e.g. Advance, fuel, incentive..." className={inputClass} />
              </Field>

              <div className="flex gap-2 border-t border-slate-100 pt-3">
                <button type="button" onClick={() => setForm(blank())} disabled={busy} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">
                  <RotateCcw size={15} /> Reset
                </button>
                <LoadingButton busy={busy}>
                  <CheckCircle2 size={16} /> Save {isCredit ? "Credit" : "Debit"}
                </LoadingButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
