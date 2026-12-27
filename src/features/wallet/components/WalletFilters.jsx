
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useState } from "react";
import {
  Search,
  SlidersHorizontal,
  ArrowDownLeft,
  ArrowUpRight,
  RotateCcw,
  X,
} from "lucide-react";

const INITIAL_FILTERS = {
  min: "",
  max: "",
  from: "",
  to: "",
  key: "",
  type: "",
};

const inputClass =
  "h-9 w-full min-w-0 rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-2.5 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10";

export default function WalletFilters({ onSearch }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const update = (name, value) => {
    setFilters((old) => ({ ...old, [name]: value }));
  };

  const handleTypeSelect = (nextType) => {
    const updated = {
      ...filters,
      type: filters.type === nextType ? "" : nextType,
    };
    setFilters(updated);
    onSearch?.(updated);
  };

  const handleSearchChange = (value) => {
    const updated = { ...filters, key: value };
    setFilters(updated);
    onSearch?.(updated);
  };

  const handleApply = (e) => {
    e.preventDefault();
    onSearch?.(filters);
    setDropdownOpen(false);
  };

  const reset = () => {
    setFilters(INITIAL_FILTERS);
    onSearch?.(INITIAL_FILTERS);
    setDropdownOpen(false);
  };

  const advancedCount = [
    filters.min !== "",
    filters.max !== "",
    Boolean(filters.from),
    Boolean(filters.to),
  ].filter(Boolean).length;

  const hasAnyFilter =
    advancedCount > 0 || filters.type !== "" || filters.key !== "";

  return (
    <div className="relative flex flex-wrap items-center gap-2 sm:flex-nowrap">
      {/* Quick Type Pills */}
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => handleTypeSelect("")}
          className={`h-9 rounded-xl px-2.5 text-xs font-semibold transition ${
            filters.type === ""
              ? "bg-indigo-600 text-white shadow-2xs"
              : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >{amritStaticT("All")}</button>

        <button
          type="button"
          onClick={() => handleTypeSelect("in")}
          className={`inline-flex h-9 items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition ${
            filters.type === "in"
              ? "border-emerald-600 bg-emerald-50 text-emerald-700"
              : "border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          <ArrowDownLeft size={13} className="text-emerald-600" />
          <span>In</span>
        </button>

        <button
          type="button"
          onClick={() => handleTypeSelect("out")}
          className={`inline-flex h-9 items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition ${
            filters.type === "out"
              ? "border-rose-600 bg-rose-50 text-rose-700"
              : "border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          <ArrowUpRight size={13} className="text-rose-600" />
          <span>Out</span>
        </button>
      </div>

      {/* Live Search Input */}
      <div className="relative min-w-[140px] flex-1">
        <Search
          size={14}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          placeholder={amritStaticT("Search key or note...")}
          aria-label={amritStaticT("Search transaction key")}
          value={filters.key}
          onChange={(e) => handleSearchChange(e.target.value)}
          className={`${inputClass} pl-8`}
        />
      </div>

      {/* Dropdown Trigger + Reset */}
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => setDropdownOpen((prev) => !prev)}
          aria-expanded={dropdownOpen}
          className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
            dropdownOpen || advancedCount > 0
              ? "border-indigo-600 bg-indigo-50 text-indigo-700"
              : "border-slate-200/90 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <SlidersHorizontal size={13} />
          <span>More</span>
          {advancedCount > 0 && (
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-[10px] text-white">
              {advancedCount}
            </span>
          )}
        </button>

        {hasAnyFilter && (
          <button
            type="button"
            onClick={reset}
            title={amritStaticT("Reset all filters")}
            aria-label={amritStaticT("Reset all filters")}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <RotateCcw size={13} />
          </button>
        )}
      </div>

      {/* Dropdown Popover for Amount & Date Range */}
      {dropdownOpen && (
        <>
          <div
            className="fixed inset-0 z-20"
            onClick={() => setDropdownOpen(false)}
          />

          <form
            onSubmit={handleApply}
            className="absolute right-0 top-11 z-30 w-[min(21rem,calc(100vw-2rem))] space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-800">
                Amount & Date Filters
              </span>
              <button
                type="button"
                onClick={() => setDropdownOpen(false)}
                aria-label={amritStaticT("Close filters")}
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={14} />
              </button>
            </div>

            {/* Amount Range */}
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">{amritStaticT("Amount (₹)")}</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="0"
                  inputMode="decimal"
                  placeholder={amritStaticT("Min ₹")}
                  value={filters.min}
                  onChange={(e) => update("min", e.target.value)}
                  className={`${inputClass} tabular-nums`}
                />
                <input
                  type="number"
                  min="0"
                  inputMode="decimal"
                  placeholder={amritStaticT("Max ₹")}
                  value={filters.max}
                  onChange={(e) => update("max", e.target.value)}
                  className={`${inputClass} tabular-nums`}
                />
              </div>
            </div>

            {/* Date Range */}
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">{amritStaticT("Date Range")}</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  aria-label={amritStaticT("From date")}
                  value={filters.from}
                  max={filters.to || undefined}
                  onChange={(e) => update("from", e.target.value)}
                  className={inputClass}
                />
                <input
                  type="date"
                  aria-label={amritStaticT("To date")}
                  value={filters.to}
                  min={filters.from || undefined}
                  onChange={(e) => update("to", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
              <button
                type="button"
                onClick={reset}
                className="h-8 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
              >{amritStaticT("Reset")}</button>
              <button
                type="submit"
                className="h-8 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
              >{amritStaticT("Apply")}</button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
