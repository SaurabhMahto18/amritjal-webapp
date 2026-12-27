import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { Filter, Search, X, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";

const BALANCE_FILTERS = [
  { value: "all", label: "All Groups", fullLabel: "All Groups" },
  { value: "due", label: "With Due", fullLabel: "Groups with Outstanding Due" },
  { value: "advance", label: "Advance", fullLabel: "Groups with Advance" },
  { value: "no-due", label: "No Due", fullLabel: "No Outstanding Due" },
  { value: "empty", label: "Empty", fullLabel: "Groups without Customers" },
];

export default function GroupFilters({
  search = "",
  setSearch,
  filter = "all",
  setFilter,
  showFilters = false,
  setShowFilters,
  onClear,
  onCreateGroup,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const navigate = useNavigate();

  const active = filter !== "all" || search.trim() !== "";

  const handleCreate = () => {
    if (typeof onCreateGroup === "function") {
      onCreateGroup();
    } else {
      navigate("/groups/new");
    }
  };

  return (
    <section className="rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] font-sans text-[#20223A] sm:p-4">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        {/* SEARCH */}
        <div className="relative min-w-0 flex-1">
          <Search
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={amritStaticT("Search group name...")}
            aria-label={amritStaticT("Search customer groups")}
            className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] pl-10 pr-9 text-xs sm:text-sm font-medium text-[#20223A] outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label={amritStaticT("Clear search")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-[#20223A]"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* ACTION CONTROLS */}
        <div className="flex items-center gap-2">
          {/* FILTER DRAWER TOGGLE */}
          <button
            type="button"
            onClick={() => setShowFilters((previous) => !previous)}
            aria-expanded={showFilters}
            className={`inline-flex h-11 flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl border px-4 text-xs sm:text-sm font-bold transition ${
              showFilters || active
                ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                : "border-[#E6E4DD] bg-[#FAF9F5] text-[#20223A] hover:bg-white"
            }`}
          >
            <Filter size={15} aria-hidden="true" />
            <span>{amritStaticT("Filters")}</span>
            {active && (
              <span className="size-1.5 rounded-full bg-indigo-600" />
            )}
          </button>

          {/* CREATE GROUP */}
          <button
            type="button"
            onClick={handleCreate}
            className="inline-flex h-11 flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-95 focus:outline-none focus:ring-4 focus:ring-indigo-500/20"
          >
            <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
            <span>Create Group</span>
          </button>

          {/* CLEAR FILTERS */}
          {active && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1 rounded-xl px-3 text-xs sm:text-sm font-bold text-slate-500 transition hover:bg-slate-100 hover:text-[#20223A]"
            >
              <X size={15} aria-hidden="true" />
              <span className="hidden sm:inline">{amritStaticT("Clear")}</span>
            </button>
          )}
        </div>
      </div>

      {/* QUICK PILL TABS + COLLAPSIBLE BALANCE SELECT */}
      {showFilters && (
        <div className="mt-3.5 space-y-3 border-t border-[#F1EFEA] pt-3.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <label
              htmlFor="group-balance-filter"
              className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500"
            >{amritStaticT("Group Balance Status")}</label>

            <div
              role="group"
              aria-label={amritStaticT("Quick balance filter")}
              className="flex items-center gap-1 overflow-x-auto rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {BALANCE_FILTERS.map((item) => {
                const selected = filter === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setFilter(item.value)}
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                      selected
                        ? "bg-[#20223A] text-white shadow-2xs"
                        : "text-slate-600 hover:text-[#20223A]"
                    }`}
                  >
                    {amritStaticT(item.label)}
                  </button>
                );
              })}
            </div>
          </div>

          <select
            id="group-balance-filter"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 text-xs sm:text-sm font-bold text-[#20223A] outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 sm:max-w-xs"
          >
            {BALANCE_FILTERS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.fullLabel}
              </option>
            ))}
          </select>
        </div>
      )}
    </section>
  );
}
