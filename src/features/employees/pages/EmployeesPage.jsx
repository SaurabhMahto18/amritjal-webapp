import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  UserCheck,
  Wallet,
  Plus,
  Search,
  Pencil,
  RefreshCw,
  X,
  AlertCircle,
  ChevronRight,
  BriefcaseBusiness,
  Phone,
} from "lucide-react";

import { useEmployees } from "../hooks/useEmployees";
import { employeeService } from "../services/employeeService";
import EmployeeForm from "../components/EmployeeForm";
import { formatINR } from "../utils/payroll";

function SummaryItem({ icon: Icon, label, value, tone }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#E2EAED] bg-white px-2.5 py-2.5 sm:gap-3 sm:px-3.5 sm:py-3">
      <div className={`flex size-8 shrink-0 items-center justify-center rounded-lg sm:size-9 ${tone}`}>
        <Icon size={17} />
      </div>
      <div className="min-w-0">
        <p className="truncate text-[9px] font-semibold uppercase tracking-wide text-[#8295A0] sm:text-[10px]">
          {label}
        </p>
        <p className="mt-0.5 truncate text-sm font-bold text-[#153747] sm:text-lg">
          {value}
        </p>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const active = status === "active";
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-1 text-[9px] font-semibold capitalize sm:text-[10px] ${
      active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
    }`}>
      <span className={`size-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"}`} />
      {status || "Unknown"}
    </span>
  );
}

