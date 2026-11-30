import { useMemo, useState } from "react";
import { Search, RefreshCw, AlertCircle, CheckCircle2, Info } from "lucide-react";

export function Panel({ title, subtitle, action, children, className = "" }) {
  return (
    <section className={`min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm sm:rounded-2xl ${className}`}>
      {(title || subtitle || action) && (
        <div className="flex flex-col gap-2 border-b border-slate-100 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-3.5">
          <div className="min-w-0">
            {title && <h3 className="text-sm font-semibold text-slate-900">{title}</h3>}
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          {action && <div className="w-full shrink-0 sm:w-auto">{action}</div>}
        </div>
      )}
      <div className="min-w-0 p-3 sm:p-4">{children}</div>
    </section>
  );
}

export function Metric({ label, value, hint, icon: Icon }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 sm:p-3">
      <div className="flex min-w-0 items-center justify-between gap-1.5">
        <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-[11px]">{label}</p>
        {Icon && <Icon size={15} className="shrink-0 text-cyan-700" />}
      </div>
      <p className="mt-1.5 break-words text-lg font-bold leading-tight tabular-nums text-slate-900 sm:text-xl">{value}</p>
      {hint && <p className="mt-1 line-clamp-2 text-[10px] text-slate-500 sm:text-xs">{hint}</p>}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder = "Search records..." }) {
  return (
    <label className="relative block w-full">
      <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:bg-white focus:ring-2 focus:ring-cyan-100"
      />
    </label>
  );
}

export function StatusPill({ value }) {
  const key = String(value || "unknown").toLowerCase();
  const styles = {
    present: "bg-emerald-50 text-emerald-700",
    approved: "bg-emerald-50 text-emerald-700",
    paid: "bg-emerald-50 text-emerald-700",
    active: "bg-emerald-50 text-emerald-700",
    absent: "bg-rose-50 text-rose-700",
    rejected: "bg-rose-50 text-rose-700",
    damaged: "bg-rose-50 text-rose-700",
    half_day: "bg-amber-50 text-amber-700",
    pending: "bg-amber-50 text-amber-700",
    leave: "bg-violet-50 text-violet-700",
    weekly_off: "bg-slate-100 text-slate-600",
    holiday: "bg-sky-50 text-sky-700",
  };

  return (
    <span className={`inline-flex max-w-full items-center rounded-full px-2 py-1 text-[10px] font-semibold capitalize leading-none sm:text-xs ${styles[key] || "bg-slate-100 text-slate-600"}`}>
      {key.replaceAll("_", " ")}
    </span>
  );
}

export function Notice({ type = "info", children }) {
  const Icon = type === "error" ? AlertCircle : type === "success" ? CheckCircle2 : Info;
  const style =
    type === "error"
      ? "border-rose-100 bg-rose-50 text-rose-700"
      : type === "success"
        ? "border-emerald-100 bg-emerald-50 text-emerald-700"
        : "border-sky-100 bg-sky-50 text-sky-700";

  return (
    <div className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs sm:text-sm ${style}`}>
      <Icon size={16} className="mt-0.5 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function LoadingButton({ busy, children, ...props }) {
  return (
    <button
      {...props}
      disabled={busy || props.disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-60 ${props.className || ""}`}
    >
      {busy && <RefreshCw size={14} className="animate-spin" />}
      {children}
    </button>
  );
}

export function Empty({ children = "No records found." }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-8 text-center text-xs text-slate-500 sm:py-10 sm:text-sm">
      {children}
    </div>
  );
}

export function useFilter(rows, fields) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      fields.some((field) => String(row?.[field] ?? "").toLowerCase().includes(q))
    );
  }, [rows, query, fields]);

  return { query, setQuery, filtered };
}

export function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

export function dateLabel(value) {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function ErrorText({ error }) {
  return error ? <Notice type="error">{error.message || String(error)}</Notice> : null;
}
