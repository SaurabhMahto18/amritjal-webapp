import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LoaderCircle,
  Save,
  Wallet,
  AlertCircle,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  RotateCcw,
  Sparkles,
} from "lucide-react";

import { getOwnerWallet, adjustOwnerWallet } from "../services/walletService";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const QUICK_ADD_AMOUNTS = [100, 500, 1000, 5000];
const QUICK_REMARKS = [
  "Cash top-up",
  "Bank deposit",
  "Expense adjustment",
  "Opening balance correction",
];

export default function WalletAmountForm() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [balance, setBalance] = useState(0);
  const [walletAmount, setWalletAmount] = useState("0");
  const [remark, setRemark] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadWallet = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const wallet = await getOwnerWallet();

      setBalance(wallet.balance);
      setWalletAmount(String(wallet.balance));
    } catch (err) {
      setError(err.message || "Unable to load wallet balance.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWallet();
  }, [loadWallet]);

  const handleAmountChange = (event) => {
    const value = event.target.value;

    if (value === "" || /^\d*\.?\d{0,2}$/.test(value)) {
      setWalletAmount(value);
      setError("");
      setSuccess("");
    }
  };

  const handleQuickAdd = (increment) => {
    const currentVal = Number(walletAmount) || 0;
    const nextVal = Math.max(0, +(currentVal + increment).toFixed(2));
    setWalletAmount(String(nextVal));
    setError("");
    setSuccess("");
  };

  const handleResetAmount = () => {
    setWalletAmount(String(balance));
    setError("");
    setSuccess("");
  };

  // Live adjustment preview calculation
  const adjustmentPreview = useMemo(() => {
    if (walletAmount.trim() === "") return null;
    const target = Number(walletAmount);
    if (!Number.isFinite(target) || target < 0) return null;

    const diff = +(target - Number(balance || 0)).toFixed(2);
    if (diff === 0) return { type: "none", diff: 0, target };
    return {
      type: diff > 0 ? "credit" : "debit",
      diff: Math.abs(diff),
      target,
    };
  }, [walletAmount, balance]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const targetBalance = Number(walletAmount);

    if (walletAmount.trim() === "" || !Number.isFinite(targetBalance)) {
      setError("Please enter a valid wallet amount.");
      return;
    }

    if (targetBalance < 0) {
      setError("Wallet amount cannot be negative.");
      return;
    }

    if (Math.round(targetBalance * 100) !== targetBalance * 100) {
      setError("Only two decimal places are allowed.");
      return;
    }

    if (targetBalance === balance) {
      setSuccess("Wallet balance is already up to date.");
      setError("");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await adjustOwnerWallet(targetBalance, remark);

      setBalance(Number(result.new_balance));
      setWalletAmount(String(result.new_balance));
      setRemark("");

      // Sync Settings & Dashboard wallet badges immediately
      window.dispatchEvent(new Event("amrit-jal-wallet-updated"));

      if (result.transaction_type === "credit") {
        setSuccess(
          `Wallet credited by ${currency(result.adjustment_amount)}. New balance: ${currency(result.new_balance)}.`
        );
      } else if (result.transaction_type === "debit") {
        setSuccess(
          `Wallet debited by ${currency(result.adjustment_amount)}. New balance: ${currency(result.new_balance)}.`
        );
      } else {
        setSuccess("Wallet balance is already up to date.");
      }
    } catch (err) {
      setError(err.message || "Unable to update wallet balance.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-[22px] border border-[#E6E4DD] bg-white p-4 shadow-[0_6px_24px_rgba(32,34,58,0.04)] sm:p-6">
      {/* Heading */}
      <div className="flex items-start gap-3 border-b border-[#F1EFEA] pb-4">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
          <Wallet size={21} />
        </div>
        <div>
          <h2 className="text-base font-bold tracking-tight text-[#20223A] sm:text-lg">{amritStaticT("Wallet Balance Adjustment")}</h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Set or adjust your agency owner&apos;s wallet balance with an audit remark.
          </p>
        </div>
      </div>

      {/* Hero Current Balance Card */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-200/70 bg-gradient-to-br from-[#EEF0FF] via-[#F5F6FF] to-white p-4">
        <div className="flex items-center gap-3.5">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white text-indigo-700 shadow-2xs ring-1 ring-indigo-100">
            <Wallet size={22} />
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-700/80">
              Current Wallet Balance
            </p>
            <p className="mt-0.5 text-xl font-extrabold tracking-tight text-[#20223A] tabular-nums sm:text-2xl">
              {loading ? amritStaticT("Loading...") : currency(balance)}
            </p>
          </div>
        </div>

        {Number(walletAmount) !== Number(balance) && !loading && (
          <button
            type="button"
            onClick={handleResetAmount}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-white px-3 py-1.5 text-xs font-bold text-slate-600 shadow-2xs transition hover:bg-slate-50 hover:text-[#20223A]"
          >
            <RotateCcw size={13} />{amritStaticT("Reset to current")}</button>
        )}
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div className="max-w-xl space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="walletAmount"
              className="block text-xs font-bold text-[#20223A] sm:text-sm"
            >{amritStaticT("New Target Balance (INR)")}<span className="ml-1 text-rose-500">*</span>
            </label>

            {/* Quick Increment Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_ADD_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={loading || saving}
                  onClick={() => handleQuickAdd(amt)}
                  className="rounded-lg border border-[#E6E4DD] bg-[#FAF9F5] px-2 py-0.5 text-[11px] font-bold text-indigo-800 transition hover:border-indigo-300 hover:bg-indigo-50 disabled:opacity-50"
                >
                  +₹{amt}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
              ₹
            </span>
            <input
              id="walletAmount"
              type="text"
              inputMode="decimal"
              value={walletAmount}
              onChange={handleAmountChange}
              disabled={loading || saving}
              placeholder="0.00"
              className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] py-3 pl-8 pr-4 text-sm font-bold text-[#20223A] tabular-nums outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:bg-slate-100"
            />
          </div>

          {/* Live Credit / Debit Preview Pill */}
          {adjustmentPreview && adjustmentPreview.type !== "none" && !loading && (
            <div
              className={`mt-2 flex items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-bold ${
                adjustmentPreview.type === "credit"
                  ? "border-emerald-200 bg-emerald-50/80 text-emerald-800"
                  : "border-amber-200 bg-amber-50/80 text-amber-800"
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {adjustmentPreview.type === "credit" ? (
                  <>
                    <ArrowUpRight size={15} className="text-emerald-600" />
                    Credit Adjustment
                  </>
                ) : (
                  <>
                    <ArrowDownRight size={15} className="text-amber-600" />
                    Debit Adjustment
                  </>
                )}
              </span>
              <span className="tabular-nums">
                {adjustmentPreview.type === "credit" ? "+" : "-"}
                {currency(adjustmentPreview.diff)}
              </span>
            </div>
          )}
        </div>

        <div className="max-w-xl space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="walletRemark"
              className="block text-xs font-bold text-[#20223A] sm:text-sm"
            >{amritStaticT("Adjustment Remark")}</label>

            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <Sparkles size={11} className="text-indigo-500" /> Quick note
            </span>
          </div>

          <input
            id="walletRemark"
            type="text"
            value={remark}
            onChange={(event) => setRemark(event.target.value)}
            disabled={loading || saving}
            maxLength={250}
            placeholder={amritStaticT("Reason for wallet balance adjustment (optional)")}
            className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 py-3 text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:bg-slate-100"
          />

          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {QUICK_REMARKS.map((item) => (
              <button
                key={item}
                type="button"
                disabled={loading || saving}
                onClick={() => setRemark(item)}
                className="rounded-lg border border-[#E6E4DD] bg-[#FAF9F5] px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="flex max-w-xl items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {success && (
          <div className="flex max-w-xl items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-800">
            <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
            <p>{success}</p>
          </div>
        )}

        {/* Update Button */}
        <div className="flex max-w-xl justify-end border-t border-[#F1EFEA] pt-5">
          <button
            type="submit"
            disabled={loading || saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25294D] px-6 py-3 text-xs font-bold text-white shadow-[0_8px_18px_rgba(37,41,77,0.2)] transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {saving ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}

            {saving ? amritStaticT("Updating...") : amritStaticT("Update Wallet")}
          </button>
        </div>
      </form>
    </section>
  );
}
