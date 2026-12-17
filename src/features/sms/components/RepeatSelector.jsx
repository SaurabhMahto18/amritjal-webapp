import { Repeat } from "lucide-react";
import { REPEAT_OPTIONS } from "../utils/smsConstants";

export default function RepeatSelector({
  value = "daily",
  onChange,
  disabled = false,
}) {
  return (
    <div>
      <label className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-500 uppercase">
        <Repeat className="h-3.5 w-3.5 text-[#4F46E5]" />
        <span>Repeat Frequency</span>
      </label>

      <div className="grid grid-cols-3 gap-2">
        {REPEAT_OPTIONS.map((option) => {
          const active = value === option.value;

          return (
            <button
              key={option.value}
              type="button"
              disabled={disabled}
              onClick={() => onChange?.(option.value)}
              aria-pressed={active}
              className={`flex items-center justify-center rounded-xl border px-3 py-2.5 text-xs font-bold transition-all disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm ${
                active
                  ? "border-[#4F46E5] bg-[#4F46E5] text-white shadow-2xs"
                  : "border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
