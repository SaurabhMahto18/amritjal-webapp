import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  UserCheck,
  UserX,
  Wallet,
  Plus,
  Search,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  AlertCircle,
  Phone,
  BriefcaseBusiness,
} from "lucide-react";

import { useEmployees } from "../hooks/useEmployees";
import { employeeService } from "../services/employeeService";
import EmployeeForm from "../components/EmployeeForm";
import { formatINR } from "../utils/payroll";

function StatusBadge({ status }) {
  const active = status === "active";
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
        active
          ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/70"
          : "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200/70"
      }`}
    >
      <span
        className={`size-1.5 rounded-full ${
          active ? "bg-emerald-500" : "bg-slate-400"
        }`}
      />
      {status || "Unknown"}
    </span>
  );
}

export default function EmployeesPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const {
    employees = [],
    search,
    setSearch,
    status,
    setStatus,
    loading,
    error,
    refresh,
  } = useEmployees();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);

  const [deletingEmployee, setDeletingEmployee] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Private page SEO metadata
  useEffect(() => {
    const previousTitle = document.title;
    const descriptionSelector = 'meta[name="description"]';
    const robotsSelector = 'meta[name="robots"]';
    const previousDescription = document.head.querySelector(descriptionSelector);
    const previousRobots = document.head.querySelector(robotsSelector);
    const description = previousDescription || document.createElement("meta");
    const robots = previousRobots || document.createElement("meta");
    const oldDescription = previousDescription?.getAttribute("content");
    const oldRobots = previousRobots?.getAttribute("content");

    document.title = "Employees | JalVyapar";
    description.setAttribute("name", "description");
    description.setAttribute(
      "content",
      "Manage employee profiles, fixed monthly salaries, personal expenses and daily jar dispatch in JalVyapar."
    );
    robots.setAttribute("name", "robots");
    robots.setAttribute("content", "noindex, nofollow");

    if (!previousDescription) document.head.appendChild(description);
    if (!previousRobots) document.head.appendChild(robots);

    return () => {
      document.title = previousTitle;
      if (previousDescription) {
        if (oldDescription === null) previousDescription.removeAttribute("content");
        else previousDescription.setAttribute("content", oldDescription || "");
      } else description.remove();

      if (previousRobots) {
        if (oldRobots === null) previousRobots.removeAttribute("content");
        else previousRobots.setAttribute("content", oldRobots || "");
      } else robots.remove();
    };
  }, []);

  const activeEmployees = useMemo(
    () => employees.filter((employee) => employee.status === "active"),
    [employees]
  );

  const inactiveCount = useMemo(
    () => Math.max(0, employees.length - activeEmployees.length),
    [employees.length, activeEmployees.length]
  );

  const monthlySalary = useMemo(
    () =>
      activeEmployees.reduce(
        (total, employee) => total + Number(employee.monthly_salary || 0),
        0
      ),
    [activeEmployees]
  );

  async function saveEmployee(employee) {
    try {
      setSaving(true);
      setSaveError("");
      await employeeService.save(employee);
      setOpen(false);
      setEditing(null);
      await refresh();
    } catch (err) {
      setSaveError(err?.message || "Unable to save employee.");
      throw err;
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeleteEmployee() {
    if (!deletingEmployee) return;
    try {
      setDeleting(true);
      setSaveError("");
      if (typeof employeeService.remove === "function") {
        await employeeService.remove(deletingEmployee.id);
      } else if (typeof employeeService.delete === "function") {
        await employeeService.delete(deletingEmployee.id);
      } else {
        throw new Error("Delete method is not configured in employeeService.");
      }
      setDeletingEmployee(null);
      await refresh();
    } catch (err) {
      setSaveError(err?.message || "Unable to delete employee.");
    } finally {
      setDeleting(false);
    }
  }

  function openAddModal() {
    setEditing(null);
    setSaveError("");
    setOpen(true);
  }

  function openEditModal(employee) {
    setEditing(employee);
    setSaveError("");
    setOpen(true);
  }

  function closeModal() {
    if (saving) return;
    setOpen(false);
    setEditing(null);
    setSaveError("");
  }

  const filteredEmployees = useMemo(() => {
    const term = (search || "").trim().toLowerCase();
    return employees.filter((employee) => {
      const matchesSearch =
        !term ||
        (employee.name || "").toLowerCase().includes(term) ||
        (employee.phone || "").toLowerCase().includes(term) ||
        (employee.role || "").toLowerCase().includes(term);
      const matchesStatus = status === "all" || employee.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [employees, search, status]);

  const hasActiveFilters = Boolean((search || "").trim()) || status !== "all";

  function clearFilters() {
    setSearch("");
    setStatus("all");
  }

  return (
    <main className="min-h-screen bg-[#faf8f5] text-slate-900">
      <div className="mx-auto w-full max-w-[1380px] space-y-2.5 px-3 pb-12 pt-3 sm:space-y-3 sm:px-6 sm:pt-4">
        {/* COMPACT DARK SLATE HEADER */}
        <header data-aj-mobile-summary className="rounded-xl bg-[#161822] px-3 py-2.5 text-white shadow-xs sm:px-4 sm:py-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* LEFT: PAYROLL + INLINE STATS */}
            <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5">
              <div className="flex items-baseline gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Payroll
                </span>
                <span className="text-base font-extrabold tabular-nums text-amber-400 sm:text-lg">
                  {loading ? "—" : formatINR(monthlySalary)}
                </span>
                <span className="hidden text-[11px] text-slate-400 md:inline">
                  / mo
                </span>
              </div>

              <div className="hidden h-4 w-px bg-white/15 sm:block" />

              {/* COMPACT INLINE COUNTS */}
              <div className="flex items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1 text-slate-300">
                  <Users size={12} className="text-indigo-400" />
                  <strong className="tabular-nums text-white">
                    {loading ? "—" : employees.length}
                  </strong>
                  <span className="text-slate-400">{amritStaticT("Total")}</span>
                </span>

                <span className="inline-flex items-center gap-1 text-slate-300">
                  <UserCheck size={12} className="text-emerald-400" />
                  <strong className="tabular-nums text-white">
                    {loading ? "—" : activeEmployees.length}
                  </strong>
                  <span className="text-slate-400">{amritStaticT("Active")}</span>
                </span>

                <span className="inline-flex items-center gap-1 text-slate-300">
                  <UserX size={12} className="text-slate-400" />
                  <strong className="tabular-nums text-white">
                    {loading ? "—" : inactiveCount}
                  </strong>
                  <span className="hidden text-slate-400 xs:inline">{amritStaticT("Inactive")}</span>
                </span>
              </div>
            </div>

            {/* RIGHT: COMPACT ACTION BUTTONS */}
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={refresh}
                disabled={loading}
                aria-label={amritStaticT("Refresh employees")}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/10 disabled:opacity-50 sm:w-auto sm:gap-1.5 sm:px-2.5 sm:text-xs sm:font-medium"
              >
                <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
                <span className="hidden sm:inline">{amritStaticT("Refresh")}</span>
              </button>

              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500 active:scale-[0.98]"
              >
                <Plus size={14} />
                <span>{amritStaticT("Add")}</span>
                <span className="hidden sm:inline">{amritStaticT("Employee")}</span>
              </button>
            </div>
          </div>
        </header>

        {/* EMPLOYEE DIRECTORY PANEL */}
        <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs">
          {/* SEARCH + STATUS FILTER BAR */}
          <div data-aj-mobile-toolbar className="flex items-center gap-2 border-b border-slate-100 p-2.5 sm:p-3">
            <div className="relative min-w-0 flex-1">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                aria-label={amritStaticT("Search employees")}
                placeholder={amritStaticT("Search name, mobile or role...")}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="h-8.5 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-8.5 pr-3 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-600/10 sm:h-9 sm:text-sm"
              />
            </div>

            <select
              aria-label={amritStaticT("Filter by employee status")}
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="h-8.5 shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 sm:h-9 sm:min-w-[130px] sm:px-3"
            >
              <option value="all">{amritStaticT("All Status")}</option>
              <option value="active">{amritStaticT("Active")}</option>
              <option value="inactive">{amritStaticT("Inactive")}</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                aria-label={amritStaticT("Clear filters")}
                className="inline-flex h-8.5 shrink-0 items-center gap-1 rounded-lg bg-indigo-50 px-2.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100 sm:h-9"
              >
                <X size={13} />
                <span className="hidden sm:inline">{amritStaticT("Clear")}</span>
              </button>
            )}
          </div>

          {/* ALERTS */}
          {(error || saveError) && (
            <div
              role="alert"
              className="flex items-center gap-2 border-b border-rose-100 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              <AlertCircle size={14} className="shrink-0 text-rose-600" />
              <span>{saveError || error}</span>
            </div>
          )}

          {/* LOADING STATE */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <RefreshCw size={20} className="animate-spin text-indigo-600" />
              <p className="mt-2 text-xs font-medium text-slate-500">{amritStaticT("Loading employees...")}</p>
            </div>
          ) : filteredEmployees.length === 0 ? (
            /* EMPTY STATE */
            <div className="px-4 py-10 text-center">
              <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Users size={20} />
              </div>
              <h3 className="mt-2.5 text-sm font-bold text-slate-900">
                {employees.length === 0 ? amritStaticT("No employees added yet") : amritStaticT("No matching employees")}
              </h3>
              <p className="mx-auto mt-1 max-w-xs text-xs text-slate-500">
                {employees.length === 0
                  ? "Add your first staff member to manage payroll and jar dispatch."
                  : "Try adjusting your search keywords or status filter."}
              </p>
              {employees.length === 0 ? (
                <button
                  type="button"
                  onClick={openAddModal}
                  className="mt-3.5 inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                >
                  <Plus size={14} />
                  <span>{amritStaticT("Add Employee")}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-3 text-xs font-semibold text-indigo-600 hover:underline"
                >{amritStaticT("Reset filters")}</button>
              )}
            </div>
          ) : (
            <>
              {/* MOBILE LIST VIEW */}
              <ResponsiveOnly at="sm" wide={false}>{()=>(<div data-jv-motion-list="true" className="divide-y divide-slate-100 sm:hidden">
                {filteredEmployees.map((employee) => (
                  <article
                    key={employee.id}
                    className="flex items-center gap-2.5 px-3 py-2.5 transition active:bg-slate-50"
                  >
                    <Link
                      to={`/employees/${employee.id}`}
                      className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold uppercase text-indigo-600"
                    >
                      {(employee.name || "E").trim().charAt(0)}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <Link
                          to={`/employees/${employee.id}`}
                          className="truncate text-[13px] font-bold text-slate-900 hover:text-indigo-600"
                        >
                          {employee.name}
                        </Link>
                        <StatusBadge status={employee.status} />
                      </div>

                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="truncate capitalize">
                          {(employee.role || "Staff").replaceAll("_", " ")}
                        </span>
                        <span>•</span>
                        <span className="shrink-0 font-semibold tabular-nums text-slate-700">
                          {formatINR(employee.monthly_salary)}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(employee)}
                        aria-label={`Edit ${employee.name}`}
                        title={amritStaticT("Edit")}
                        className="flex size-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingEmployee(employee)}
                        aria-label={`Delete ${employee.name}`}
                        title={amritStaticT("Delete")}
                        className="flex size-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-rose-600 transition hover:border-rose-200 hover:bg-rose-50"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>)}</ResponsiveOnly>

              {/* DESKTOP TABLE VIEW */}
              <ResponsiveOnly at="sm" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">{amritStaticT("Employee")}</th>
                      <th className="px-4 py-2.5">{amritStaticT("Mobile")}</th>
                      <th className="px-4 py-2.5">{amritStaticT("Role")}</th>
                      <th className="px-4 py-2.5">{amritStaticT("Monthly Salary")}</th>
                      <th className="px-4 py-2.5">{amritStaticT("Status")}</th>
                      <th className="px-4 py-2.5 text-right">{amritStaticT("Actions")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredEmployees.map((employee) => (
                      <tr
                        key={employee.id}
                        className="transition hover:bg-indigo-50/30"
                      >
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <Link
                              to={`/employees/${employee.id}`}
                              className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold uppercase text-indigo-600"
                            >
                              {(employee.name || "E").trim().charAt(0)}
                            </Link>
                            <Link
                              to={`/employees/${employee.id}`}
                              className="text-xs font-semibold text-slate-900 transition hover:text-indigo-600 sm:text-sm"
                            >
                              {employee.name}
                            </Link>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <Phone size={12} className="text-slate-400" />
                            {employee.phone || "—"}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-xs capitalize text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <BriefcaseBusiness size={12} className="text-slate-400" />
                            {(employee.role || "—").replaceAll("_", " ")}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-xs font-bold tabular-nums text-slate-900">
                          {formatINR(employee.monthly_salary)}
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge status={employee.status} />
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(employee)}
                              aria-label={`Edit ${employee.name}`}
                              title={amritStaticT("Edit")}
                              className="flex size-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingEmployee(employee)}
                              aria-label={`Delete ${employee.name}`}
                              title={amritStaticT("Delete")}
                              className="flex size-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-rose-600 transition hover:border-rose-200 hover:bg-rose-50"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>)}</ResponsiveOnly>
            </>
          )}

          {/* TABLE FOOTER */}
          {!loading && filteredEmployees.length > 0 && (
            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-3 py-2 text-[11px] text-slate-500 sm:px-4">
              <span>{amritStaticT("Showing") + " "}<strong className="text-slate-700">{filteredEmployees.length}</strong>{" " + amritStaticT("of")}{" "}
                <strong className="text-slate-700">{employees.length}</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <Wallet size={11} className="text-indigo-600" />
                Staff Directory
              </span>
            </div>
          )}
        </section>
      </div>

      {/* ADD / EDIT EMPLOYEE MODAL */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-xs sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:max-w-2xl sm:rounded-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-[#161822] px-4 py-3 text-white sm:px-5">
              <div className="min-w-0">
                <h2 className="text-sm font-bold sm:text-base">
                  {editing ? amritStaticT("Edit Employee") : amritStaticT("Add Employee")}
                </h2>
                <p className="text-[11px] text-slate-400">
                  Staff profile and fixed monthly salary
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label={amritStaticT("Close modal")}
                className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-50"
              >
                <X size={15} />
              </button>
            </div>

            {saveError && (
              <div
                role="alert"
                className="mx-4 mt-3 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 sm:mx-5"
              >
                <AlertCircle size={14} className="shrink-0 text-rose-600" />
                <span>{saveError}</span>
              </div>
            )}

            <div className="p-3.5 sm:p-5">
              <EmployeeForm
                employee={editing}
                onSave={saveEmployee}
                onCancel={closeModal}
              />
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingEmployee && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-xs sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleting) {
              setDeletingEmployee(null);
            }
          }}
        >
          <div className="w-full rounded-t-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:max-w-sm sm:rounded-2xl sm:p-5">
            <div className="flex items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <Trash2 size={17} />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-bold text-slate-900">{amritStaticT("Delete Employee")}</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Are you sure you want to delete{" "}
                  <strong className="text-slate-800">{deletingEmployee.name}</strong>? This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeletingEmployee(null)}
                className="h-8.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >{amritStaticT("Cancel")}</button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDeleteEmployee}
                className="inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
              >
                {deleting ? amritStaticT("Deleting...") : amritStaticT("Delete")}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
