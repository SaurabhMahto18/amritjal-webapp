import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useMemo, useState, useRef, useEffect } from "react";
import {
  Search,
  Users,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Phone,
  MapPin,
  Check,
  X,
} from "lucide-react";

export default function CustomerPickerBar({
  customers = [],
  selectedCustomerId = "",
  onSelectCustomer,
  loading = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("all");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const containerRef = useRef(null);

  const groups = useMemo(() => {
    const map = new Map();
    customers.forEach((c) => {
      if (c.groupId) {
        map.set(c.groupId, c.groupName || "Group");
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (groupFilter !== "all" && String(c.groupId) !== String(groupFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        String(c.name || "").toLowerCase().includes(q) ||
        String(c.phone || "").toLowerCase().includes(q) ||
        String(c.code || "").toLowerCase().includes(q) ||
        String(c.area || "").toLowerCase().includes(q)
      );
    });
  }, [customers, groupFilter, search]);

  const selectedCustomer = useMemo(
    () =>
      customers.find((c) => String(c.id) === String(selectedCustomerId)) ||
      null,
    [customers, selectedCustomerId]
  );

  const currentIndex = useMemo(
    () =>
      filteredCustomers.findIndex(
        (c) => String(c.id) === String(selectedCustomerId)
      ),
    [filteredCustomers, selectedCustomerId]
  );

  const handleStepCustomer = (direction) => {
    if (!filteredCustomers.length) return;
    if (currentIndex === -1) {
      onSelectCustomer(filteredCustomers[0].id);
      return;
    }
    const nextIndex =
      (currentIndex + direction + filteredCustomers.length) %
      filteredCustomers.length;
    onSelectCustomer(filteredCustomers[nextIndex].id);
  };

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Selected Customer Trigger */}
        <div className="relative min-w-0 flex-1">
          <button
            type="button"
            disabled={loading || customers.length === 0}
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 py-2.5 text-left transition hover:border-indigo-300 hover:bg-indigo-50/30 disabled:opacity-50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#20223A] text-sm font-extrabold text-white">
                {selectedCustomer?.name
                  ? selectedCustomer.name.slice(0, 2).toUpperCase()
                  : "CU"}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="truncate text-xs sm:text-sm font-extrabold text-[#20223A]">
                    {loading
                      ? amritStaticT("Loading customers...")
                      : selectedCustomer?.name || "Select a customer"}
                  </p>
                  {selectedCustomer?.code && (
                    <span className="rounded-md border border-indigo-200/70 bg-indigo-50 px-1.5 py-0.5 text-[9px] font-extrabold text-indigo-700">
                      {selectedCustomer.code}
                    </span>
                  )}
                  {selectedCustomer?.groupName && (
                    <span className="rounded-md border border-[#E6E4DD] bg-white px-1.5 py-0.5 text-[9px] font-bold text-slate-600">
                      {selectedCustomer.groupName}
                    </span>
                  )}
                </div>

                <div className="mt-0.5 flex flex-wrap items-center gap-3 text-[10px] sm:text-[11px] font-medium text-slate-500">
                  {selectedCustomer?.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone size={10} className="text-indigo-600" />
                      {selectedCustomer.phone}
                    </span>
                  )}
                  {selectedCustomer?.area && (
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin size={10} className="text-indigo-600" />
                      {selectedCustomer.area}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <ChevronDown
              size={17}
              className={`shrink-0 text-slate-500 transition-transform duration-200 ${
                dropdownOpen ? "rotate-180 text-indigo-600" : ""
              }`}
            />
          </button>
        </div>

        {/* Group Filter + Prev/Next Customer Switcher */}
        <div className="flex items-center gap-2">
          {groups.length > 0 && (
            <div className="flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-2.5 py-2">
              <Users size={13} className="shrink-0 text-indigo-600" />
              <select
                value={groupFilter}
                onChange={(e) => {
                  setGroupFilter(e.target.value);
                  setDropdownOpen(true);
                }}
                aria-label={amritStaticT("Filter by customer group")}
                className="bg-transparent text-xs font-bold text-[#20223A] outline-none"
              >
                <option value="all">All Groups ({customers.length})</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleStepCustomer(-1)}
              disabled={filteredCustomers.length <= 1}
              title={amritStaticT("Previous customer")}
              aria-label={amritStaticT("Previous customer")}
              className="flex size-9 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>

            <button
              type="button"
              onClick={() => handleStepCustomer(1)}
              disabled={filteredCustomers.length <= 1}
              title={amritStaticT("Next customer")}
              aria-label={amritStaticT("Next customer")}
              className="flex size-9 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Searchable Dropdown List */}
      {dropdownOpen && (
        <div className="absolute left-3.5 right-3.5 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white shadow-2xl sm:left-4 sm:right-4">
          <div className="flex items-center gap-2 border-b border-[#F1EFEA] bg-[#FAF9F5] px-3.5 py-2.5">
            <Search size={15} className="shrink-0 text-indigo-600" />
            <input
              type="text"
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={amritStaticT("Search customer by name, phone, code, or area...")}
              className="min-w-0 flex-1 bg-transparent text-xs font-medium text-[#20223A] outline-none placeholder:text-slate-400"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-[#20223A]"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="max-h-64 divide-y divide-[#F1EFEA] overflow-y-auto">
            {filteredCustomers.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-slate-500">
                No matching customers found.
              </div>
            ) : (
              filteredCustomers.map((cust) => {
                const isSelected =
                  String(cust.id) === String(selectedCustomerId);

                return (
                  <button
                    key={cust.id}
                    type="button"
                    onClick={() => {
                      onSelectCustomer(cust.id);
                      setDropdownOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition ${
                      isSelected
                        ? "bg-indigo-50/70"
                        : "hover:bg-[#FAF9F5]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-xs font-extrabold text-[#20223A]">
                          {cust.name}
                        </span>
                        {cust.code && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600">
                            {cust.code}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[10px] text-slate-500">
                        {[cust.phone, cust.area, cust.groupName]
                          .filter(Boolean)
                          .join(" · ") || "No contact details"}
                      </p>
                    </div>

                    {isSelected && (
                      <Check
                        size={15}
                        className="shrink-0 text-indigo-600"
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
