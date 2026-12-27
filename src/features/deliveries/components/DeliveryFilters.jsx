import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { CalendarDays, RotateCcw, Search, X } from "lucide-react";

export default function DeliveryFilters({
  search = "",
  onSearchChange,
  date = "",
  onDateChange,
  onReset,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const hasFilters = Boolean(search || date);

  return (
    <div className="flex flex-col gap-2.5 rounded-2xl border border-[#E6E3DC] bg-white p-3 shadow-2xs sm:flex-row sm:items-center sm:p-3.5">
      {/* Search Input */}
      <div className="relative min-w-0 flex-1">
        <Search
          size={16}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange?.(event.target.value)}
          placeholder={amritStaticT("Search customer, phone, or notes...")}
          aria-label={amritStaticT("Search deliveries")}
          className="h-10 w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F5]/70 pl-10 pr-8 text-xs text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-indigo-50 sm:h-10.5 sm:text-sm"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange?.("")}
            aria-label={amritStaticT("Clear search")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-[#20223A]"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Date Picker & Reset */}
      <div className="flex items-center gap-2 sm:shrink-0">
        <div className="relative min-w-0 flex-1 sm:w-44 sm:flex-initial">
          <CalendarDays
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#4F46E5]"
          />
          <input
            type="date"
            value={date}
            onChange={(event) => onDateChange?.(event.target.value)}
            aria-label={amritStaticT("Filter by delivery date")}
            className="h-10 w-full rounded-xl border border-[#E6E3DC] bg-white pl-9 pr-2.5 text-xs font-semibold text-[#20223A] outline-none transition focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 sm:h-10.5 sm:text-sm"
          />
        </div>

        <button
          type="button"
          onClick={onReset}
          disabled={!hasFilters}
          className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition sm:h-10.5 sm:text-sm ${
            hasFilters
              ? "border-indigo-200 bg-indigo-50 text-[#4F46E5] hover:bg-indigo-100/80"
              : "border-[#E6E3DC] bg-white text-slate-400 opacity-60 cursor-not-allowed"
          }`}
        >
          <RotateCcw size={15} />
          <span>{amritStaticT("Reset")}</span>
        </button>
      </div>
    </div>
  );
}
