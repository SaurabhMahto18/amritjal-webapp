import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  PackageCheck,
  PackageX,
  Truck,
  Plus,
  X,
  CalendarDays,
  MapPin,
  ClipboardList,
  RotateCcw,
  CheckCircle2,
  Search,
  Loader2,
  Sparkles,
} from "lucide-react";

import { employeeService } from "../services/employeeService";
import { Empty, ErrorText, dateLabel, useFilter } from "./shared";

function todayLocal() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const initial = () => ({
  dispatch_date: todayLocal(),
  trip_label: "",
  area: "",
  vehicle_number: "",
  jars_taken: "",
  jars_delivered: "",
  jars_returned: "0",
  jars_damaged: "0",
  jars_missing: "0",
  notes: "",
});

const FILTER_TABS = [
  { id: "all", label: "All Trips" },
  { id: "pending", label: "Pending Jars" },
  { id: "settled", label: "Settled" },
];

function FormField({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  min,
  step,
  placeholder,
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
        {label}
      </span>

      <input
        type={type}
        value={value}
        required={required}
        min={min}
        step={step}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 sm:text-sm"
      />
    </label>
  );
}

export default function DeliveryPerformanceTab({ employee, month }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(initial);
  const [statusFilter, setStatusFilter] = useState("all");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      setError("");
      const result = await employeeService.dispatches(employee.id, month);
      setRows(result || []);
    } catch (e) {
      setError(e);
    }
  }, [employee.id, month]);

  useEffect(() => {
    load();
  }, [load]);

  const totals = useMemo(
    () =>
      rows.reduce(
        (a, r) => ({
          trips: a.trips + 1,
          taken: a.taken + Number(r.jars_taken || 0),
          delivered: a.delivered + Number(r.jars_delivered || 0),
          returned: a.returned + Number(r.jars_returned || 0),
          damaged: a.damaged + Number(r.jars_damaged || 0),
          missing: a.missing + Number(r.jars_missing || 0),
          pending: a.pending + Number(r.pending_jars || 0),
        }),
        {
          trips: 0,
          taken: 0,
          delivered: 0,
          returned: 0,
          damaged: 0,
          missing: 0,
          pending: 0,
        }
      ),
    [rows]
  );

  const { query, setQuery, filtered: searchedRows } = useFilter(rows, [
    "trip_label",
    "area",
    "vehicle_number",
    "notes",
    "dispatch_date",
  ]);

  const filtered = useMemo(() => {
    if (statusFilter === "all") return searchedRows;
    if (statusFilter === "pending") {
      return searchedRows.filter((r) => Number(r.pending_jars || 0) > 0);
    }
    return searchedRows.filter((r) => Number(r.pending_jars || 0) === 0);
  }, [searchedRows, statusFilter]);

  const deliveryRate =
    totals.taken > 0
      ? Math.min(Math.round((totals.delivered / totals.taken) * 100), 100)
      : 0;

  const jarsTaken = Number(form.jars_taken || 0);
  const jarsDelivered = Number(form.jars_delivered || 0);
  const jarsReturned = Number(form.jars_returned || 0);
  const jarsDamaged = Number(form.jars_damaged || 0);
  const jarsMissing = Number(form.jars_missing || 0);

  const pendingPreview =
    jarsTaken - jarsDelivered - jarsReturned - jarsDamaged - jarsMissing;

  function change(key, value) {
    setForm((old) => ({
      ...old,
      [key]: value,
    }));
  }

  function resetForm() {
    setForm(initial());
  }

  async function submit(e) {
    e.preventDefault();

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const numericFields = [
        ["Jars taken", jarsTaken],
        ["Jars delivered", jarsDelivered],
        ["Jars returned", jarsReturned],
        ["Damaged jars", jarsDamaged],
        ["Missing jars", jarsMissing],
      ];

      for (const [label, value] of numericFields) {
        if (!Number.isInteger(value) || value < 0) {
          throw new Error(
            `${label} must be a valid non-negative whole number.`
          );
        }
      }

      if (jarsTaken <= 0) {
        throw new Error("Enter at least one jar taken.");
      }

      if (pendingPreview < 0) {
        throw new Error(
          "Delivered, returned, damaged and missing jars cannot exceed jars taken."
        );
      }

      if (!form.dispatch_date) {
        throw new Error("Select a trip date.");
      }

      await employeeService.saveDispatch({
        ...form,
        employee_id: employee.id,
        jars_taken: jarsTaken,
        jars_delivered: jarsDelivered,
        jars_returned: jarsReturned,
        jars_damaged: jarsDamaged,
        jars_missing: jarsMissing,
      });

      resetForm();
      setSuccess("Delivery trip recorded successfully.");
      setFormOpen(false);

      await load();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3.5 pb-24 lg:pb-6">
      <ErrorText error={error} />

      {success && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label={amritStaticT("Dismiss")}
            className="text-emerald-600 hover:text-emerald-800"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* 2-COLUMN SPLIT WORKSPACE (MATCHING SALARY, ATTENDANCE & WALLET LAYOUT) */}
      <div className="grid grid-cols-1 items-start gap-3.5 lg:grid-cols-[330px_1fr] lg:gap-4">
        {/* LEFT COLUMN: LIGHT GREY DELIVERY HERO + MONTHLY BREAKDOWN */}
        <aside className="space-y-3">
          {/* Light Grey Delivery Overview Card */}
          <section className="rounded-2xl border border-slate-200/90 bg-slate-100/90 p-4 text-slate-900 shadow-2xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Jars Delivered · {month}
                </p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums tracking-tight text-slate-900">
                  {totals.delivered}{" "}
                  <span className="text-sm font-semibold text-slate-400">
                    / {totals.taken} taken
                  </span>
                </p>
              </div>

              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-2xs ring-1 ring-slate-200/80">
                <Truck size={16} />
              </span>
            </div>

            {/* Delivery Rate Progress Bar */}
            <div className="mt-3.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500">
                  {totals.trips} {totals.trips === 1 ? "trip" : "trips"} ·{" "}
                  {totals.pending} pending
                </span>
                <span className="font-bold tabular-nums text-indigo-600">
                  {deliveryRate}%
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white ring-1 ring-inset ring-slate-200/70">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all"
                  style={{ width: `${deliveryRate}%` }}
                />
              </div>
            </div>

            {/* Direct Add Trip CTA */}
            <div className="mt-3.5 border-t border-slate-200/80 pt-3">
              <button
                type="button"
                onClick={() => {
                  setFormOpen(true);
                  setError("");
                  setSuccess("");
                }}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
              >
                <Plus size={15} />
                <span>{amritStaticT("Record Delivery Trip")}</span>
              </button>
            </div>
          </section>

          {/* Compact Jar Movement Statement */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
            <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Jar Movement Summary")}</h3>
              <span className="text-[11px] font-semibold text-slate-400">
                {month}
              </span>
            </div>

            <dl className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Total Trips</dt>
                <dd className="font-bold tabular-nums text-slate-900">
                  {totals.trips}
                </dd>
              </div>

              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Jars Taken</dt>
                <dd className="font-bold tabular-nums text-indigo-600">
                  {totals.taken}
                </dd>
              </div>

              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Jars Delivered</dt>
                <dd className="font-bold tabular-nums text-emerald-600">
                  {totals.delivered}
                </dd>
              </div>

              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Empty Returned</dt>
                <dd className="font-bold tabular-nums text-slate-800">
                  {totals.returned}
                </dd>
              </div>

              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-1 text-slate-500">
                  <PackageX size={13} className="text-rose-500" />
                  <span>Damaged & Missing</span>
                </dt>
                <dd className="font-bold tabular-nums text-rose-600">
                  {totals.damaged + totals.missing}
                </dd>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-[#faf8f5] px-2.5 py-2 font-bold">
                <dt className="text-slate-700">Pending Jars</dt>
                <dd
                  className={`tabular-nums ${
                    totals.pending > 0 ? "text-amber-600" : "text-emerald-600"
                  }`}
                >
                  {totals.pending}
                </dd>
              </div>
            </dl>
          </section>
        </aside>

        {/* RIGHT COLUMN: TRIP HISTORY LEDGER */}
        <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
          {/* Filter Tabs + Search Bar */}
          <div className="flex flex-col gap-2.5 border-b border-slate-100 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {FILTER_TABS.map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`h-8 shrink-0 rounded-xl px-3 text-xs font-semibold transition ${
                      active
                        ? "bg-indigo-600 text-white shadow-2xs"
                        : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative min-w-0 sm:w-56">
              <Search
                size={13}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={amritStaticT("Search trip, area, vehicle...")}
                aria-label={amritStaticT("Search trip history")}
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

          {filtered.length ? (
            <>
              {/* Mobile Compact Trip Cards */}
              <ResponsiveOnly at="md" wide={false}>{()=>(<div data-jv-motion-list="true" className="divide-y divide-slate-100 md:hidden">
                {filtered.map((r) => {
                  const pendingCount = Number(r.pending_jars || 0);

                  return (
                    <article key={r.id} className="space-y-2.5 p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900">
                              {r.trip_label || "Trip"}
                            </span>
                            <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600">
                              {dateLabel(r.dispatch_date)}
                            </span>
                          </div>

                          <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-slate-500">
                            <MapPin
                              size={11}
                              className="shrink-0 text-slate-400"
                            />
                            <span>{r.area || "Area not specified"}</span>
                            {r.vehicle_number && (
                              <span className="font-mono text-slate-400">
                                · {r.vehicle_number}
                              </span>
                            )}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                            pendingCount > 0
                              ? "border-amber-200 bg-amber-50 text-amber-700"
                              : "border-emerald-200 bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {pendingCount} pending
                        </span>
                      </div>

                      {/* 5-Column Mini Jar Stats */}
                      <div className="grid grid-cols-5 gap-1 rounded-xl border border-slate-100 bg-[#faf8f5]/85 p-2 text-center">
                        <div>
                          <p className="text-[9px] font-bold uppercase text-slate-400">
                            Taken
                          </p>
                          <p className="text-xs font-extrabold tabular-nums text-slate-800">
                            {Number(r.jars_taken || 0)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[9px] font-bold uppercase text-slate-400">
                            Deliv
                          </p>
                          <p className="text-xs font-extrabold tabular-nums text-emerald-600">
                            {Number(r.jars_delivered || 0)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[9px] font-bold uppercase text-slate-400">{amritStaticT("Ret")}</p>
                          <p className="text-xs font-extrabold tabular-nums text-slate-700">
                            {Number(r.jars_returned || 0)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[9px] font-bold uppercase text-slate-400">
                            Dmg
                          </p>
                          <p className="text-xs font-extrabold tabular-nums text-rose-600">
                            {Number(r.jars_damaged || 0)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[9px] font-bold uppercase text-slate-400">
                            Miss
                          </p>
                          <p className="text-xs font-extrabold tabular-nums text-rose-600">
                            {Number(r.jars_missing || 0)}
                          </p>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>)}</ResponsiveOnly>

              {/* Desktop Ledger Table */}
              <ResponsiveOnly at="md" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[740px] text-left text-xs">
                  <thead className="border-b border-slate-100 bg-[#faf8f5]/80 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      {[
                        "Date",
                        "Trip / Area",
                        "Vehicle",
                        "Taken",
                        "Delivered",
                        "Returned",
                        "Dmg / Miss",
                        "Pending",
                      ].map((heading) => (
                        <th key={heading} className="px-4 py-3">
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((r) => {
                      const pendingCount = Number(r.pending_jars || 0);
                      const lossCount =
                        Number(r.jars_damaged || 0) +
                        Number(r.jars_missing || 0);

                      return (
                        <tr
                          key={r.id}
                          className="transition hover:bg-[#faf8f5]/60"
                        >
                          <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-700">
                            {dateLabel(r.dispatch_date)}
                          </td>

                          <td className="px-4 py-3">
                            <p className="font-bold text-slate-900">
                              {r.trip_label || "Trip"}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                              <MapPin size={11} className="text-slate-400" />
                              <span>{r.area || "Area not specified"}</span>
                            </p>
                          </td>

                          <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                            {r.vehicle_number || "—"}
                          </td>

                          <td className="px-4 py-3 font-bold tabular-nums text-slate-800">
                            {Number(r.jars_taken || 0)}
                          </td>

                          <td className="px-4 py-3 font-bold tabular-nums text-emerald-600">
                            {Number(r.jars_delivered || 0)}
                          </td>

                          <td className="px-4 py-3 tabular-nums text-slate-700">
                            {Number(r.jars_returned || 0)}
                          </td>

                          <td className="px-4 py-3 tabular-nums text-rose-600">
                            {lossCount}
                          </td>

                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                                pendingCount > 0
                                  ? "border-amber-200 bg-amber-50 text-amber-700"
                                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {pendingCount}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>)}</ResponsiveOnly>
            </>
          ) : (
            <div className="p-6">
              <Empty>
                {query || statusFilter !== "all"
                  ? "No matching trip records found."
                  : "No trip records found for this month."}
              </Empty>
            </div>
          )}
        </section>
      </div>

      {/* FLOATING ADD TRIP ACTION (MOBILE) */}
      <button
        type="button"
        onClick={() => {
          setFormOpen(true);
          setError("");
          setSuccess("");
        }}
        className="fixed bottom-20 right-4 z-40 inline-flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700 active:scale-[0.98] lg:hidden"
      >
        <Plus size={16} />
        <span>Add Trip</span>
      </button>

      {/* ADD TRIP MODAL */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#161822]/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busy) {
              setFormOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-trip-modal-title"
            className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-t-3xl border border-slate-200/80 bg-[#faf8f5] shadow-2xl sm:rounded-2xl"
          >
            {/* Dark Slate Modal Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between bg-[#161822] px-4 py-3 text-white sm:px-5">
              <div className="flex min-w-0 items-center gap-2.5">
                <Sparkles size={15} className="shrink-0 text-amber-400" />
                <div className="min-w-0">
                  <h3
                    id="add-trip-modal-title"
                    className="text-xs font-bold uppercase tracking-wider sm:text-sm"
                  >{amritStaticT("Add Delivery Trip")}</h3>
                  <p className="text-[11px] text-slate-400">
                    Record trip details and jar movement
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => !busy && setFormOpen(false)}
                disabled={busy}
                aria-label={amritStaticT("Close dialog")}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-white/20 disabled:opacity-50"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-3.5 sm:p-5">
              <form onSubmit={submit} className="space-y-3.5">
                {/* SECTION 1: TRIP INFORMATION */}
                <section className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <CalendarDays size={15} className="text-indigo-600" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Trip Information")}</h4>
                  </div>

                  <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                    <FormField
                      label={amritStaticT("Trip Date *")}
                      type="date"
                      value={form.dispatch_date}
                      onChange={(v) => change("dispatch_date", v)}
                      required
                    />

                    <FormField
                      label={amritStaticT("Trip / Shift")}
                      value={form.trip_label}
                      onChange={(v) => change("trip_label", v)}
                      placeholder={amritStaticT("Morning / Trip 1")}
                    />

                    <FormField
                      label={amritStaticT("Delivery Area")}
                      value={form.area}
                      onChange={(v) => change("area", v)}
                      placeholder={amritStaticT("Area / Locality")}
                    />

                    <FormField
                      label={amritStaticT("Vehicle Number")}
                      value={form.vehicle_number}
                      onChange={(v) => change("vehicle_number", v)}
                      placeholder="JH-01-AB-1234"
                    />
                  </div>
                </section>

                {/* SECTION 2: JAR MOVEMENT */}
                <section className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <PackageCheck size={15} className="text-indigo-600" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Jar Movement Details")}</h4>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                    <FormField
                      label={amritStaticT("Jars Taken *")}
                      type="number"
                      min="1"
                      step="1"
                      value={form.jars_taken}
                      onChange={(v) => change("jars_taken", v)}
                      placeholder="0"
                      required
                    />

                    <FormField
                      label={amritStaticT("Delivered")}
                      type="number"
                      min="0"
                      step="1"
                      value={form.jars_delivered}
                      onChange={(v) => change("jars_delivered", v)}
                      placeholder="0"
                    />

                    <FormField
                      label={amritStaticT("Returned")}
                      type="number"
                      min="0"
                      step="1"
                      value={form.jars_returned}
                      onChange={(v) => change("jars_returned", v)}
                      placeholder="0"
                    />

                    <FormField
                      label={amritStaticT("Damaged")}
                      type="number"
                      min="0"
                      step="1"
                      value={form.jars_damaged}
                      onChange={(v) => change("jars_damaged", v)}
                      placeholder="0"
                    />

                    <FormField
                      label={amritStaticT("Missing")}
                      type="number"
                      min="0"
                      step="1"
                      value={form.jars_missing}
                      onChange={(v) => change("jars_missing", v)}
                      placeholder="0"
                    />
                  </div>

                  {/* PENDING CALCULATION */}
                  <div
                    className={`mt-3 rounded-xl border px-3.5 py-2.5 ${
                      pendingPreview < 0
                        ? "border-rose-200 bg-rose-50/85"
                        : "border-slate-200/80 bg-[#faf8f5]/85"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          Pending Jars
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Taken − Delivered − Returned − Damaged − Missing
                        </p>
                      </div>

                      <div className="text-right">
                        <p
                          className={`text-xl font-extrabold tabular-nums ${
                            pendingPreview < 0
                              ? "text-rose-600"
                              : pendingPreview > 0
                              ? "text-amber-600"
                              : "text-emerald-600"
                          }`}
                        >
                          {pendingPreview}
                        </p>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Remaining
                        </p>
                      </div>
                    </div>

                    {pendingPreview < 0 && (
                      <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
                        Jar quantities exceed the total jars taken.
                      </p>
                    )}
                  </div>
                </section>

                {/* SECTION 3: NOTES */}
                <section className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <ClipboardList size={15} className="text-indigo-600" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Trip Notes")}</h4>
                  </div>

                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={(e) => change("notes", e.target.value)}
                    placeholder="Add trip remarks, collection issues or other details..."
                    className="w-full resize-y rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-3 py-2 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 sm:text-sm"
                  />
                </section>

                {/* ACTIONS */}
                <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={resetForm}
                    disabled={busy}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RotateCcw size={14} />
                    <span>{amritStaticT("Reset")}</span>
                  </button>

                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {busy ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Plus size={15} />
                    )}
                    <span>{busy ? amritStaticT("Saving...") : amritStaticT("Save Delivery Trip")}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
