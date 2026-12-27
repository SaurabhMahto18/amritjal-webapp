import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useState } from "react";
import {
  CalendarDays,
  Truck,
  Wallet,
  FileText,
  Activity,
  Banknote,
} from "lucide-react";

import AttendanceLeaveTab from "./AttendanceLeaveTab";
import DeliveryPerformanceTab from "./DeliveryPerformanceTab";
import SalaryHistoryTab from "./SalaryHistoryTab";
import EmployeeWalletTab from "./EmployeeWalletTab";
import EmployeeDocumentsTab from "./EmployeeDocumentsTab";
import EmployeeActivityTab from "./EmployeeActivityTab";

const TABS = [
  { id: "attendance", label: "Attendance", short: "Attend.", icon: CalendarDays, usesMonth: true },
  { id: "performance", label: "Performance", short: "Trips", icon: Truck, usesMonth: true },
  { id: "salary", label: "Salary", short: "Salary", icon: Banknote, usesMonth: true },
  { id: "wallet", label: "Wallet", short: "Wallet", icon: Wallet, usesMonth: true },
  { id: "documents", label: "Documents", short: "Docs", icon: FileText, usesMonth: false },
  { id: "activity", label: "Activity", short: "Logs", icon: Activity, usesMonth: false },
];

export default function EmployeeSections({ employee }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [activeTab, setActiveTab] = useState("attendance");
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  if (!employee?.id) return null;

  const activeMeta = TABS.find((t) => t.id === activeTab);

  const content = {
    attendance: (
      <AttendanceLeaveTab
        employee={employee}
        month={month}
        onMonthChange={setMonth}
      />
    ),
    performance: <DeliveryPerformanceTab employee={employee} month={month} />,
    salary: <SalaryHistoryTab employee={employee} month={month} />,
    wallet: <EmployeeWalletTab employee={employee} month={month} />,
    documents: <EmployeeDocumentsTab employee={employee} />,
    activity: <EmployeeActivityTab employee={employee} />,
  };

  return (
    <section className="mt-3 min-w-0 space-y-3.5 pb-20 sm:mt-4 sm:space-y-4 sm:pb-6">
      {/* DESKTOP TAB BAR + SHARED MONTH PICKER */}
      <div className="hidden items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-2xs sm:flex">
        <div
          role="tablist"
          aria-label={amritStaticT("Employee sections")}
          className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const selected = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                id={`employee-tab-${id}`}
                aria-selected={selected}
                aria-controls={`employee-panel-${id}`}
                onClick={() => setActiveTab(id)}
                className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition ${
                  selected
                    ? "bg-indigo-600 text-white shadow-2xs"
                    : "text-slate-600 hover:bg-[#faf8f5] hover:text-slate-900"
                }`}
              >
                <Icon size={14} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {activeMeta?.usesMonth && (
          <input
            type="month"
            aria-label={amritStaticT("Filter section month")}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="h-9 shrink-0 rounded-xl border border-slate-200/90 bg-[#faf8f5]/80 px-2.5 text-xs font-semibold text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10"
          />
        )}
      </div>

      {/* MOBILE COMPACT MONTH STRIP (SHOWN WHEN ACTIVE TAB USES MONTH) */}
      {activeMeta?.usesMonth && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-3 py-2 shadow-2xs sm:hidden">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {activeMeta.label} Period
          </span>
          <input
            type="month"
            aria-label={amritStaticT("Filter section month")}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="h-8 rounded-lg border border-slate-200/90 bg-[#faf8f5] px-2 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500"
          />
        </div>
      )}

      {/* ACTIVE TAB PANEL */}
      <div
        id={`employee-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`employee-tab-${activeTab}`}
        className="min-w-0"
      >
        {content[activeTab]}
      </div>

      {/* MOBILE FIXED BOTTOM NAVIGATION */}
      <nav
        aria-label={amritStaticT("Employee management navigation")}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 px-1.5 pt-1.5 shadow-[0_-4px_20px_rgba(22,24,34,0.06)] backdrop-blur-md sm:hidden"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 6px)" }}
      >
        <div
          role="tablist"
          aria-label={amritStaticT("Employee sections")}
          className="mx-auto grid max-w-lg grid-cols-6 gap-0.5"
        >
          {TABS.map(({ id, label, short, icon: Icon }) => {
            const selected = activeTab === id;

            return (
              <button
                key={id}
                type="button"
                role="tab"
                id={`employee-mobile-tab-${id}`}
                aria-label={label}
                aria-selected={selected}
                aria-controls={`employee-panel-${id}`}
                title={label}
                onClick={() => setActiveTab(id)}
                className={`relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 transition ${
                  selected
                    ? "bg-indigo-50/80 text-indigo-600"
                    : "text-slate-400 active:bg-slate-50 active:text-slate-700"
                }`}
              >
                {selected && (
                  <span className="absolute -top-1.5 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-indigo-600" />
                )}
                <Icon
                  size={18}
                  strokeWidth={selected ? 2.4 : 1.9}
                  aria-hidden="true"
                />
                <span
                  className={`truncate text-[9px] font-bold ${
                    selected ? "text-indigo-600" : "text-slate-500"
                  }`}
                >
                  {short}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </section>
  );
}
