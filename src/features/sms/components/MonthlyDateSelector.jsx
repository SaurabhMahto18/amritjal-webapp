import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { Calendar, AlertCircle, Check } from "lucide-react";
import {
  END_OF_MONTH,
  MONTH_DATES,
} from "../utils/smsConstants";

export default function MonthlyDateSelector({
  value = [],
  endOfMonth = false,
  onChange,
  onEndOfMonthChange,
  disabled = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const selected = value.map(Number);

  const toggleDate = (day) => {
    const updated = selected.includes(day)
      ? selected.filter((item) => item !== day)
      : [...selected, day].sort((a, b) => a - b);

    onChange?.(updated);
  };

  const toggleAll = () => {
    onChange?.(
      selected.length === 31 ? [] : [...MONTH_DATES]
    );
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-500 uppercase">
          <Calendar className="h-3.5 w-3.5 text-[#4F46E5]" />
          <span>Select Monthly Dates</span>
          {selected.length > 0 && (
            <span className="ml-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
              {selected.length}{" " + amritStaticT("selected")}</span>
          )}
        </label>

        <button
          type="button"
          disabled={disabled}
          onClick={toggleAll}
          className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-[#4F46E5] transition hover:bg-indigo-100 disabled:opacity-50"
        >
          {selected.length === 31 ? amritStaticT("Clear all") : amritStaticT("Select all")}
        </button>
      </div>

      {/* 1-31 Date Grid */}
      <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-8 lg:grid-cols-11">
        {MONTH_DATES.map((day) => {
          const active = selected.includes(day);

          return (
            <button
              key={day}
              type="button"
              disabled={disabled}
              onClick={() => toggleDate(day)}
              aria-pressed={active}
              className={`flex aspect-square items-center justify-center rounded-xl border text-xs font-bold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                active
                  ? "border-[#4F46E5] bg-[#4F46E5] text-white shadow-2xs"
                  : "border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>

      {/* End of Month Toggle Card */}
      <label
        className={`mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition ${
          endOfMonth
            ? "border-indigo-200 bg-indigo-50/60"
            : "border-slate-200/90 bg-white hover:bg-slate-50"
        } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
      >
        <div className="flex items-center gap-2.5">
          <input
            type="checkbox"
            checked={endOfMonth}
            disabled={disabled}
            onChange={(e) => onEndOfMonthChange?.(e.target.checked)}
            className="sr-only"
          />
          <span
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
              endOfMonth
                ? "border-[#4F46E5] bg-[#4F46E5] text-white"
                : "border-slate-300 bg-white"
            }`}
          >
            {endOfMonth && <Check className="h-3.5 w-3.5 stroke-[3]" />}
          </span>
          <div>
            <span className="block text-xs font-bold text-slate-800 sm:text-sm">
              {END_OF_MONTH === "end_of_month"
                ? "Trigger on End of Month"
                : END_OF_MONTH}
            </span>
            <span className="block text-[11px] text-slate-500">
              Automatically adjusts for 28, 30, or 31-day months
            </span>
          </div>
        </div>

        <span
          className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
            endOfMonth
              ? "bg-[#4F46E5] text-white"
              : "bg-slate-100 text-slate-400"
          }`}
        >
          {endOfMonth ? amritStaticT("Active") : amritStaticT("Off")}
        </span>
      </label>

      {!selected.length && !endOfMonth && (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>Select at least one date or enable End of month.</span>
        </p>
      )}
    </div>
  );
}
