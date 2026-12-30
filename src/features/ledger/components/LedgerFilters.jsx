import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

const DEFAULT_FILTERS = {
  search: "",
  type: "all",
  fromDate: "",
  toDate: "",
};

const TRANSACTION_TYPES = [
  { value: "all", label: "All" },
  { value: "debit", label: "Debit" },
  { value: "credit", label: "Credit" },
  { value: "delivery", label: "Delivery" },
  { value: "payment", label: "Payment" },
  { value: "adjustment", label: "Adjustment" },
];

const formatISO = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

function getQuickDateRanges() {
  const now = new Date();
  const today = formatISO(now);

  const sevenAgo = new Date(now);
  sevenAgo.setDate(now.getDate() - 6);

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevEnd = new Date(now.getFullYear(), now.getMonth(), 0);

  return [
    { label: "Today", from: today, to: today },
    { label: "7 Days", from: formatISO(sevenAgo), to: today },
    { label: "This Month", from: formatISO(monthStart), to: today },
    { label: "Last Month", from: formatISO(prevStart), to: formatISO(prevEnd) },
  ];
}

export default function LedgerFilters({
  filters = DEFAULT_FILTERS,
  onChange,
  onReset,
  resultCount,
  loading = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [localFilters, setLocalFilters] = useState({
    ...DEFAULT_FILTERS,
    ...filters,
  });

  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    setLocalFilters({
      ...DEFAULT_FILTERS,
      ...filters,
    });
  }, [filters.search, filters.type, filters.fromDate, filters.toDate]);

  const activeAdvancedCount =
    (localFilters.type !== "all" ? 1 : 0) +
    (localFilters.fromDate ? 1 : 0) +
    (localFilters.toDate ? 1 : 0);

  const hasActiveFilters =
    Boolean(localFilters.search.trim()) || activeAdvancedCount > 0;

  const invalidDateRange =
    localFilters.fromDate &&
    localFilters.toDate &&
    localFilters.fromDate > localFilters.toDate;

  function updateFilter(name, value) {
    const nextFilters = {
      ...localFilters,
      [name]: value,
    };
    setLocalFilters(nextFilters);
    onChange?.(nextFilters);
  }

  function applyQuickRange(from, to) {
    const nextFilters = {
      ...localFilters,
      fromDate: from,
      toDate: to,
    };
    setLocalFilters(nextFilters);
    onChange?.(nextFilters);
  }

  function resetFilters() {
    const reset = { ...DEFAULT_FILTERS };
    setLocalFilters(reset);
    if (onReset) {
      onReset();
    } else {
      onChange?.(reset);
    }
  }

  const quickRanges = getQuickDateRanges();

  return (
    <section data-aj-mobile-toolbar className="rounded-2xl border border-[#E6E3DC] bg-white p-2.5 shadow-2xs sm:p-3.5">
      {/* TOP COMPACT ROW: SEARCH + FILTER DROPDOWN BUTTON */}
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            id="ledger-search"
            type="search"
            value={localFilters.search}
            onChange={(event) => updateFilter("search", event.target.value)}
            placeholder={amritStaticT("Search customer, description, ref...")}
            aria-label={amritStaticT("Search ledger transactions")}
            disabled={loading}
            className="h-9.5 w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F5]/70 pl-9 pr-8 text-xs font-medium text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-indigo-50 disabled:bg-slate-50 sm:h-10 sm:text-sm"
          />

          {localFilters.search && (
            <button
              type="button"
              aria-label={amritStaticT("Clear search")}
              onClick={() => updateFilter("search", "")}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-[#20223A]"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* COLLAPSIBLE FILTER DROPDOWN TRIGGER */}
        <button
          type="button"
          onClick={() => setDropdownOpen((prev) => !prev)}
          aria-expanded={dropdownOpen}
          className={`inline-flex h-9.5 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition touch-manipulation sm:h-10 sm:px-3.5 ${
            dropdownOpen || activeAdvancedCount > 0
              ? "border-indigo-200 bg-indigo-50 text-[#4F46E5]"
              : "border-[#E6E3DC] bg-white text-[#20223A] hover:bg-[#FAF9F5]"
          }`}
        >
          <SlidersHorizontal size={14} />
          <span>{amritStaticT("Filters")}</span>
          {activeAdvancedCount > 0 && (
            <span className="flex size-4 items-center justify-center rounded-full bg-[#4F46E5] text-[10px] font-extrabold text-white">
              {activeAdvancedCount}
            </span>
          )}
          <ChevronDown
            size={14}
            className={`transition-transform ${
              dropdownOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            title={amritStaticT("Reset all filters")}
            aria-label={amritStaticT("Reset all filters")}
            className="flex size-9.5 shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 sm:size-10"
          >
            <RotateCcw size={14} />
          </button>
        )}
      </div>

      {/* QUICK TYPE PILLS STRIP */}
      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {TRANSACTION_TYPES.map((option) => {
            const active = localFilters.type === option.value;
            return (
              <button
                key={option.value}
                type="button"
                disabled={loading}
                onClick={() => updateFilter("type", option.value)}
                className={`min-h-7 shrink-0 rounded-full border px-2.5 text-[11px] font-bold transition touch-manipulation sm:min-h-7.5 sm:px-3 ${
                  active
                    ? "border-[#4F46E5] bg-[#4F46E5] text-white shadow-2xs"
                    : "border-[#E6E3DC] bg-[#FAF9F5]/60 text-slate-600 hover:border-indigo-200 hover:bg-white hover:text-[#20223A]"
                }`}
              >
                {amritStaticT(option.label)}
              </button>
            );
          })}
        </div>

        {typeof resultCount === "number" && (
          <span className="hidden shrink-0 text-[11px] font-bold text-slate-400 sm:inline">
            {loading ? amritStaticT("Updating...") : `${resultCount} entries`}
          </span>
        )}
      </div>

      {/* EXPANDABLE FILTER DROPDOWN PANEL */}
      {dropdownOpen && (
        <div className="mt-2.5 space-y-3 border-t border-[#E6E3DC] pt-3">
          {/* Quick Date Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Quick dates:
            </span>
            {quickRanges.map((range) => {
              const isSelected =
                localFilters.fromDate === range.from &&
                localFilters.toDate === range.to;
              return (
                <button
                  key={range.label}
                  type="button"
                  disabled={loading}
                  onClick={() => applyQuickRange(range.from, range.to)}
                  className={`rounded-full border px-2.5 py-1 text-[10px] font-bold transition ${
                    isSelected
                      ? "border-[#4F46E5] bg-[#4F46E5] text-white"
                      : "border-[#E6E3DC] bg-[#FAF9F5] text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5]"
                  }`}
                >
                  {range.label}
                </button>
              );
            })}
          </div>

          {/* 3-Column Compact Controls: Type Select + From Date + To Date */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <div className="col-span-2 sm:col-span-1">
              <label
                htmlFor="ledger-type"
                className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#20223A]"
              >{amritStaticT("Entry Type")}</label>
              <select
                id="ledger-type"
                value={localFilters.type}
                onChange={(event) => updateFilter("type", event.target.value)}
                disabled={loading}
                className="h-9.5 w-full rounded-xl border border-[#E6E3DC] bg-white px-2.5 text-xs font-semibold text-[#20223A] outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50"
              >
                {TRANSACTION_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {amritStaticT(option.label)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ledger-from-date"
                className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#20223A]"
              >
                <CalendarDays size={11} className="text-[#4F46E5]" />
                <span>{amritStaticT("From Date")}</span>
              </label>
              <input
                id="ledger-from-date"
                type="date"
                value={localFilters.fromDate}
                max={localFilters.toDate || undefined}
                onChange={(event) =>
                  updateFilter("fromDate", event.target.value)
                }
                disabled={loading}
                className="h-9.5 w-full rounded-xl border border-[#E6E3DC] bg-white px-2.5 text-xs font-semibold text-[#20223A] outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50"
              />
            </div>

            <div>
              <label
                htmlFor="ledger-to-date"
                className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#20223A]"
              >
                <CalendarDays size={11} className="text-[#4F46E5]" />
                <span>{amritStaticT("To Date")}</span>
              </label>
              <input
                id="ledger-to-date"
                type="date"
                value={localFilters.toDate}
                min={localFilters.fromDate || undefined}
                onChange={(event) => updateFilter("toDate", event.target.value)}
                disabled={loading}
                className="h-9.5 w-full rounded-xl border border-[#E6E3DC] bg-white px-2.5 text-xs font-semibold text-[#20223A] outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50"
              />
            </div>
          </div>

          {invalidDateRange && (
            <p role="alert" className="text-xs font-semibold text-rose-600">
              End date must be on or after the start date.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
