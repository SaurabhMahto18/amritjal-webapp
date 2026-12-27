import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Download,
  RefreshCw,
  Clock,
  User,
  Search,
  X,
  History,
  CheckCircle2,
  Edit3,
  Trash2,
  CalendarOff,
} from "lucide-react";

import { employeeService } from "../services/employeeService";
import { Empty, ErrorText, useFilter } from "./shared";

function downloadCSV(rows) {
  const columns = ["created_at", "action", "description", "actor_user_id"];
  const escapeCSV = (value) => {
    let text = String(value ?? "");
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };

  const csv = [
    columns.join(","),
    ...rows.map((row) => columns.map((key) => escapeCSV(row[key])).join(",")),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "employee-activity.csv";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getActionLabel(action) {
  return String(action || "activity")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getActionCategory(action) {
  const value = String(action || "").toLowerCase();
  if (["created", "credit", "uploaded", "added"].some((w) => value.includes(w))) {
    return "created";
  }
  if (["deleted", "debit", "removed"].some((w) => value.includes(w))) {
    return "deleted";
  }
  if (value.includes("leave")) {
    return "leave";
  }
  return "updated";
}

function getActionStyle(action) {
  const category = getActionCategory(action);
  if (category === "created") {
    return {
      badge:
        "border-emerald-200/80 bg-emerald-50 text-emerald-700",
      dot: "bg-emerald-500",
    };
  }
  if (category === "deleted") {
    return {
      badge: "border-rose-200/80 bg-rose-50 text-rose-700",
      dot: "bg-rose-500",
    };
  }
  if (category === "leave") {
    return {
      badge: "border-amber-200/80 bg-amber-50 text-amber-700",
      dot: "bg-amber-500",
    };
  }
  return {
    badge: "border-indigo-200/80 bg-indigo-50 text-indigo-700",
    dot: "bg-indigo-600",
  };
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const PERIODS = [
  ["all", "All"],
  ["7", "7d"],
  ["30", "30d"],
  ["90", "90d"],
];

export default function EmployeeActivityTab({ employee }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState("all");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError("");
      const result = await employeeService.activity(employee.id);
      setRows(result || []);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, [employee.id]);

  useEffect(() => {
    load();
  }, [load]);

  const periodRows = useMemo(() => {
    if (period === "all") return rows;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - Number(period));
    return rows.filter((row) => {
      const date = new Date(row.created_at);
      return !Number.isNaN(date.getTime()) && date >= cutoff;
    });
  }, [rows, period]);

  const { query, setQuery, filtered } = useFilter(periodRows, [
    "action",
    "description",
    "actor_user_id",
    "created_at",
  ]);

  const breakdown = useMemo(
    () =>
      periodRows.reduce(
        (acc, row) => {
          const cat = getActionCategory(row.action);
          acc[cat] = (acc[cat] || 0) + 1;
          return acc;
        },
        { created: 0, updated: 0, leave: 0, deleted: 0 }
      ),
    [periodRows]
  );

  const hasFilters = Boolean((query || "").trim()) || period !== "all";

  function clearAllFilters() {
    setQuery("");
    setPeriod("all");
  }

  return (
    <div className="space-y-3.5 pb-12">
      <ErrorText error={error} />

      {/* 2-COLUMN SPLIT WORKSPACE (MATCHING SALARY, ATTENDANCE, WALLET & DELIVERY LAYOUT) */}
      <div className="grid grid-cols-1 items-start gap-3.5 lg:grid-cols-[330px_1fr] lg:gap-4">
        {/* LEFT COLUMN: LIGHT GREY AUDIT OVERVIEW + BREAKDOWN */}
        <aside className="space-y-3">
          {/* Light Grey Audit Overview Card */}
          <section className="rounded-2xl border border-slate-200/90 bg-slate-100/90 p-4 text-slate-900 shadow-2xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Audit Activity Log
                </p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums tracking-tight text-slate-900">
                  {periodRows.length}{" "}
                  <span className="text-sm font-semibold text-slate-400">
                    / {rows.length} events
                  </span>
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  {period === "all"
                    ? "Full employee audit history"
                    : `Showing last ${period} days`}
                </p>
              </div>

              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-2xs ring-1 ring-slate-200/80">
                <History size={16} />
              </span>
            </div>

            {/* Direct Export & Refresh Buttons */}
            <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-slate-200/80 pt-3">
              <button
                type="button"
                onClick={() => downloadCSV(filtered)}
                disabled={!filtered.length}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-40"
              >
                <Download size={14} />
                <span>{amritStaticT("Export CSV")}</span>
              </button>

              <button
                type="button"
                onClick={load}
                disabled={loading}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={13}
                  className={loading ? "animate-spin text-indigo-600" : ""}
                />
                <span>{amritStaticT("Refresh")}</span>
              </button>
            </div>
          </section>

          {/* Compact Activity Breakdown Card */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
            <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Activity Breakdown")}</h3>
              <span className="text-[11px] font-semibold text-slate-400">
                {period === "all" ? "All time" : `${period}d`}
              </span>
            </div>

            <dl className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-1.5 text-slate-500">
                  <CheckCircle2 size={13} className="text-emerald-500" />
                  <span>Added / Credits</span>
                </dt>
                <dd className="font-bold tabular-nums text-emerald-600">
                  {breakdown.created}
                </dd>
              </div>

              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-1.5 text-slate-500">
                  <Edit3 size={13} className="text-indigo-500" />
                  <span>{amritStaticT("Updates & Attendance")}</span>
                </dt>
                <dd className="font-bold tabular-nums text-indigo-600">
                  {breakdown.updated}
                </dd>
              </div>

              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-1.5 text-slate-500">
                  <CalendarOff size={13} className="text-amber-500" />
                  <span>Leave Records</span>
                </dt>
                <dd className="font-bold tabular-nums text-amber-600">
                  {breakdown.leave}
                </dd>
              </div>

              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-1.5 text-slate-500">
                  <Trash2 size={13} className="text-rose-500" />
                  <span>Removed / Debits</span>
                </dt>
                <dd className="font-bold tabular-nums text-rose-600">
                  {breakdown.deleted}
                </dd>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-[#faf8f5] px-2.5 py-2 font-bold">
                <dt className="text-slate-700">Matching Filter</dt>
                <dd className="tabular-nums text-slate-900">
                  {filtered.length}
                </dd>
              </div>
            </dl>
          </section>
        </aside>

        {/* RIGHT COLUMN: FILTER TOOLBAR + AUDIT TIMELINE */}
        <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
          {/* Period Filter Pills + Search */}
          <div className="flex flex-col gap-2.5 border-b border-slate-100 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <div className="flex items-center gap-1">
              {PERIODS.map(([value, label]) => {
                const active = period === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setPeriod(value)}
                    className={`h-8 rounded-xl px-3 text-xs font-semibold transition ${
                      active
                        ? "bg-indigo-600 text-white shadow-2xs"
                        : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}

              {hasFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="ml-1 inline-flex h-8 items-center gap-1 rounded-xl bg-indigo-50 px-2.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100"
                >
                  <X size={12} />
                  <span>{amritStaticT("Reset")}</span>
                </button>
              )}
            </div>

            <div className="relative min-w-0 sm:w-56">
              <Search
                size={13}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={amritStaticT("Search action, note, actor...")}
                aria-label={amritStaticT("Search activities")}
                className="h-8 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 pl-8 pr-7 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label={amritStaticT("Clear search")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {/* Timeline Body */}
          <div className="p-3.5 sm:p-4">
            {loading && !rows.length ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <RefreshCw size={19} className="animate-spin text-indigo-600" />
                <p className="mt-2 text-xs font-medium text-slate-500">{amritStaticT("Loading activity...")}</p>
              </div>
            ) : filtered.length ? (
              <div className="relative space-y-2.5 pl-4 before:absolute before:bottom-3 before:left-[7px] before:top-3 before:w-px before:bg-slate-200 sm:pl-5 sm:before:left-[9px]">
                {filtered.map((row, index) => {
                  const style = getActionStyle(row.action);
                  return (
                    <article
                      key={row.id || index}
                      className="relative rounded-xl border border-slate-200/80 bg-[#faf8f5]/60 p-3 transition hover:border-indigo-200 hover:bg-white"
                    >
                      {/* Timeline Node Dot */}
                      <span
                        className={`absolute -left-[13px] top-4 size-2.5 rounded-full ring-4 ring-white sm:-left-[15px] ${style.dot}`}
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${style.badge}`}
                        >
                          {getActionLabel(row.action)}
                        </span>

                        <time className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400">
                          <Clock size={11} />
                          {formatDateTime(row.created_at)}
                        </time>
                      </div>

                      <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                        {row.description || "Employee record updated."}
                      </p>

                      {row.actor_user_id && (
                        <div className="mt-2 flex min-w-0 items-center gap-1.5 border-t border-slate-200/60 pt-1.5 text-[10px] text-slate-500">
                          <User size={11} className="shrink-0 text-indigo-500" />
                          <span className="shrink-0 text-slate-400">By</span>
                          <span className="truncate font-mono font-medium text-slate-600">
                            {row.actor_user_id}
                          </span>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <Empty>No activity found for the selected filter.</Empty>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
