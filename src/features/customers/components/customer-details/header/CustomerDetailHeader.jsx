import { useLanguage as useAmritStaticLanguage } from "../../../../../i18n/LanguageProvider";
import {
  CalendarDays,
  CreditCard,
  Droplets,
  LayoutList,
  Pencil,
  ReceiptText,
  Sun,
  Truck,
  UserRound,
  Wallet,
  Clock3,
  CircleCheck,
} from "lucide-react";
import { Link } from "react-router-dom";

const TABS = [
  { id: "overview", label: "Details", icon: UserRound },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "invoices", label: "Invoices", icon: ReceiptText },
  { id: "monthly-card", label: "Monthly Card", icon: CalendarDays },
  { id: "deliveries", label: "Delivery", icon: Truck },
  { id: "ledger", label: "Ledger", icon: LayoutList },
  { id: "leaves", label: "Leaves", icon: Sun },
];

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

const formatCurrency = (value) =>
  currencyFormatter.format(Number(value) || 0);

function Metric({ label, value, icon: Icon, tone = "indigo" }) {
  const tones = {
    indigo: {
      icon: "bg-indigo-100/80 text-indigo-700 ring-indigo-200/60",
      value: "text-indigo-950",
      card: "border-indigo-200/70 bg-gradient-to-br from-[#EEF0FF]/75 to-white",
    },
    rose: {
      icon: "bg-rose-100/80 text-rose-700 ring-rose-200/60",
      value: "text-rose-700",
      card: "border-rose-200/70 bg-gradient-to-br from-rose-50/75 to-white",
    },
    amber: {
      icon: "bg-amber-100/80 text-amber-800 ring-amber-200/60",
      value: "text-amber-900",
      card: "border-amber-200/70 bg-gradient-to-br from-amber-50/75 to-white",
    },
    emerald: {
      icon: "bg-emerald-100/80 text-emerald-700 ring-emerald-200/60",
      value: "text-emerald-800",
      card: "border-emerald-200/80 bg-gradient-to-br from-emerald-50/85 to-white",
    },
  };

  const palette = tones[tone] || tones.indigo;

  return (
    <div
      className={`min-w-0 rounded-xl border p-2 transition-all duration-200 sm:rounded-2xl sm:p-3 ${palette.card}`}
    >
      <div className="flex min-w-0 items-center justify-between gap-1">
        <span className="min-w-0 truncate text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {label}
        </span>
        <span
          className={`flex size-5 sm:size-7 shrink-0 items-center justify-center rounded-lg ring-1 ${palette.icon}`}
        >
          <Icon
            size={11}
            strokeWidth={2.1}
            aria-hidden="true"
            className="sm:size-[14px]"
          />
        </span>
      </div>
      <p
        className={`mt-1.5 truncate text-[12px] sm:text-lg lg:text-xl font-extrabold leading-tight tabular-nums ${palette.value}`}
      >
        {value}
      </p>
    </div>
  );
}

