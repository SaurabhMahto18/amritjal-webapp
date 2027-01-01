import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Plus,
  CheckCircle2,
  RotateCcw,
  Search,
  X,
  Loader2,
  Sparkles,
} from "lucide-react";

import { employeeService } from "../services/employeeService";
import { Empty, ErrorText, dateLabel, money } from "./shared";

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

const FILTER_TABS = [
  { id: "all", label: "All Entries" },
  { id: "credit", label: "Credits (+)" },
  { id: "debit", label: "Debits (−)" },
];

const inputClass =
  "mt-1 h-10 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 sm:text-sm";

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
        {label}
      </span>
      {children}
    </label>
  );
}

export default function EmployeeWalletTab({ employee, month }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(blank);
  const [directionFilter, setDirectionFilter] = useState("all");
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
    () =>
      rows.filter(
        (r) => String(r.transaction_date || "").slice(0, 7) === month
      ),
    [rows, month]
  );

  const balance = useMemo(
    () =>
      rows.reduce((sum, r) => {
        const amount = Number(r.amount || 0);
        return sum + (r.direction === "credit" ? amount : -amount);
      }, 0),
    [rows]
  );

  const monthCredit = useMemo(
    () =>
      monthRows
        .filter((r) => r.direction === "credit")
        .reduce((sum, r) => sum + Number(r.amount || 0), 0),
    [monthRows]
  );

  const monthDebit = useMemo(
    () =>
      monthRows
        .filter((r) => r.direction === "debit")
        .reduce((sum, r) => sum + Number(r.amount || 0), 0),
    [monthRows]
  );

  const monthNet = monthCredit - monthDebit;

  const ledgerRows = useMemo(() => {
    const sorted = [...rows].sort((a, b) => {
      const dateCompare = String(a.transaction_date || "").localeCompare(
        String(b.transaction_date || "")
      );
      if (dateCompare !== 0) return dateCompare;
      return String(a.created_at || "").localeCompare(
        String(b.created_at || "")
      );
    });

    let runningBalance = 0;
    return sorted
      .map((r) => {
        const amount = Number(r.amount || 0);
        runningBalance += r.direction === "credit" ? amount : -amount;
        return { ...r, running_balance: runningBalance };
      })
      .reverse();
  }, [rows]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();

    return ledgerRows.filter((r) => {
      if (directionFilter !== "all" && r.direction !== directionFilter) {
        return false;
      }

      if (!term) return true;

      return [
        r.direction,
        r.description,
        r.transaction_date,
        r.payment_method,
        r.amount,
      ].some((value) => String(value ?? "").toLowerCase().includes(term));
    });
  }, [ledgerRows, directionFilter, query]);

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
      if (!form.transaction_date) {
        throw new Error("Select a wallet transaction date.");
      }
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error("Enter an amount greater than zero.");
      }
      if (!["credit", "debit"].includes(form.direction)) {
        throw new Error("Select a valid wallet entry type.");
      }
      if (!form.payment_method) {
        throw new Error("Select a payment method.");
      }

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
            className="text-emerald-600 hover:text-emerald-800"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* 2-COLUMN SPLIT WORKSPACE (MATCHING SALARY & ATTENDANCE LAYOUT) */}
      <div className="grid grid-cols-1 items-start gap-3.5 lg:grid-cols-[330px_1fr] lg:gap-4">
        {/* LEFT COLUMN: LIGHT GREY WALLET HERO + MONTHLY STATEMENT */}
        <aside className="space-y-3">
          {/* Light Grey Balance Hero Card */}
          <section className="rounded-2xl border border-slate-200/90 bg-slate-100/90 p-4 text-slate-900 shadow-2xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Available Wallet Balance
                </p>
                <p
                  className={`mt-1 text-2xl font-extrabold tabular-nums tracking-tight ${
                    balance < 0 ? "text-rose-600" : "text-slate-900"
                  }`}
                >
                  {money(balance)}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Lifetime balance · {rows.length}{" "}
                  {rows.length === 1 ? amritStaticT("entry") : amritStaticT("entries")}
                </p>
              </div>

              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-2xs ring-1 ring-slate-200/80">
                <Wallet size={16} />
              </span>
            </div>

            {/* Quick Credit / Debit Buttons */}
            <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-slate-200/80 pt-3">
              <button
                type="button"
                onClick={() => openModal("credit")}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
              >
                <ArrowDownLeft size={14} />
                <span>Add Credit</span>
              </button>

              <button
                type="button"
                onClick={() => openModal("debit")}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
              >
                <ArrowUpRight size={14} className="text-rose-600" />
                <span>Add Debit</span>
              </button>
            </div>
          </section>

          {/* Compact Monthly Movement Statement */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
            <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Monthly Movement")}</h3>
              <span className="text-[11px] font-semibold text-slate-400">
                {month}
              </span>
            </div>

            <dl className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-1.5 text-slate-500">
                  <ArrowDownLeft size={13} className="text-emerald-500" />
                  <span>Money Added</span>
                </dt>
                <dd className="font-bold tabular-nums text-emerald-600">
                  +{money(monthCredit)}
                </dd>
              </div>

              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-1.5 text-slate-500">
                  <ArrowUpRight size={13} className="text-rose-500" />
                  <span>Money Deducted</span>
                </dt>
                <dd className="font-bold tabular-nums text-rose-600">
                  −{money(monthDebit)}
                </dd>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-[#faf8f5] px-2.5 py-2 font-bold">
                <dt className="text-slate-700">Net Month Change</dt>
                <dd
                  className={`tabular-nums ${
                    monthNet < 0 ? "text-rose-600" : "text-indigo-600"
                  }`}
                >
                  {monthNet >= 0 ? "+" : "−"}
                  {money(Math.abs(monthNet))}
                </dd>
              </div>
            </dl>
          </section>
        </aside>

        {/* RIGHT COLUMN: WALLET TRANSACTION LEDGER */}
        <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
          {/* Filter Tabs + Search Bar */}
          <div className="flex flex-col gap-2.5 border-b border-slate-100 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {FILTER_TABS.map((tab) => {
                const active = directionFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDirectionFilter(tab.id)}
                    className={`h-8 shrink-0 rounded-xl px-3 text-xs font-semibold transition ${
                      active
                        ? "bg-indigo-600 text-white shadow-2xs"
                        : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative min-w-0 sm:w-56">
              <Search
                size={13}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={amritStaticT("Search wallet entries...")}
                aria-label={amritStaticT("Search wallet transactions")}
                className="h-8 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 pl-8 pr-7 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label={amritStaticT("Clear search")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {filtered.length ? (
            <>
              {/* MOBILE TRANSACTION CARDS */}
              <ResponsiveOnly at="sm" wide={false}>{()=>(<div data-jv-motion-list="true" className="divide-y divide-slate-100 sm:hidden">
                {filtered.map((r) => {
                  const credit = r.direction === "credit";
                  return (
                    <article
                      key={r.id}
                      className="flex items-center gap-3 px-3.5 py-3"
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          credit
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-rose-50 text-rose-600"
                        }`}
                      >
                        {credit ? (
                          <ArrowDownLeft size={17} />
                        ) : (
                          <ArrowUpRight size={17} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {r.description ||
                            (credit ? "Wallet credit" : "Wallet debit")}
                        </p>
                        <p className="mt-0.5 text-[11px] capitalize text-slate-500">
                          {dateLabel(r.transaction_date)} ·{" "}
                          {(r.payment_method || "cash").replaceAll("_", " ")}
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        <p
                          className={`text-xs font-extrabold tabular-nums ${
                            credit ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          {credit ? "+" : "−"}
                          {money(r.amount)}
                        </p>
                        <p className="mt-0.5 text-[10px] tabular-nums text-slate-400">
                          Bal. {money(r.running_balance)}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>)}</ResponsiveOnly>

              {/* DESKTOP LEDGER TABLE */}
              <ResponsiveOnly at="sm" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead className="border-b border-slate-100 bg-[#faf8f5]/80 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">{amritStaticT("Date")}</th>
                      <th className="px-4 py-3">{amritStaticT("Type")}</th>
                      <th className="px-4 py-3">{amritStaticT("Description")}</th>
                      <th className="px-4 py-3">{amritStaticT("Method")}</th>
                      <th className="px-4 py-3 text-right">{amritStaticT("Amount")}</th>
                      <th className="px-4 py-3 text-right">{amritStaticT("Balance")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((r) => {
                      const credit = r.direction === "credit";
                      return (
                        <tr
                          key={r.id}
                          className="transition hover:bg-[#faf8f5]/60"
                        >
                          <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-700">
                            {dateLabel(r.transaction_date)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                credit
                                  ? "border-emerald-200/80 bg-emerald-50 text-emerald-700"
                                  : "border-rose-200/80 bg-rose-50 text-rose-700"
                              }`}
                            >
                              {credit ? amritStaticT("Credit") : amritStaticT("Debit")}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {r.description || "—"}
                          </td>
                          <td className="px-4 py-3 capitalize text-slate-500">
                            {(r.payment_method || "cash").replaceAll("_", " ")}
                          </td>
                          <td
                            className={`whitespace-nowrap px-4 py-3 text-right font-extrabold tabular-nums ${
                              credit ? "text-emerald-600" : "text-rose-600"
                            }`}
                          >
                            {credit ? "+" : "−"}
                            {money(r.amount)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums text-slate-900">
                            {money(r.running_balance)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>)}</ResponsiveOnly>
            </>
          ) : (
            <div className="p-6">
              <Empty>
                {query || directionFilter !== "all"
                  ? "No matching wallet transactions."
                  : "No wallet entries found."}
              </Empty>
            </div>
          )}
        </section>
      </div>

      {/* FLOATING ADD ACTION (MOBILE) */}
      <button
        type="button"
        onClick={() => openModal("credit")}
        className="fixed bottom-20 right-4 z-30 inline-flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700 active:scale-95 lg:hidden"
      >
        <Plus size={16} />
        <span>Add Entry</span>
      </button>

      {/* ADD ENTRY MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-[#161822]/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="wallet-entry-title"
            className="max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-slate-200/80 bg-[#faf8f5] shadow-2xl sm:max-w-lg sm:rounded-2xl"
          >
            {/* Dark Slate Modal Header */}
            <header className="sticky top-0 z-10 flex items-center justify-between bg-[#161822] px-4 py-3 text-white sm:px-5">
              <div className="flex items-center gap-2">
                <Sparkles size={15} className="text-amber-400" />
                <div>
                  <h3
                    id="wallet-entry-title"
                    className="text-xs font-bold uppercase tracking-wider sm:text-sm"
                  >{amritStaticT("Add Wallet Entry")}</h3>
                  <p className="text-[10px] text-slate-400">
                    Record money movement for this employee
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={busy}
                aria-label={amritStaticT("Close")}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-white/20 disabled:opacity-50"
              >
                <X size={15} />
              </button>
            </header>

            <form onSubmit={submit} className="space-y-3.5 p-4">
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                {/* Credit / Debit Toggle */}
                <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200/80 bg-[#faf8f5] p-1">
                  <button
                    type="button"
                    onClick={() => change("direction", "credit")}
                    className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition ${
                      isCredit
                        ? "bg-emerald-600 text-white shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <ArrowDownLeft size={15} />
                    <span>Credit (+)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => change("direction", "debit")}
                    className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition ${
                      !isCredit
                        ? "bg-rose-600 text-white shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <ArrowUpRight size={15} />
                    <span>Debit (−)</span>
                  </button>
                </div>

                {/* Live Amount Preview */}
                <div
                  className={`rounded-xl border px-3.5 py-2.5 ${
                    isCredit
                      ? "border-emerald-200/80 bg-emerald-50/75"
                      : "border-rose-200/80 bg-rose-50/75"
                  }`}
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {isCredit ? "Adding to wallet" : "Deducting from wallet"}
                  </p>
                  <p
                    className={`mt-0.5 text-xl font-extrabold tabular-nums ${
                      isCredit ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {form.amount ? money(Number(form.amount)) : "₹0"}
                  </p>
                </div>

                <Field label={amritStaticT("Amount (₹) *")}>
                  <input
                    autoFocus
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={form.amount}
                    onChange={(e) => change("amount", e.target.value)}
                    placeholder={amritStaticT("Enter amount")}
                    className={inputClass}
                  />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label={amritStaticT("Transaction Date *")}>
                    <input
                      type="date"
                      required
                      value={form.transaction_date}
                      onChange={(e) =>
                        change("transaction_date", e.target.value)
                      }
                      className={inputClass}
                    />
                  </Field>

                  <Field label={amritStaticT("Payment Method *")}>
                    <select
                      required
                      value={form.payment_method}
                      onChange={(e) =>
                        change("payment_method", e.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="cash">{amritStaticT("Cash")}</option>
                      <option value="upi">UPI</option>
                      <option value="bank_transfer">{amritStaticT("Bank Transfer")}</option>
                      <option value="other">{amritStaticT("Other")}</option>
                    </select>
                  </Field>
                </div>

                <Field label={amritStaticT("Description (Optional)")}>
                  <input
                    value={form.description}
                    onChange={(e) => change("description", e.target.value)}
                    placeholder={amritStaticT("e.g. Advance, fuel, incentive...")}
                    className={inputClass}
                  />
                </Field>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setForm(blank())}
                  disabled={busy}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <RotateCcw size={14} />
                  <span>{amritStaticT("Reset")}</span>
                </button>

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={15} />
                  )}
                  <span>
                    {busy ? amritStaticT("Saving...") : `Save ${isCredit ? "Credit" : "Debit"}`}
                  </span>
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