export default function EmployeesPage() {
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

  // Private page SEO metadata.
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

    document.title = "Employees | Amrit Jal";
    description.setAttribute("name", "description");
    description.setAttribute(
      "content",
      "Manage employee profiles, fixed monthly salaries, personal expenses and daily jar dispatch in Amrit Jal."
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

  const monthlySalary = useMemo(
    () => activeEmployees.reduce(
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
    <main className="min-h-screen bg-[#F3F7F8] text-[#153747]">
      <div className="mx-auto max-w-[1450px] space-y-3 px-3 py-3 pb-8 sm:space-y-4 sm:px-5 sm:py-5 lg:px-7">

        {/* COMPACT SUMMARY */}
        <section className="grid grid-cols-3 gap-1.5 sm:gap-3">
          <SummaryItem
            icon={Users}
            label="Employees"
            value={employees.length}
            tone="bg-slate-100 text-slate-600"
          />
          <SummaryItem
            icon={UserCheck}
            label="Active"
            value={activeEmployees.length}
            tone="bg-emerald-50 text-emerald-700"
          />
          <SummaryItem
            icon={Wallet}
            label="Monthly salary"
            value={formatINR(monthlySalary)}
            tone="bg-cyan-50 text-cyan-700"
          />
        </section>

        {/* EMPLOYEE LIST PANEL */}
        <section className="overflow-hidden rounded-xl border border-[#DFE8EB] bg-white shadow-[0_2px_8px_rgba(21,55,71,0.04)]">
          {/* SEARCH + FILTER */}
          <div className="flex flex-col gap-2 border-b border-[#EAF0F2] p-2.5 sm:flex-row sm:items-center sm:p-3.5">
            <div className="relative min-w-0 flex-1">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#91A2AA]"
              />
              <input
                type="search"
                aria-label="Search employees"
                placeholder="Search name, mobile or role..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="h-9 w-full rounded-lg border border-[#E0E9EC] bg-[#FAFCFC] pl-9 pr-3 text-xs outline-none transition placeholder:text-[#9AAAB1] focus:border-[#087F8C] focus:bg-white focus:ring-2 focus:ring-[#087F8C]/10 sm:h-10 sm:text-sm"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Filter by employee status"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className="h-9 min-w-0 flex-1 rounded-lg border border-[#E0E9EC] bg-white px-2.5 text-xs text-[#526B77] outline-none focus:border-[#087F8C] sm:h-10 sm:min-w-[145px] sm:flex-none sm:px-3 sm:text-sm"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="h-9 shrink-0 rounded-lg px-2.5 text-[11px] font-semibold text-[#087F8C] hover:bg-[#EAF7F6] sm:h-10 sm:text-xs"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {(error || saveError) && (
            <div
              role="alert"
              className="flex items-start gap-2 border-b border-red-100 bg-red-50 px-3 py-2.5 text-xs text-red-700"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{saveError || error}</span>
            </div>
          )}

          {/* LOADING */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <RefreshCw size={23} className="animate-spin text-[#087F8C]" />
              <p className="mt-2.5 text-xs font-medium text-[#8295A0]">
                Loading employees...
              </p>
            </div>
          ) : filteredEmployees.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-[#EAF5F4] text-[#087F8C]">
                <Users size={23} />
              </div>
              <h3 className="mt-3 text-sm font-bold text-[#153747]">
                {employees.length === 0 ? "No employees yet" : "No matching employees"}
              </h3>
              <p className="mx-auto mt-1 max-w-xs text-xs text-[#8295A0]">
                {employees.length === 0
                  ? "Add your first team member to get started."
                  : "Try another search or change the status filter."}
              </p>
              {employees.length === 0 ? (
                <button
                  type="button"
                  onClick={openAddModal}
                  className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#087F8C] px-3.5 text-xs font-bold text-white hover:bg-[#066B76]"
                >
                  <Plus size={15} />
                  Add Employee
                </button>
              ) : (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 text-xs font-bold text-[#087F8C]"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* MOBILE: MINIMAL EMPLOYEE ROWS */}
              <div className="divide-y divide-[#EDF2F3] sm:hidden">
                {filteredEmployees.map((employee) => (
                  <article key={employee.id} className="flex items-center gap-2.5 px-3 py-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#E8F4F3] text-xs font-extrabold uppercase text-[#087F8C]">
                      {(employee.name || "E").trim().charAt(0)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-center gap-2">
                        <Link
                          to={`/employees/${employee.id}`}
                          className="truncate text-[13px] font-bold text-[#153747] hover:text-[#087F8C]"
                        >
                          {employee.name}
                        </Link>
                        <StatusBadge status={employee.status} />
                      </div>
                      <p className="mt-0.5 truncate text-[10px] capitalize text-[#8295A0]">
                        {(employee.role || "Employee").replaceAll("_", " ")}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Link
                        to={`/employees/${employee.id}`}
                        aria-label={`View ${employee.name}`}
                        className="flex size-8 items-center justify-center rounded-lg text-[#8295A0] transition hover:bg-[#EAF5F4] hover:text-[#087F8C]"
                      >
                        <ChevronRight size={17} />
                      </Link>
                      <button
                        type="button"
                        onClick={() => openEditModal(employee)}
                        aria-label={`Edit ${employee.name}`}
                        className="flex size-8 items-center justify-center rounded-lg border border-[#E4ECEE] text-[#607985] transition hover:border-[#B9DEDA] hover:bg-[#EAF5F4] hover:text-[#087F8C]"
                      >
                        <Pencil size={14} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {/* DESKTOP: FULL TABLE */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-[#F7FAFA] text-[10px] font-bold uppercase tracking-wider text-[#8295A0]">
                    <tr>
                      <th className="px-5 py-3.5">Employee</th>
                      <th className="px-5 py-3.5">Mobile</th>
                      <th className="px-5 py-3.5">Role</th>
                      <th className="px-5 py-3.5">Fixed Monthly Salary</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF2F3]">
                    {filteredEmployees.map((employee) => (
                      <tr key={employee.id} className="transition hover:bg-[#FAFCFC]">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#E8F4F3] text-[11px] font-bold uppercase text-[#087F8C]">
                              {(employee.name || "E").trim().charAt(0)}
                            </div>
                            <Link
                              className="font-semibold text-[#153747] transition hover:text-[#087F8C]"
                              to={`/employees/${employee.id}`}
                            >
                              {employee.name}
                            </Link>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-[#607985]">
                          {employee.phone || "—"}
                        </td>
                        <td className="px-5 py-3.5 capitalize text-[#607985]">
                          {(employee.role || "—").replaceAll("_", " ")}
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-[#153747]">
                          {formatINR(employee.monthly_salary)}
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge status={employee.status} />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => openEditModal(employee)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#DFE8EB] px-3 text-xs font-semibold text-[#526B77] transition hover:border-[#B9DEDA] hover:bg-[#EAF5F4] hover:text-[#087F8C]"
                          >
                            <Pencil size={13} />
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {!loading && filteredEmployees.length > 0 && (
            <div className="flex items-center justify-between border-t border-[#EAF0F2] bg-[#FAFCFC] px-3 py-2 text-[10px] text-[#8295A0] sm:px-5 sm:py-2.5 sm:text-xs">
              <span>
                Showing {filteredEmployees.length} of {employees.length}
              </span>
              <span className="hidden sm:inline">Employee directory</span>
            </div>
          )}
        </section>
      </div>

      {/* FLOATING ADD EMPLOYEE BUTTON */}
      {!open && (
        <button
          type="button"
          onClick={openAddModal}
          className="fixed bottom-5 right-4 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-[#087F8C] px-5 text-sm font-bold text-white shadow-[0_8px_24px_rgba(8,127,140,0.30)] transition hover:-translate-y-0.5 hover:bg-[#066B76] active:translate-y-0 sm:bottom-7 sm:right-7 sm:h-12"
        >
          <Plus size={19} />
          <span>Add Employee</span>
        </button>
      )}

      {/* ADD / EDIT MODAL — MOBILE BOTTOM SHEET, DESKTOP DIALOG */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#102C46]/45 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:max-w-2xl sm:rounded-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#EAF0F2] bg-white px-4 py-3.5 sm:px-5">
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-[#153747] sm:text-lg">
                  {editing ? "Edit Employee" : "Add Employee"}
                </h2>
                <p className="mt-0.5 text-[10px] text-[#8295A0] sm:text-xs">
                  Employee details and fixed monthly salary
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {saveError && (
              <div role="alert" className="mx-4 mt-3 flex gap-2 rounded-lg bg-red-50 p-2.5 text-xs text-red-700 sm:mx-5">
                <AlertCircle size={15} className="shrink-0" />
                {saveError}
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
    </main>
  );
}
