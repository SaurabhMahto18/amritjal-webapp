import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Wallet,
  MapPin,
  Phone,
  Mail,
  Hash,
  BriefcaseBusiness,
  Edit3,
} from "lucide-react";

import EmployeeSections from "./EmployeeSections";
import { formatINR } from "../utils/payroll";

export default function EmployeeDetail({
  employee,
  onBack,
  onEdit,
  employeesPath = "/employees",
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  if (!employee) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center text-xs font-medium text-slate-500 shadow-2xs sm:text-sm">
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

  const isActive =
    employee.is_active !== false &&
    String(employee.status || "active").toLowerCase() !== "inactive";

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* TOP ACTION BAR: BACK TO EMPLOYEES & EDIT */}
      <div className="flex items-center justify-between gap-2.5">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-indigo-600 shadow-2xs transition hover:bg-indigo-50/60"
          >
            <ArrowLeft size={14} />
            <span>Back to Employees</span>
          </button>
        ) : (
          <Link
            to={employeesPath}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-indigo-600 shadow-2xs transition hover:bg-indigo-50/60"
          >
            <ArrowLeft size={14} />
            <span>Back to Employees</span>
          </Link>
        )}

        {onEdit ? (
          <button
            type="button"
            onClick={() => onEdit(employee)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
          >
            <Edit3 size={13} />
            <span>{amritStaticT("Edit Employee")}</span>
          </button>
        ) : (
          <Link
            to={`${employeesPath}/${encodeURIComponent(employee.id)}/edit`}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
          >
            <Edit3 size={13} />
            <span>{amritStaticT("Edit Employee")}</span>
          </Link>
        )}
      </div>

      {/* DARK SLATE (#161822) EMPLOYEE PROFILE HEADER CARD */}
      <section className="relative overflow-hidden rounded-2xl bg-[#161822] p-4 text-white shadow-sm sm:p-5">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-indigo-500/15 blur-2xl" />

        <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          {/* LEFT: AVATAR + NAME + ROLE + STATUS + CONTACT */}
          <div className="flex min-w-0 items-start gap-3 sm:items-center">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-sm font-extrabold uppercase text-indigo-300 ring-1 ring-inset ring-indigo-400/30">
              {initials}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="truncate text-base font-extrabold tracking-tight text-white sm:text-lg">
                  {employee.name}
                </h2>

                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-[10px] font-bold text-indigo-300 ring-1 ring-inset ring-indigo-400/30">
                  <BriefcaseBusiness size={10} />
                  {role}
                </span>

                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    isActive
                      ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-400/30"
                      : "bg-rose-500/15 text-rose-300 ring-1 ring-inset ring-rose-400/30"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isActive ? "bg-emerald-400" : "bg-rose-400"
                    }`}
                  />
                  {isActive ? amritStaticT("Active") : amritStaticT("Inactive")}
                </span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Phone size={11} className="shrink-0 text-indigo-400" />
                  <span>{employee.phone || "No phone"}</span>
                </span>

                {employee.email && (
                  <span className="inline-flex items-center gap-1 truncate">
                    <Mail size={11} className="shrink-0 text-indigo-400" />
                    <span className="truncate">{employee.email}</span>
                  </span>
                )}

                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
                  <Hash size={10} className="shrink-0 text-slate-500" />
                  <span>
                    {employee.employee_code ||
                      String(employee.id).slice(0, 8).toUpperCase()}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT / BOTTOM: COMPACT METADATA TILES */}
          <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-xs lg:flex lg:shrink-0 lg:items-center lg:gap-3 lg:border-t-0 lg:pt-0">
            <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
              <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                <Calendar size={10} className="shrink-0 text-indigo-400" />{amritStaticT("Joined")}</span>
              <p className="mt-0.5 truncate font-bold text-white">
                {employee.joining_date || "—"}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
              <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                <Wallet size={10} className="shrink-0 text-amber-400" />
                Salary
              </span>
              <p className="mt-0.5 truncate font-extrabold tabular-nums text-amber-400">
                {formatINR(employee.monthly_salary)}
              </p>
            </div>

            <div className="min-w-0 rounded-xl border border-white/10 bg-white/5 px-3 py-2 lg:max-w-[200px]">
              <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                <MapPin size={10} className="shrink-0 text-indigo-400" />{amritStaticT("Address")}</span>
              <p className="mt-0.5 truncate font-semibold text-slate-200">
                {employee.address || "Not added"}
              </p>
            </div>
          </div>
        </div>
      </section>

      <EmployeeSections employee={employee} />
    </div>
  );
}
