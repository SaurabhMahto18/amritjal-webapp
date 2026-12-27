import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  LoaderCircle,
  AlertCircle,
  BriefcaseBusiness,
  Phone,
} from "lucide-react";

import { employeeService } from "../services/employeeService";
import EmployeeDetail from "../components/EmployeeDetail";

export default function EmployeeDetailPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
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

    document.title = employee?.name
      ? `${employee.name} | Amrit Jal`
      : "Employee Profile | Amrit Jal";
    description.setAttribute("name", "description");
    description.setAttribute(
      "content",
      "Manage employee information, attendance, salary, wallet, documents and daily operations."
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
  }, [employee?.name]);

  useEffect(() => {
    let active = true;
    async function loadEmployee() {
      setLoading(true);
      setError("");
      try {
        const result = await employeeService.get(employeeId);
        if (!active) return;
        if (!result) {
          setEmployee(null);
          setError("Employee not found.");
        } else {
          setEmployee(result);
        }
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
    else {
      setError("Invalid employee ID.");
      setLoading(false);
    }
    return () => {
      active = false;
    };
  }, [employeeId]);

  const isActive = employee?.status === "active";

  return (
    <main className="min-h-screen bg-[#faf8f5] text-slate-900">
      <div className="mx-auto w-full max-w-[1380px] space-y-3 px-3 pb-12 pt-3 sm:space-y-3.5 sm:px-6 sm:pt-4">
       

        {/* CONTENT AREA */}
        {loading ? (
          <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-slate-200/80 bg-white p-6 shadow-2xs">
            <LoaderCircle size={22} className="animate-spin text-indigo-600" />
            <p className="mt-2.5 text-xs font-medium text-slate-500">{amritStaticT("Loading employee profile...")}</p>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50/90 p-4 shadow-2xs"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-rose-800 sm:text-sm">
              <AlertCircle size={16} className="shrink-0 text-rose-600" />
              <span>Unable to open employee profile</span>
            </div>
            <p className="mt-1 text-xs text-rose-700">{error}</p>
            <Link
              to="/employees"
              className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white transition hover:bg-rose-700"
            >
              <ArrowLeft size={13} />
              <span>Back to Employees</span>
            </Link>
          </div>
        ) : (
          <EmployeeDetail employee={employee} />
        )}
      </div>
    </main>
  );
}
