import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import {
  Search,
  RotateCcw,
  SlidersHorizontal,
  Users,
  MessageSquare,
} from "lucide-react";

export default function SmsFilters({
  filters = {},
  groups = [],
  onChange,
  onSearch,
  onReset,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const activeFilterCount = [
    filters.search,
    filters.group_id,
    filters.channel,
    filters.status,
  ].filter(Boolean).length;

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      onSearch?.();
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filters.search || ""}
            onChange={(e) => onChange?.("search", e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={amritStaticT("Search customer name, phone number, or route area...")}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pr-4 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
          />
        </div>

        {/* Dropdowns & Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Group Filter */}
          <div className="relative min-w-[170px] flex-1 sm:flex-initial">
            <Users className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={filters.group_id || ""}
              onChange={(e) => {
                onChange?.("group_id", e.target.value);
                onSearch?.();
              }}
              className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pr-8 pl-9 text-sm font-medium text-slate-700 focus:border-[#4F46E5] focus:outline-none"
            >
              <option value="">All Customer Groups</option>
              {groups.map((grp) => (
                <option key={grp.id} value={grp.id}>
                  {grp.name || grp.group_name}
                </option>
              ))}
            </select>
          </div>

          {/* Channel / Status Filter */}
          <div className="relative min-w-[160px] flex-1 sm:flex-initial">
            <MessageSquare className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={filters.channel || filters.status || ""}
              onChange={(e) => {
                onChange?.("channel", e.target.value);
                onSearch?.();
              }}
              className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pr-8 pl-9 text-sm font-medium text-slate-700 focus:border-[#4F46E5] focus:outline-none"
            >
              <option value="">All Channels</option>
              <option value="whatsapp">WhatsApp Enabled</option>
              <option value="sms">SMS Enabled</option>
              <option value="both">Both Active</option>
              <option value="muted">Muted / Off</option>
            </select>
          </div>

          {/* Apply / Search Button */}
          <button
            type="button"
            onClick={() => onSearch?.()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>{amritStaticT("Filter")}</span>
            {activeFilterCount > 0 && (
              <span className="ml-0.5 rounded-full bg-white/20 px-1.5 py-0.2 text-[11px] font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Reset Button */}
          <button
            type="button"
            onClick={() => onReset?.()}
            title={amritStaticT("Reset Filters")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <RotateCcw className="h-4 w-4" />
            <span className="hidden sm:inline">{amritStaticT("Reset")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
