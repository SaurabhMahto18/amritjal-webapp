export default function NotificationToggle({
  title,
  description,
  checked = false,
  onChange,
  disabled = false,
}) {
  return (
    <div
      onClick={() => !disabled && onChange?.(!checked)}
      className={`flex items-center justify-between gap-4 rounded-2xl border px-4 py-3.5 transition-all ${
        disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
      } ${
        checked
          ? "border-indigo-200/90 bg-indigo-50/40 shadow-2xs"
          : "border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/60"
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-slate-900">{title}</p>

        {description && (
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500 sm:text-sm">
            {description}
          </p>
        )}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        disabled={disabled}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) onChange?.(!checked);
        }}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 focus:ring-2 focus:ring-[#4F46E5]/20 focus:outline-none disabled:cursor-not-allowed ${
          checked ? "bg-[#4F46E5]" : "bg-slate-200"
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}
