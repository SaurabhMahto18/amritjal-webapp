import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { CalendarRange, AlertCircle } from "lucide-react";
import { WEEKDAYS } from "../utils/smsConstants";

export default function WeekdaySelector({
  value = [],
  onChange,
  disabled = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const selected = value.map(Number);

  const toggleDay = (day) => {
    const updated = selected.includes(day)
      ? selected.filter((item) => item !== day)
      : [...selected, day].sort((a, b) => a - b);

    onChange?.(updated);
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <label className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-500 uppercase">
          <CalendarRange className="h-3.5 w-3.5 text-[#4F46E5]" />
          <span>Select Weekdays</span>
        </label>

        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            onChange?.(
              selected.length === 7
                ? []
                : WEEKDAYS.map((day) => day.value)
            )
          }
          className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-[#4F46E5] transition hover:bg-indigo-100 disabled:opacity-50"
        >
          {selected.length === 7 ? amritStaticT("Clear all") : amritStaticT("Select all")}
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {WEEKDAYS.map((day) => {
          const active = selected.includes(day.value);

          return (
            <button
              key={day.value}
              type="button"
              disabled={disabled}
              onClick={() => toggleDay(day.value)}
              aria-pressed={active}
              className={`flex h-10 items-center justify-center rounded-xl border px-1 text-[11px] font-bold transition-all disabled:cursor-not-allowed disabled:opacity-50 sm:text-xs ${
                active
                  ? "border-[#4F46E5] bg-[#4F46E5] text-white shadow-2xs"
                  : "border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              {day.label}
            </button>
          );
        })}
      </div>

      {!selected.length && (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>Select at least one weekday to schedule reminders.</span>
        </p>
      )}
    </div>
  );
}
