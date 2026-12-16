import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

// Currency formatter
export const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

// Date formatter
export const dateText = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? "—"
    : parsed.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

// Main page layout
export function PageShell({
  eyebrow = "Amrit Jal · Subscription",
  title,
  subtitle,
  action,
  children,
}) {
  return (
    <main className="min-h-screen bg-[#faf8f5] text-slate-900">
      <div className="mx-auto w-full max-w-5xl space-y-3.5 px-3 pb-16 pt-3.5 sm:space-y-4 sm:px-6 sm:pt-5">
        <header className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            {eyebrow && (
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                {eyebrow}
              </p>
            )}

            <h1 className="mt-0.5 text-base font-bold tracking-tight text-slate-900 sm:text-xl">
              {title}
            </h1>

            {subtitle && (
              <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-slate-500">
                {subtitle}
              </p>
            )}
          </div>

          {action && <div className="shrink-0">{action}</div>}
        </header>

        {children}
      </div>
    </main>
  );
}

// White content card
export function Panel({ children, className = "" }) {
  return (
    <section
      className={`rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-5 ${className}`}
    >
      {children}
    </section>
  );
}

// Dark Slate (#161822) highlight card
export function HighlightCard({ children, className = "" }) {
  return (
    <section
      className={`rounded-2xl bg-[#161822] p-4 text-white shadow-sm sm:p-5 ${className}`}
    >
      {children}
    </section>
  );
}

// Success, error and information messages
export function Notice({ type = "info", children }) {
  const styles =
    type === "error"
      ? "border-rose-200 bg-rose-50/90 text-rose-800"
      : type === "success"
      ? "border-emerald-200 bg-emerald-50/90 text-emerald-800"
      : type === "warning"
      ? "border-amber-200/80 bg-amber-50/85 text-amber-900"
      : "border-indigo-100 bg-indigo-50/70 text-indigo-900";

  return (
    <div
      role="status"
      className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium leading-relaxed ${styles}`}
    >
      {children}
    </div>
  );
}

// Form field wrapper
export function Field({ label, required = false, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
        {label}
        {required && <span className="ml-0.5 text-rose-500">*</span>}
      </span>

      {children}

      {hint && (
        <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>
      )}
    </label>
  );
}

// Common input styling
export const inputClass =
  "h-10 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 sm:text-sm";

// Primary Indigo button
export function PrimaryButton({ children, className = "", ...props }) {
  return (
    <button
      {...props}
      className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm ${className}`}
    >
      {children}
    </button>
  );
}

// Secondary link button
export function SecondaryLink({ to, children, className = "" }) {
  return (
    <Link
      to={to}
      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 ${className}`}
    >
      {children}
    </Link>
  );
}

// Payment / subscription status badge
export function StatusPill({ status }) {
  const key = String(status || "unknown").toLowerCase();

  const styles =
    key === "successful" || key === "active" || key === "paid" || key === "approved"
      ? "border-emerald-200/80 bg-emerald-50 text-emerald-700"
      : key === "pending" || key === "trial" || key === "trialing"
      ? "border-amber-200/80 bg-amber-50 text-amber-700"
      : key === "rejected" ||
        key === "failed" ||
        key === "expired" ||
        key === "cancelled"
      ? "border-rose-200/80 bg-rose-50 text-rose-700"
      : "border-slate-200 bg-slate-100 text-slate-600";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold capitalize sm:text-[11px] ${styles}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      <span>{key.replaceAll("_", " ")}</span>
    </span>
  );
}

// Reusable async data hook with reload support
export function useAsync(load, deps = []) {
  const [state, setState] = useState({
    loading: true,
    error: "",
    data: null,
  });

  const execute = useCallback(() => {
    let active = true;

    setState((s) => ({
      ...s,
      loading: true,
      error: "",
    }));

    Promise.resolve()
      .then(load)
      .then(
        (data) =>
          active &&
          setState({
            loading: false,
            error: "",
            data,
          }),
        (error) =>
          active &&
          setState({
            loading: false,
            error: error?.message || "Something went wrong.",
            data: null,
          })
      );

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    const cleanup = execute();
    return cleanup;
  }, [execute]);

  return { ...state, reload: execute };
}