export default function CustomerDetailHeader({
  customer,
  activeTab = "overview",
  onTabChange,
  balanceJars = 0,
  dueAmount = 0,
  advanceAmount = 0,
  isAdvance = false,
  dueLabel,
  pastDue = 0,
  currentDue = 0,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  if (!customer) return null;

  const editPath = `/customers/${customer.id}/edit`;

  const numericDue = Number(dueAmount) || 0;
  const numericAdvance = Number(advanceAmount) || 0;
  const hasAdvance = Boolean(isAdvance) || numericAdvance > 0 || numericDue < 0;
  const resolvedAdvance =
    numericAdvance > 0 ? numericAdvance : Math.abs(numericDue);
  const resolvedDue = Math.max(0, numericDue);

  return (
    <div className="w-full min-w-0 space-y-2.5 sm:space-y-4 font-sans text-[#20223A]">
      {/* Account summary belongs to the Details tab only */}
      {activeTab === "overview" && (
        <section
          aria-label={amritStaticT("Customer account summary")}
          className="w-full min-w-0 rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-5"
        >
          <div className="mb-2.5 flex items-center justify-between gap-2.5 sm:mb-3.5 sm:gap-3">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <span className="flex size-8 sm:size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
                <Wallet
                  size={16}
                  aria-hidden="true"
                  className="sm:size-[18px]"
                />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[13px] sm:text-base font-extrabold tracking-tight text-[#20223A]">{amritStaticT("Account Summary")}</h2>
                  {hasAdvance && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 tabular-nums">
                      <CircleCheck size={11} aria-hidden="true" />
                      <span>Advance +{formatCurrency(resolvedAdvance)}</span>
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-[10px] sm:text-xs text-slate-500">
                  {customer.name
                    ? `Financial overview · ${customer.name}`
                    : "Customer financial overview"}
                </p>
              </div>
            </div>

            <Link
              to={editPath}
              title="Edit customer"
              aria-label="Edit customer"
              className="inline-flex size-8 sm:size-9 shrink-0 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-slate-600 transition-all duration-200 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 active:scale-95 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              <Pencil
                size={14}
                aria-hidden="true"
                className="sm:size-[15px]"
              />
            </Link>
          </div>

          <div className="grid grid-cols-4 gap-1.5 sm:gap-3">
            <Metric
              label="Balance Jar"
              value={Number(balanceJars) || 0}
              icon={Droplets}
              tone="indigo"
            />
            {hasAdvance ? (
              <Metric
                label={dueLabel || "Advance Paid"}
                value={`+${formatCurrency(resolvedAdvance)}`}
                icon={CircleCheck}
                tone="emerald"
              />
            ) : (
              <Metric
                label={dueLabel || "Due Amount"}
                value={formatCurrency(resolvedDue)}
                icon={Wallet}
                tone="rose"
              />
            )}
            <Metric
              label="Past Due"
              value={formatCurrency(pastDue)}
              icon={Clock3}
              tone="amber"
            />
            <Metric
              label="Current Due"
              value={formatCurrency(currentDue)}
              icon={CalendarDays}
              tone="emerald"
            />
          </div>
        </section>
      )}

      {/* Mobile: fixed icon-only primary navigation. Tablet/Desktop: inline icon + label tabs */}
      <nav
        aria-label={amritStaticT("Customer sections")}
        className="fixed inset-x-0 bottom-0 z-[100] w-full border-t border-[#E6E4DD] bg-white/95 px-1.5 pt-1.5 pb-[calc(env(safe-area-inset-bottom)+0.375rem)] shadow-[0_-8px_24px_rgba(32,34,58,0.1)] backdrop-blur-md sm:static sm:overflow-x-auto sm:rounded-2xl sm:border sm:border-[#E6E4DD] sm:bg-white sm:p-1.5 sm:shadow-[0_6px_22px_rgba(32,34,58,0.04)] sm:backdrop-blur-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="grid grid-cols-7 items-center gap-1 sm:flex sm:w-full sm:min-w-max sm:gap-1 sm:rounded-xl sm:bg-[#FAF9F5] sm:p-1">
          {TABS.map(({ id, label, icon: Icon }) => {
            const selected = activeTab === id;

            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange?.(id)}
                aria-label={label}
                aria-current={selected ? "page" : undefined}
                title={label}
                className={`group flex min-h-11 min-w-0 flex-col items-center justify-center rounded-xl px-1 py-1.5 transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:min-h-10 sm:shrink-0 sm:flex-row sm:gap-2 sm:px-3.5 sm:py-2 ${
                  selected
                    ? "bg-[#20223A] text-white shadow-xs"
                    : "text-slate-600 hover:bg-white/90 hover:text-[#20223A]"
                }`}
              >
                <Icon
                  size={19}
                  strokeWidth={2}
                  aria-hidden="true"
                  className={`shrink-0 transition-colors sm:size-[16px] ${
                    selected
                      ? "text-indigo-300"
                      : "text-slate-500 group-hover:text-indigo-600"
                  }`}
                />
                <span className="hidden truncate text-xs lg:text-[13px] font-bold sm:inline">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
