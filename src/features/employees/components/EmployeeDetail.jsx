import EmployeeSections from "./EmployeeSections";
import { formatINR } from "../utils/payroll";

export default function EmployeeDetail({ employee }) {
  if (!employee) {
    return (
      <div className="border border-slate-200 bg-white p-4 text-center text-sm text-slate-500">
        Employee information not available.
      </div>
    );
  }

  const role = (employee.role || "employee")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  const initials = (employee.name || "E")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* MINIMIZED EMPLOYEE PROFILE */}
      <section className="border border-slate-200 bg-white px-3 py-3 shadow-sm sm:px-4 sm:py-3.5">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center bg-cyan-50 text-sm font-bold text-cyan-700 sm:size-11">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base">{employee.name}</h2>
              <span className="bg-cyan-50 px-2 py-0.5 text-[10px] font-semibold text-cyan-700">{role}</span>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-slate-500">{employee.phone || "Phone not available"}</p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-2.5">
          <div className="min-w-0">
            <p className="text-[9px] font-medium uppercase tracking-wide text-slate-400">Joined</p>
            <p className="mt-0.5 truncate text-[11px] font-semibold text-slate-800">{employee.joining_date || "—"}</p>
          </div>
          <div className="min-w-0">
            <p className="text-[9px] font-medium uppercase tracking-wide text-slate-400">Monthly salary</p>
            <p className="mt-0.5 truncate text-[11px] font-bold text-slate-900">{formatINR(employee.monthly_salary)}</p>
          </div>
          <div className="min-w-0">
            <p className="text-[9px] font-medium uppercase tracking-wide text-slate-400">Address</p>
            <p className="mt-0.5 truncate text-[11px] font-semibold text-slate-800">{employee.address || "Not added"}</p>
          </div>
        </div>
      </section>

      <EmployeeSections employee={employee} />
    </div>
  );
}
