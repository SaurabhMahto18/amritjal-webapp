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
  { id: "attendance", label: "Attendance", icon: CalendarDays },
  { id: "performance", label: "Performance", icon: Truck },
  { id: "salary", label: "Salary", icon: Banknote },
  { id: "wallet", label: "Wallet", icon: Wallet },
  { id: "documents", label: "Documents", icon: FileText },
  { id: "activity", label: "Activity", icon: Activity },
];

export default function EmployeeSections({ employee }) {
  const [activeTab, setActiveTab] = useState("attendance");
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  if (!employee?.id) return null;

  const content = {
    attendance: <AttendanceLeaveTab employee={employee} month={month} onMonthChange={setMonth} />,
    performance: <DeliveryPerformanceTab employee={employee} month={month} />,
    salary: <SalaryHistoryTab employee={employee} month={month} />,
    wallet: <EmployeeWalletTab employee={employee} month={month} />,
    documents: <EmployeeDocumentsTab employee={employee} />,
    activity: <EmployeeActivityTab employee={employee} />,
  };

  return (
    <section className="mt-3 min-w-0 space-y-4 pb-24 sm:mt-5 sm:space-y-5 sm:pb-0">
      {/* SECTION TABS - NO SEPARATE MANAGEMENT HEADER */}
    
        <div className="hidden overflow-x-auto pb-0.5 sm:block [scrollbar-width:thin]">
          <div role="tablist" aria-label="Employee sections" className="flex min-w-[680px] flex-nowrap gap-1.5">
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
                  className={`flex min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                    selected
                      ? "border-cyan-700 bg-cyan-700 text-white shadow-sm"
                      : "border-transparent bg-slate-50 text-slate-600 hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon size={15} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
        

      {/* ACTIVE TAB CONTENT */}
      <div
        id={`employee-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`employee-tab-${activeTab}`}
        className="min-w-0"
      >
        {content[activeTab]}
      </div>

      {/* MOBILE FIXED ICON NAVIGATION */}
      <nav
        aria-label="Employee management navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-1.5 pt-2 shadow-[0_-5px_20px_rgba(15,23,42,0.08)] backdrop-blur-md sm:hidden"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 8px)" }}
      >
        <div
          role="tablist"
          aria-label="Employee sections"
          className="mx-auto grid max-w-lg grid-cols-6 gap-0.5"
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const selected = activeTab === id;

            return (
              <button
                key={id}
                type="button"
                role="tab"
                id={`employee-mobile-tab-${id}`}
                aria-label={label}
                aria-selected={selected}
                aria-controls={`employee-panel-${activeTab}`}
                title={label}
                onClick={() => setActiveTab(id)}
                className={`relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 transition ${
                  selected
                    ? "text-cyan-700"
                    : "text-slate-400 active:bg-slate-50 active:text-slate-700"
                }`}
              >
                {selected && (
                  <span className="absolute -top-2 left-1/2 h-0.5 w-7 -translate-x-1/2 rounded-full bg-cyan-700" />
                )}
                <Icon
                  size={21}
                  strokeWidth={selected ? 2.5 : 1.9}
                  aria-hidden="true"
                />
                <span className="sr-only">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </section>
  );
}
