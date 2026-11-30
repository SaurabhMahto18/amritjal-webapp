import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Download,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Clock,
  User,
  Search,
  X,
} from "lucide-react";

import { employeeService } from "../services/employeeService";
import { Empty, ErrorText, dateLabel, useFilter } from "./shared";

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

function getActionColor(action) {
  const value = String(action || "").toLowerCase();
  if (["created", "credit", "uploaded"].some((word) => value.includes(word))) {
    return "bg-emerald-50 text-emerald-700";
  }
  if (["deleted", "debit", "removed"].some((word) => value.includes(word))) {
    return "bg-rose-50 text-rose-700";
  }
  if (["updated", "attendance"].some((word) => value.includes(word))) {
    return "bg-cyan-50 text-cyan-700";
  }
  if (value.includes("leave")) return "bg-amber-50 text-amber-700";
  return "bg-slate-100 text-slate-700";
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
  ["all", "All time"],
  ["7", "7 days"],
  ["30", "30 days"],
  ["90", "90 days"],
];

export default function EmployeeActivityTab({ employee }) {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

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
    "action", "description", "actor_user_id", "created_at",
  ]);

  const last7Days = useMemo(() => {
    const cutoff = Date.now() - 7 * 86400000;
    return rows.filter((row) =>
      row.created_at && new Date(row.created_at).getTime() >= cutoff
    ).length;
  }, [rows]);

  const last30Days = useMemo(() => {
    const cutoff = Date.now() - 30 * 86400000;
    return rows.filter((row) =>
      row.created_at && new Date(row.created_at).getTime() >= cutoff
    ).length;
  }, [rows]);

  return (
    <div className="space-y-3 pb-20 sm:space-y-4 sm:pb-4">
      {/* Activity overview */}
      <section className="overflow-hidden rounded-2xl bg-slate-900 p-4 text-white shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-200">
              Employee activity
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums">{rows.length}</p>
            <p className="mt-0.5 text-[11px] text-slate-300">Total recorded events</p>
          </div>
          <div className="rounded-xl bg-white/10 p-2.5 text-cyan-200">
            <Activity size={21} />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
          <div>
            <p className="text-[10px] text-slate-400">Last 7 days</p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums">{last7Days}</p>
          </div>
          <div>
            <p className="text-[10px] text-slate-400">Last 30 days</p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums">{last30Days}</p>
          </div>
        </div>
      </section>

      <ErrorText error={error} />

      {/* Search and filters */}
      <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search activity..."
              aria-label="Search activities"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none focus:border-cyan-500 focus:bg-white"
            />
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${
              filtersOpen || period !== "all"
                ? "border-cyan-700 bg-cyan-50 text-cyan-800"
                : "border-slate-200 text-slate-600"
            }`}
          >
            <CalendarDays size={14} />
            Filter
            {filtersOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            aria-label="Refresh activity"
            title="Refresh"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>

        {filtersOpen && (
          <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
            {PERIODS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setPeriod(value)}
                className={`rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                  period === value
                    ? "bg-cyan-700 text-white"
                    : "border border-slate-200 bg-white text-slate-600"
                }`}
              >
                {label}
              </button>
            ))}
            {period !== "all" && (
              <button
                type="button"
                onClick={() => setPeriod("all")}
                className="inline-flex items-center gap-1 rounded-full px-2 py-1.5 text-[11px] font-medium text-slate-500"
              >
                <X size={12} /> Clear
              </button>
            )}
          </div>
        )}
      </section>

      <div className="flex items-center justify-between px-1">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Recent activity</h3>
          <p className="text-[11px] text-slate-500">
            Showing {filtered.length} of {rows.length} events
          </p>
        </div>
        <button
          type="button"
          onClick={() => downloadCSV(filtered)}
          disabled={!filtered.length}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 disabled:opacity-40"
        >
          <Download size={13} /> Export
        </button>
      </div>

      {/* Activity feed */}
      {loading && !rows.length ? (
        <div className="rounded-xl border border-slate-200 bg-white py-10 text-center text-xs text-slate-500">
          Loading activity...
        </div>
      ) : filtered.length ? (
        <div className="space-y-2">
          {filtered.map((row, index) => (
            <article
              key={row.id || index}
              className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                  <Activity size={17} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`rounded-md px-2 py-1 text-[10px] font-bold ${getActionColor(row.action)}`}>
                      {getActionLabel(row.action)}
                    </span>
                    <time className="text-[10px] text-slate-500">
                      {formatDateTime(row.created_at)}
                    </time>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-slate-700">
                    {row.description || "Employee record updated."}
                  </p>
                  {row.actor_user_id && (
                    <div className="mt-2 flex min-w-0 items-center gap-1.5 border-t border-slate-100 pt-2 text-[10px] text-slate-500">
                      <User size={12} className="shrink-0" />
                      <span className="shrink-0">Actor</span>
                      <span className="truncate font-medium text-slate-600">{row.actor_user_id}</span>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-8">
          <Empty>No activity found for the selected filter.</Empty>
        </div>
      )}

      {/* Floating export action */}
      <button
        type="button"
        onClick={() => downloadCSV(filtered)}
        disabled={!filtered.length}
        title="Export activity CSV"
        aria-label="Export activity CSV"
        className="fixed bottom-20 right-4 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-cyan-700 px-4 text-xs font-bold text-white shadow-lg shadow-cyan-900/20 transition hover:bg-cyan-800 disabled:opacity-40 sm:hidden"
      >
        <Download size={17} />
        Export
      </button>
    </div>
  );
}
