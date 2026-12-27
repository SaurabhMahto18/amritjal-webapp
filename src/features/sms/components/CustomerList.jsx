import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { Users, UserSearch } from "lucide-react";
import CustomerListItem from "./CustomerListItem";
import CustomerPagination from "./CustomerPagination";

export default function CustomerList({
  customers = [],
  selectedCustomerId,
  onSelect,
  page = 1,
  totalPages = 1,
  totalCustomers = 0,
  onPageChange,
  loading = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <section className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
      {/* HEADER */}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F1423] text-indigo-400">
            <Users size={15} />
          </div>
          <div>
            <h2 className="text-xs font-bold tracking-wider text-slate-800 uppercase">{amritStaticT("Customer Directory")}</h2>
          </div>
        </div>

        <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-600">
          {totalCustomers} total
        </span>
      </div>

      {/* CUSTOMER LIST */}
      <div className="max-h-[580px] min-h-[240px] flex-1 space-y-1.5 overflow-y-auto p-2.5">
        {loading ? (
          <div className="space-y-2 p-1">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div
                key={item}
                className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"
              >
                <div className="h-9 w-9 shrink-0 animate-pulse rounded-xl bg-slate-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-2/3 animate-pulse rounded bg-slate-100" />
                  <div className="h-2.5 w-1/2 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : customers.length === 0 ? (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center px-4 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <UserSearch size={22} />
            </div>
            <p className="mt-3 text-sm font-bold text-slate-800">{amritStaticT("No customers found")}</p>
            <p className="mt-1 max-w-[220px] text-xs text-slate-400">
              Try clearing your search query or switching customer groups.
            </p>
          </div>
        ) : (
          customers.map((customer) => (
            <CustomerListItem
              key={customer.id}
              customer={customer}
              selected={
                selectedCustomerId != null &&
                String(selectedCustomerId) === String(customer.id)
              }
              onClick={() => onSelect?.(customer)}
            />
          ))
        )}
      </div>

      {/* PAGINATION */}
      {!loading && customers.length > 0 && (
        <div className="shrink-0 border-t border-slate-100 bg-slate-50/70">
          <CustomerPagination
            page={page}
            totalPages={totalPages}
            totalCustomers={totalCustomers}
            onPageChange={onPageChange}
          />
        </div>
      )}
    </section>
  );
}
