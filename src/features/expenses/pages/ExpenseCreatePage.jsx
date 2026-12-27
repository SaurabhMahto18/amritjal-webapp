import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Receipt, ShieldCheck, X } from "lucide-react";

import expenseService from "../services/expenseService";
import ExpenseForm from "../components/ExpenseForm";

export default function ExpenseCreatePage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const navigate = useNavigate();
  const [pageError, setPageError] = useState("");

  const handleClose = useCallback(() => {
    navigate("/expenses");
  }, [navigate]);

  // Close popup on Escape key
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleClose]);

  const handleSubmit = async (form) => {
    setPageError("");

    try {
      await expenseService.create(form);

      navigate("/expenses", {
        replace: true,
        state: {
          success: "Expense recorded successfully.",
        },
      });
    } catch (error) {
      setPageError(error?.message || "Unable to record expense.");
      throw error;
    }
  };

  // SEO: Create Expense page
  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Record Expense | Amrit Jal";

    const setMeta = (name, content) => {
      let element = document.head.querySelector(`meta[name="${name}"]`);
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute("name", name);
        document.head.appendChild(element);
      }
      const previousContent = element.getAttribute("content");
      element.setAttribute("content", content);

      return () => {
        if (previousContent === null) {
          element.remove();
        } else {
          element.setAttribute("content", previousContent);
        }
      };
    };

    const cleanups = [
      setMeta(
        "description",
        "Record and manage business expenses, payment methods and expense details in Amrit Jal."
      ),
      setMeta("robots", "noindex, nofollow"),
      setMeta("googlebot", "noindex, nofollow"),
    ];

    return () => {
      document.title = previousTitle;
      cleanups.forEach((cleanup) => cleanup());
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#161822]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4">
      {/* Backdrop click to close */}
      <div
        className="fixed inset-0"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Responsive Popup Card (Bottom Sheet on Mobile, Centered Modal on Desktop) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="record-expense-title"
        className="relative z-10 flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-slate-200/80 bg-[#faf8f5] shadow-2xl sm:rounded-2xl"
      >
        {/* Mobile Drag Handle */}
        <div className="flex justify-center pt-2.5 sm:hidden">
          <span className="h-1 w-10 rounded-full bg-slate-300" />
        </div>

        {/* Popup Header */}
        <header className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleClose}
              aria-label={amritStaticT("Back to expenses")}
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-indigo-600 transition hover:bg-indigo-50 sm:hidden"
            >
              <ArrowLeft size={15} />
            </button>

            <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 sm:flex">
              <Receipt size={18} />
            </span>

            <div>
              <h1
                id="record-expense-title"
                className="text-sm font-bold tracking-tight text-slate-900 sm:text-base"
              >{amritStaticT("Record Expense")}</h1>
              <p className="text-[11px] text-slate-500">
                Add a new business outflow entry
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label={amritStaticT("Close popup")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <X size={16} />
          </button>
        </header>

        {/* Scrollable Popup Body */}
        <div className="flex-1 space-y-3 overflow-y-auto p-3.5 sm:p-5">
          {/* Error Banner */}
          {pageError && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              <span>{pageError}</span>
              <button
                type="button"
                onClick={() => setPageError("")}
                aria-label={amritStaticT("Dismiss error")}
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Form Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-4">
            <ExpenseForm
              onSubmit={handleSubmit}
              onCancel={handleClose}
              submitLabel="Save Expense"
            />
          </div>

          {/* Compact Verification Note */}
          <div className="flex items-center gap-2 rounded-xl border border-slate-200/70 bg-white/80 px-3 py-2 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="shrink-0 text-indigo-600" />
            <p>
              Verify amount, date, and payment mode before saving.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
