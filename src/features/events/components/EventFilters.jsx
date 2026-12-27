import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { CalendarDays, Filter, RotateCcw } from "lucide-react";

const statusOptions = [
  ["approved", "Approved"],
  ["pending", "Pending"],
  ["rejected", "Rejected"],
  ["in_cart", "In Cart"],
  ["payment_pending", "Payment Pending"],
];

const paymentOptions = [
  ["paid", "Paid"],
  ["unpaid", "Unpaid"],
  ["partially_paid", "Partially Paid"],
  ["pending", "Pending"],
];

const durationOptions = [
  ["future", "Upcoming"],
  ["today", "Today"],
  ["past", "Past"],
];

function ChipGroup({ title, options, value, onChange }) {
  return (
    <div className="min-w-0">
      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-[#20223A]">
        {title}
      </p>

      <div className="flex flex-wrap gap-1.5">
        {options.map(([key, label]) => {
          const active = value === key;

          return (
            <button
              key={key}
              type="button"
              onClick={() => onChange(active ? "" : key)}
              aria-pressed={active}
              className={`min-h-8 rounded-full border px-3 py-1 text-[11px] font-bold leading-4 transition touch-manipulation sm:min-h-8.5 sm:px-3.5 sm:text-xs ${
                active
                  ? "border-[#4F46E5] bg-[#4F46E5] text-white shadow-2xs"
                  : "border-[#E6E3DC] bg-[#FAF9F5]/70 text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5]"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function EventFilters({ filters, setFilters, onClear }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const set = (key, value) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const activeFilterCount = [
    filters.from,
    filters.to,
    filters.status,
    filters.duration,
    filters.paymentStatus,
  ].filter(Boolean).length;

  return (
    <section className="rounded-2xl border border-[#E6E3DC] bg-white p-3.5 shadow-2xs sm:p-5">
      {/* Compact Filter Header */}
      <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-[#E6E3DC] pb-3 sm:mb-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-8.5 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
            <Filter size={16} />
          </div>

          <div className="min-w-0">
            <h2 className="text-xs font-extrabold uppercase tracking-wide text-[#20223A] sm:text-sm">{amritStaticT("Advanced Filters")}</h2>
            <p className="hidden text-xs text-slate-500 sm:block">
              Filter events by date range, approval status, timing, or payment.
            </p>
          </div>
        </div>

        {activeFilterCount > 0 && (
          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-[#4F46E5] ring-1 ring-indigo-200/70">
              {activeFilterCount}{" " + amritStaticT("active")}</span>

            <button
              type="button"
              onClick={onClear}
              className="inline-flex min-h-8 items-center gap-1 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-2.5 text-[11px] font-bold text-[#20223A] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 touch-manipulation sm:px-3 sm:text-xs"
            >
              <RotateCcw size={12} />
              <span>{amritStaticT("Reset")}</span>
            </button>
          </div>
        )}
      </div>

      {/* Filter Options Grid */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
        {/* Date Range */}
        <div className="min-w-0">
          <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#20223A]">
            <CalendarDays size={14} className="text-[#4F46E5]" />
            <span>Event Date Range</span>
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="min-w-0">
              <span className="mb-1 block text-[10px] font-semibold text-slate-400 sm:text-xs">{amritStaticT("From")}</span>
              <input
                aria-label={amritStaticT("Event date from")}
                type="date"
                value={filters.from || ""}
                max={filters.to || undefined}
                onChange={(event) => set("from", event.target.value)}
                className="min-h-10 w-full min-w-0 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5]/70 px-2.5 text-xs font-semibold text-[#20223A] outline-none transition focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-indigo-50 sm:text-sm"
              />
            </label>

            <label className="min-w-0">
              <span className="mb-1 block text-[10px] font-semibold text-slate-400 sm:text-xs">{amritStaticT("To")}</span>
              <input
                aria-label={amritStaticT("Event date to")}
                type="date"
                value={filters.to || ""}
                min={filters.from || undefined}
                onChange={(event) => set("to", event.target.value)}
                className="min-h-10 w-full min-w-0 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5]/70 px-2.5 text-xs font-semibold text-[#20223A] outline-none transition focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-indigo-50 sm:text-sm"
              />
            </label>
          </div>
        </div>

        <ChipGroup
          title="Event Status"
          options={statusOptions}
          value={filters.status}
          onChange={(value) => set("status", value)}
        />

        <ChipGroup
          title="Timing"
          options={durationOptions}
          value={filters.duration}
          onChange={(value) => set("duration", value)}
        />

        <ChipGroup
          title="Payment Status"
          options={paymentOptions}
          value={filters.paymentStatus}
          onChange={(value) => set("paymentStatus", value)}
        />
      </div>
    </section>
  );
}
