import { useLanguage as useAmritStaticLanguage } from "../../../../../i18n/LanguageProvider";
import { useEffect, useRef } from "react";
import {
  UserRound,
  Package,
  Wallet,
  Truck,
  CreditCard,
  ReceiptText,
  MessageSquare,
  ShieldCheck,
  Droplets,
  QrCode,
  UserPlus,
  ChevronRight,
} from "lucide-react";

const MENU_ITEMS = [
  {
    id: "Profile",
    label: "Customer Profile",
    description: "Update customer basic details",
    icon: UserRound,
  },
  {
    id: "Products",
    label: "Customer Product",
    description: "Manage assigned products and rates",
    icon: Package,
  },
  {
    id: "Opening Amount",
    label: "Opening Amount",
    description: "Initial customer account balance",
    icon: Wallet,
  },
  {
    id: "Opening Delivery",
    label: "Opening Delivery",
    description: "Previous delivery records",
    icon: Truck,
  },
  {
    id: "Security Deposit",
    label: "Security Deposit",
    description: "Manage refundable deposit",
    icon: CreditCard,
  },
  {
    id: "Invoice Preference",
    label: "Customer Invoice Preference",
    description: "Configure invoice preferences",
    icon: ReceiptText,
  },
  {
    id: "Message Settings",
    label: "Message Settings",
    description: "Customer message preferences",
    icon: MessageSquare,
  },
  {
    id: "Warn / Block",
    label: "Warn / Block",
    description: "Manage delivery restrictions",
    icon: ShieldCheck,
  },
  {
    id: "Unbalanced Products",
    label: "Unbalanced Products",
    description: "Outstanding empty containers",
    icon: Droplets,
  },
  {
    id: "Customer QR Code",
    label: "Customer QR Code",
    description: "View customer QR code",
    icon: QrCode,
  },
  {
    id: "Invite",
    label: "Invite to Customer App",
    description: "Invite customer to the application",
    icon: UserPlus,
  },
];

export default function CustomerDetailSidebar({
  activeSection = "Profile",
  onChange,
  items = MENU_ITEMS,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const navRef = useRef(null);

  // Smoothly scroll the active item into view on mobile/tablet horizontal strip
  useEffect(() => {
    const container = navRef.current;
    if (!container) return;

    const activeEl = container.querySelector('[aria-current="page"]');
    if (activeEl && typeof activeEl.scrollIntoView === "function") {
      activeEl.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [activeSection]);

  return (
    <aside
      aria-label={amritStaticT("Customer settings navigation")}
      className="w-full min-w-0 overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)] font-sans text-[#20223A]"
    >
      <div className="border-b border-[#F1EFEA] bg-[#FAF9F5]/70 px-3.5 py-2.5 sm:px-5 sm:py-3.5">
        <h2 className="text-xs sm:text-sm font-extrabold tracking-tight text-[#20223A]">{amritStaticT("Customer Settings")}</h2>
        <p className="mt-0.5 hidden text-[11px] text-slate-500 lg:block">
          Manage profile, pricing & preferences
        </p>
      </div>

      {/* Mobile/Tablet: compact horizontal pill strip. Desktop (lg+): vertical animated list */}
      <nav
        ref={navRef}
        aria-label={amritStaticT("Customer settings")}
        className="flex gap-1.5 overflow-x-auto overscroll-x-contain p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2 sm:p-3 lg:flex-col lg:gap-0 lg:overflow-visible lg:p-0 lg:divide-y lg:divide-[#F1EFEA]"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        {items.map((item) => {
          const Icon = item.icon || UserRound;
          const selected = activeSection === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange?.(item.id)}
              aria-current={selected ? "page" : undefined}
              title={item.label}
              className={`group relative flex min-w-[80px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-center transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:min-w-[94px] sm:px-3 sm:py-2.5 lg:w-full lg:min-w-0 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-none lg:border-0 lg:px-4 lg:py-3 lg:text-left lg:active:scale-100 ${
                selected
                  ? "border-[#20223A] bg-[#20223A] text-white shadow-xs lg:border-transparent lg:bg-indigo-50/75 lg:text-[#20223A] lg:shadow-none"
                  : "border-[#ECEAE2] bg-[#FAF9F5] text-slate-700 hover:bg-white lg:border-transparent lg:bg-white lg:hover:bg-[#FAF9F5]"
              }`}
            >
              {/* Active left accent bar on desktop */}
              <span
                aria-hidden="true"
                className={`hidden lg:block absolute inset-y-2 left-0 w-1 rounded-r-full bg-indigo-600 transition-all duration-200 ${
                  selected
                    ? "opacity-100 scale-y-100"
                    : "opacity-0 scale-y-50"
                }`}
              />

              <span
                className={`flex size-7 shrink-0 items-center justify-center rounded-lg transition-all duration-200 sm:size-8 lg:size-9 lg:rounded-xl ${
                  selected
                    ? "bg-white/15 text-indigo-200 scale-105 lg:bg-indigo-600 lg:text-white lg:shadow-xs"
                    : "bg-white text-slate-500 ring-1 ring-[#ECEAE2] group-hover:scale-105 group-hover:text-indigo-600 lg:bg-[#FAF9F5]"
                }`}
              >
                <Icon
                  size={15}
                  strokeWidth={2}
                  aria-hidden="true"
                  className="sm:size-4 lg:size-[17px]"
                />
              </span>

              <span className="min-w-0 lg:flex-1">
                <span
                  className={`block max-w-[78px] truncate text-[10px] font-bold leading-tight transition-colors sm:max-w-[92px] sm:text-[11px] lg:max-w-none lg:text-[13px] ${
                    selected
                      ? "text-white lg:text-indigo-950"
                      : "text-[#20223A]"
                  }`}
                >
                  {item.label}
                </span>

                <span className="mt-0.5 hidden text-[11px] leading-4 text-slate-500 lg:block">
                  {item.description}
                </span>
              </span>

              <ChevronRight
                size={15}
                aria-hidden="true"
                className={`hidden shrink-0 transition-all duration-200 lg:block ${
                  selected
                    ? "translate-x-0.5 text-indigo-600"
                    : "text-slate-300 group-hover:translate-x-0.5 group-hover:text-slate-500"
                }`}
              />
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
