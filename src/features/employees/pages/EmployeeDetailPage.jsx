import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, LoaderCircle, AlertCircle } from "lucide-react";

import { employeeService } from "../services/employeeService";
import EmployeeDetail from "../components/EmployeeDetail";

export default function EmployeeDetailPage() {
  const { employeeId } = useParams();
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const previousTitle = document.title;
    const descriptionSelector = 'meta[name="description"]';
    const robotsSelector = 'meta[name="robots"]';
    const previousDescription = document.head.querySelector(descriptionSelector);
    const previousRobots = document.head.querySelector(robotsSelector);
    const oldDescription = previousDescription?.getAttribute("content");
    const oldRobots = previousRobots?.getAttribute("content");
    const description = previousDescription || document.createElement("meta");
    const robots = previousRobots || document.createElement("meta");

    document.title = "Employee Profile | Amrit Jal";
    description.name = "description";
    description.content = "Manage employee information, attendance, salary, wallet, documents and daily operations.";
    robots.name = "robots";
    robots.content = "noindex, nofollow";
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

  useEffect(() => {
    let active = true;
    async function loadEmployee() {
      setLoading(true);
      setError("");
      try {
        const result = await employeeService.get(employeeId);
        if (!active) return;
        if (!result) { setEmployee(null); setError("Employee not found."); }
        else setEmployee(result);
      } catch (err) {
        if (active) {
          setEmployee(null);
          setError(err?.message || "Unable to load employee.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    if (employeeId) loadEmployee();
    else { setError("Invalid employee ID."); setLoading(false); }
    return () => { active = false; };
  }, [employeeId]);

  const isActive = employee?.status === "active";

  return (
    <main className="min-h-screen bg-[#F4F8FA] px-3 py-3 sm:px-6 sm:py-4 lg:px-8">
      <div className="mx-auto w-full max-w-[1500px]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 sm:mb-4">
          <Link to="/employees" className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 transition hover:text-teal-900 sm:text-sm">
            <ArrowLeft size={16} /> Back to Employees
          </Link>
          {!loading && employee && (
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-semibold sm:text-xs ${isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
              <span className="size-1.5 rounded-full bg-current" />
              {isActive ? "Active Employee" : "Inactive Employee"}
            </span>
          )}
        </div>

        {loading ? (
          <div className="flex min-h-40 flex-col items-center justify-center border border-slate-200 bg-white p-6">
            <LoaderCircle size={25} className="animate-spin text-teal-700" />
            <p className="mt-2 text-xs font-medium text-slate-500">Loading employee profile...</p>
          </div>
        ) : error ? (
          <div role="alert" className="border border-red-200 bg-red-50 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-red-700"><AlertCircle size={17} /> Unable to open employee profile</div>
            <p className="mt-1.5 text-xs text-red-600">{error}</p>
            <Link to="/employees" className="mt-3 inline-flex text-xs font-semibold text-red-700 underline">Back to Employees</Link>
          </div>
        ) : (
          <EmployeeDetail employee={employee} />
        )}
      </div>
    </main>
  );
}
