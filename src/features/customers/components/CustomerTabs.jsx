import { useEffect, useRef } from "react";
import {
  UserRound,
  Truck,
  CreditCard,
  BookOpen,
  ReceiptText,
  CalendarDays,
  Sun,
  Scale,
} from "lucide-react";

const DEFAULT_TABS = [
  { id: "overview", label: "Details", icon: UserRound },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "invoices", label: "Invoices", icon: ReceiptText },
  { id: "monthly-card", label: "Monthly Card", icon: CalendarDays },
  { id: "deliveries", label: "Delivery", icon: Truck },
  { id: "ledger", label: "Ledger", icon: BookOpen },
  { id: "leaves", label: "Leaves", icon: Sun },
  {
    id: "unbalance-products",
    label: "Unbalance Products",
    icon: Scale,
  },
];

export default function CustomerTabs({
  activeTab = "overview",
  onChange,
  tabs = DEFAULT_TABS,
}) {
  const navRef = useRef(null);

  // Smoothly scroll the active tab into view on mobile/tablet
  useEffect(() => {
    const container = navRef.current;
    if (!container) return;

    const activeEl = container.querySelector('[aria-selected="true"]');
    if (activeEl && typeof activeEl.scrollIntoView === "function") {
      activeEl.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [activeTab]);

  return (
    <div className="w-full rounded-2xl border border-[#E6E4DD] bg-white p-1.5 shadow-[0_6px_22px_rgba(32,34,58,0.04)]">
      <nav
        ref={navRef}
        role="tablist"
        aria-label="Customer sections"
        className="flex w-full items-center gap-1 overflow-x-auto overscroll-x-contain rounded-xl bg-[#FAF9F5] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon || UserRound;
          const isActive = activeTab === tab.id;
          const badgeValue = tab.count ?? tab.badge;

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange?.(tab.id)}
              className={`group inline-flex min-h-9 sm:min-h-10 shrink-0 items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-xs sm:px-3.5 sm:py-2 sm:text-[13px] font-bold transition-all duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 ${
                isActive
                  ? "bg-[#20223A] text-white shadow-xs"
                  : "bg-transparent text-slate-600 hover:bg-white/80 hover:text-[#20223A]"
              }`}
            >
              <Icon
                size={15}
                strokeWidth={2}
                aria-hidden="true"
                className={`shrink-0 transition-colors duration-200 sm:size-4 ${
                  isActive
                    ? "text-indigo-300"
                    : "text-slate-400 group-hover:text-indigo-600"
                }`}
              />
              <span>{tab.label}</span>

              {badgeValue != null && badgeValue !== "" && (
                <span
                  className={`ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] font-extrabold tabular-nums ${
                    isActive
                      ? "bg-indigo-500/30 text-indigo-100"
                      : "bg-white text-slate-600 border border-[#E6E4DD]"
                  }`}
                >
                  {badgeValue}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
