import ResponsiveOnly from "../../../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../../../i18n/LanguageProvider";
import { useMemo, useState } from "react";
import {
  Filter,
  ChevronDown,
  RotateCcw,
  CalendarOff,
  Search,
  Plus,
  X,
  PauseCircle,
  Clock,
  CheckCircle2,
  LoaderCircle,
  AlertCircle,
  Trash2,
  Sparkles,
} from "lucide-react";

const LEAVE_TYPES = [
  { value: "Skip Delivery", label: "Skip Delivery" },
  { value: "Vacation", label: "Vacation" },
  { value: "Temporary Hold", label: "Temporary Hold" },
  { value: "Other", label: "Other" },
];

const SHIFTS = [
  { value: "All", label: "Full Day" },
  { value: "Morning", label: "Morning" },
  { value: "Evening", label: "Evening" },
];

const today = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const addDays = (baseDate, days) => {
  const date = new Date(`${baseDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return baseDate;
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getStatus = (leave) => {
  const value = String(
    leave.status || leave.leaveStatus || leave.leave_status || ""
  ).toLowerCase();

  if (["cancelled", "canceled"].includes(value)) return "Cancelled";
  if (["approved", "active"].includes(value)) return "Approved";
  if (value === "rejected") return "Rejected";
  if (value === "pending") return "Pending";

  return value ? value.charAt(0).toUpperCase() + value.slice(1) : "—";
};

const getFromDate = (leave) =>
  leave.fromDate ||
  leave.from_date ||
  leave.leaveDate ||
  leave.leave_date ||
  leave.date;

const getToDate = (leave) =>
  leave.toDate || leave.to_date || getFromDate(leave);

const getStatusClass = (status) => {
  switch (status.toLowerCase()) {
    case "approved":
      return "border-emerald-200/80 bg-emerald-50 text-emerald-700";

    case "cancelled":
      return "border-rose-200/80 bg-rose-50 text-rose-700";

    case "rejected":
      return "border-red-200/80 bg-red-50 text-red-700";

    case "pending":
      return "border-amber-200/80 bg-amber-50 text-amber-800";

    default:
      return "border-[#ECEAE2] bg-[#FAF9F5] text-slate-600";
  }
};

/* ----------------------------------
   Add Leave Popup
---------------------------------- */

function AddLeaveModal({ customer, saving, onClose, onSave }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [form, setForm] = useState({
    type: "Skip Delivery",
    fromDate: today(),
    toDate: today(),
    shift: "All",
    reason: "",
  });

  const [error, setError] = useState("");

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!customer?.id) {
      setError("Customer information is missing.");
      return;
    }

    if (!form.fromDate || !form.toDate) {
      setError("Please select both dates.");
      return;
    }

    if (form.toDate < form.fromDate) {
      setError("To date cannot be earlier than from date.");
      return;
    }

    if (!form.reason.trim()) {
      setError("Please enter a reason.");
      return;
    }

    if (form.reason.trim().length > 250) {
      setError("Reason cannot exceed 250 characters.");
      return;
    }

    try {
      await onSave({
        customerId: customer.id,
        fromDate: form.fromDate,
        toDate: form.toDate,
        shift: form.shift,
        reason: `${form.type} — ${form.reason.trim()}`,
      });
    } catch (err) {
      setError(err?.message || "Unable to create leave record.");
    }
  };

  const inputClass =
    "h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs sm:text-sm font-bold text-[#20223A] outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#20223A]/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-leave-title"
        className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[24px] border border-[#E6E4DD] bg-white shadow-2xl sm:rounded-[24px]"
      >
        <header className="flex items-center justify-between bg-gradient-to-r from-[#20223A] via-[#282B4A] to-[#1A1C30] px-4 py-3.5 text-white sm:px-5">
          <div>
            <h2
              id="add-leave-title"
              className="text-base font-extrabold text-white"
            >{amritStaticT("Add Customer Leave")}</h2>

            <p className="mt-0.5 text-xs text-slate-300">
              {customer?.name || "Customer"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label={amritStaticT("Close popup")}
            className="rounded-xl p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </header>

        <form
          id="customer-leave-form"
          onSubmit={handleSubmit}
          className="space-y-3.5 overflow-y-auto p-4 sm:p-5"
        >
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-[#EEF0FF]/80 to-white p-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">
              Customer Account
            </p>

            <p className="mt-1 text-sm font-extrabold text-[#20223A]">
              {customer?.name || "Unknown customer"}
            </p>

            {customer?.phone && (
              <p className="mt-0.5 text-xs text-slate-500">{customer.phone}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#20223A]">{amritStaticT("Pause Type")}</label>

            <select
              value={form.type}
              onChange={(event) => updateField("type", event.target.value)}
              className={inputClass}
            >
              {LEAVE_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {amritStaticT(type.label)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#20223A]">{amritStaticT("From Date")}</label>

                <input
                  type="date"
                  required
                  min={today()}
                  value={form.fromDate}
                  onChange={(event) => {
                    const value = event.target.value;

                    setForm((current) => ({
                      ...current,
                      fromDate: value,
                      toDate:
                        current.toDate < value ? value : current.toDate,
                    }));

                    setError("");
                  }}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#20223A]">{amritStaticT("To Date")}</label>

                <input
                  type="date"
                  required
                  min={form.fromDate || today()}
                  value={form.toDate}
                  onChange={(event) =>
                    updateField("toDate", event.target.value)
                  }
                  className={inputClass}
                />
              </div>
            </div>

            {/* Quick Duration Chips */}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[
                { label: "1 Day", offset: 0 },
                { label: "3 Days", offset: 2 },
                { label: "1 Week", offset: 6 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    updateField(
                      "toDate",
                      addDays(form.fromDate || today(), preset.offset)
                    )
                  }
                  className="rounded-lg border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-1 text-[10px] font-bold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#20223A]">{amritStaticT("Delivery Shift")}</label>

            <div className="grid grid-cols-3 gap-2">
              {SHIFTS.map((shift) => {
                const active = form.shift === shift.value;

                return (
                  <button
                    key={shift.value}
                    type="button"
                    onClick={() => updateField("shift", shift.value)}
                    className={`h-10 rounded-xl border px-2 text-xs font-bold transition active:scale-95 ${
                      active
                        ? "border-indigo-600 bg-indigo-600 text-white shadow-2xs"
                        : "border-[#E6E4DD] bg-[#FAF9F5] text-slate-600 hover:bg-white hover:text-[#20223A]"
                    }`}
                  >
                    {amritStaticT(shift.label)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#20223A]">{amritStaticT("Reason / Notes")}</label>

            <textarea
              rows={3}
              maxLength={250}
              required
              value={form.reason}
              onChange={(event) => updateField("reason", event.target.value)}
              placeholder="Example: Customer out of station..."
              className="w-full resize-none rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 py-2.5 text-xs sm:text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
            />

            <p className="mt-1 text-right text-[10px] text-slate-400 tabular-nums">
              {form.reason.length}/250
            </p>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/80 p-2.5 text-[11px] leading-relaxed text-amber-900">
            <AlertCircle size={15} className="mt-0.5 shrink-0 text-amber-700" />

            <p>
              This records a delivery pause request. Approved leave dates skip
              automated delivery schedules.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs font-medium text-rose-800"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}
        </form>

        <footer className="flex gap-2.5 border-t border-[#F1EFEA] bg-[#FAF9F5] p-3.5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-10 flex-1 rounded-xl border border-[#E6E4DD] bg-white px-3 text-xs sm:text-sm font-bold text-[#20223A] transition hover:bg-slate-50 disabled:opacity-50"
          >{amritStaticT("Cancel")}</button>

          <button
            type="submit"
            form="customer-leave-form"
            disabled={saving}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <LoaderCircle size={15} className="animate-spin" />
            ) : (
              <Plus size={15} />
            )}

            <span>{saving ? amritStaticT("Saving...") : amritStaticT("Save Leave")}</span>
          </button>
        </footer>
      </section>
    </div>
  );
}

/* ----------------------------------
   Summary Card
---------------------------------- */

function SummaryCard({ label, value, icon: Icon, tone }) {
  const tones = {
    indigo: "bg-indigo-50 text-indigo-700 ring-indigo-100",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    amber: "bg-amber-50 text-amber-800 ring-amber-100",
  };

  return (
    <div className="min-w-0 rounded-2xl border border-[#E6E4DD] bg-white p-3 shadow-[0_6px_20px_rgba(32,34,58,0.035)] sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {label}
        </p>

        <span
          className={`flex size-7 sm:size-8 shrink-0 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}
        >
          <Icon size={15} />
        </span>
      </div>

      <p className="mt-1.5 text-lg sm:text-2xl font-extrabold text-[#20223A] tabular-nums">
        {value}
      </p>
    </div>
  );
}

/* ----------------------------------
   Main Component
---------------------------------- */

export default function CustomerLeavesSection({
  customer,
  leaves = [],
  loading = false,
  error = "",
  onAddLeave,
  onCancelLeave,
  cancellingId = null,
  isArchived = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [showFilters, setShowFilters] = useState(false);
  const [showAddLeave, setShowAddLeave] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [actionError, setActionError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const safeLeaves = Array.isArray(leaves) ? leaves : [];

  const filteredLeaves = useMemo(() => {
    return safeLeaves.filter((leave) => {
      const start = getFromDate(leave);
      const date = start ? String(start).slice(0, 10) : "";
      const status = getStatus(leave).toLowerCase();
      const reason = String(leave.reason || leave.description || "");
      const shift = String(leave.shift || "");

      const searchValue = search.toLowerCase();

      const matchesSearch =
        !search ||
        reason.toLowerCase().includes(searchValue) ||
        shift.toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === "all" || status === statusFilter;

      const matchesFrom = !fromDate || (date && date >= fromDate);

      const matchesTo = !toDate || (date && date <= toDate);

      return matchesSearch && matchesStatus && matchesFrom && matchesTo;
    });
  }, [safeLeaves, search, statusFilter, fromDate, toDate]);

  const approvedCount = safeLeaves.filter(
    (item) => getStatus(item) === "Approved"
  ).length;

  const cancelledCount = safeLeaves.filter(
    (item) => getStatus(item) === "Cancelled"
  ).length;

  const pendingCount = safeLeaves.filter(
    (item) => getStatus(item) === "Pending"
  ).length;

  const hasActiveFilters = Boolean(
    search || statusFilter !== "all" || fromDate || toDate
  );

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setFromDate("");
    setToDate("");
  };

  const handleAddLeave = async (payload) => {
    if (typeof onAddLeave !== "function") {
      throw new Error(
        "Leave save is not connected. Please connect the onAddLeave handler."
      );
    }

    setSaving(true);
    setActionError("");
    setSuccess("");

    try {
      await onAddLeave(payload);

      setShowAddLeave(false);
      setSuccess("Customer leave added successfully.");
    } catch (err) {
      setActionError(err?.message || "Unable to add leave.");
      throw err;
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-labelledby="customer-leaves-heading"
      className="min-w-0 space-y-3.5 sm:space-y-5 font-sans text-[#20223A]"
    >
      {/* EXECUTIVE DARK HERO HEADER */}
      <header className="relative overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#2E3154] bg-gradient-to-br from-[#20223A] via-[#282B4A] to-[#1A1C30] p-4 text-white shadow-[0_12px_32px_rgba(32,34,58,0.12)] sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-indigo-500/20 blur-2xl" />

        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
                <Sparkles size={10} aria-hidden="true" />
                Delivery Pauses
              </span>

              <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-200 tabular-nums">
                {cancelledCount}{" " + amritStaticT("Cancelled")}</span>
            </div>

            <h2
              id="customer-leaves-heading"
              className="mt-1.5 text-base sm:text-xl font-extrabold tracking-tight text-white"
            >{amritStaticT("Customer Leaves & Holds")}</h2>

            <p className="mt-0.5 text-[11px] sm:text-xs text-slate-300">
              {customer?.name || "Customer"} · Vacation skips & temporary delivery holds
            </p>
          </div>

          {!isArchived && (
            <button
              type="button"
              disabled={saving || !customer?.id}
              onClick={() => {
                setSuccess("");
                setActionError("");
                setShowAddLeave(true);
              }}
              className="inline-flex h-9 sm:h-10 shrink-0 items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-bold text-[#20223A] shadow-2xs transition hover:bg-indigo-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={15} strokeWidth={2.5} />
              <span>Add Leave</span>
            </button>
          )}
        </div>
      </header>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3.5">
        <SummaryCard
          label={amritStaticT("Total Leaves")}
          value={safeLeaves.length}
          icon={CalendarOff}
          tone="indigo"
        />

        <SummaryCard
          label={amritStaticT("Approved")}
          value={approvedCount}
          icon={CheckCircle2}
          tone="emerald"
        />

        <SummaryCard
          label={amritStaticT("Pending")}
          value={pendingCount}
          icon={Clock}
          tone="amber"
        />
      </div>

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-xs font-bold text-emerald-900"
        >
          <CheckCircle2 size={15} className="text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-900"
        >
          <span>{actionError}</span>

          <button
            type="button"
            onClick={() => setActionError("")}
            aria-label={amritStaticT("Dismiss error")}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* FILTER & SEARCH TOOLBAR */}
      <section className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Status Pills */}
          <div
            role="group"
            aria-label={amritStaticT("Filter leaves by status")}
            className="flex items-center gap-1 overflow-x-auto rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {[
              { key: "all", label: "All" },
              { key: "approved", label: "Approved" },
              { key: "pending", label: "Pending" },
              { key: "cancelled", label: "Cancelled" },
              { key: "rejected", label: "Rejected" },
            ].map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(tab.key)}
                  className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${
                    active
                      ? "bg-[#20223A] text-white shadow-2xs"
                      : "text-slate-600 hover:text-[#20223A]"
                  }`}
                >
                  {amritStaticT(tab.label)}
                </button>
              );
            })}
          </div>

          {/* Search & Date Toggle */}
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1 sm:w-56">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={amritStaticT("Search reason or shift...")}
                className="h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] pl-9 pr-3 text-xs sm:text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowFilters((value) => !value)}
              aria-expanded={showFilters}
              className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                showFilters || fromDate || toDate
                  ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                  : "border-[#E6E4DD] bg-[#FAF9F5] text-[#20223A] hover:bg-white"
              }`}
            >
              <Filter size={14} />
              <span>Dates</span>
              <ChevronDown
                size={14}
                className={`transition-transform ${
                  showFilters ? "rotate-180" : ""
                }`}
              />
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl px-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100 hover:text-[#20223A]"
              >
                <RotateCcw size={13} />
                <span className="hidden sm:inline">{amritStaticT("Reset")}</span>
              </button>
            )}
          </div>
        </div>

        {showFilters && (
          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-[#F1EFEA] pt-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[11px] font-bold text-slate-600">{amritStaticT("From Date")}</label>

              <input
                type="date"
                value={fromDate}
                onChange={(event) => setFromDate(event.target.value)}
                className="h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs sm:text-sm font-bold text-[#20223A] outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold text-slate-600">{amritStaticT("To Date")}</label>

              <input
                type="date"
                value={toDate}
                onChange={(event) => setToDate(event.target.value)}
                className="h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs sm:text-sm font-bold text-[#20223A] outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>
          </div>
        )}
      </section>

      {/* LEAVE HISTORY REGISTER */}
      <section className="min-w-0 overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]">
        <div className="flex items-center justify-between gap-2 border-b border-[#F1EFEA] px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-[#20223A]">{amritStaticT("Leave History")}</h3>

            <p className="mt-0.5 truncate text-[11px] text-slate-500">
              {customer?.name || "Customer"} · Delivery pause records
            </p>
          </div>

          <span className="shrink-0 rounded-full border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-0.5 text-[11px] font-bold text-slate-600 tabular-nums">
            {filteredLeaves.length}{" " + amritStaticT("records")}</span>
        </div>

        {loading ? (
          <div className="px-4 py-12 text-center text-xs sm:text-sm font-bold text-slate-500">{amritStaticT("Loading leave history...")}</div>
        ) : error ? (
          <div className="px-4 py-12 text-center text-xs sm:text-sm font-bold text-rose-600">
            {error}
          </div>
        ) : filteredLeaves.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
              <CalendarOff size={24} />
            </div>

            <p className="mt-3 text-sm font-extrabold text-[#20223A]">
              No leave records found
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Add a leave when a customer wants to pause deliveries.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <ResponsiveOnly at="sm" wide={false}>{()=>(<div data-jv-motion-list="true" className="space-y-2.5 bg-[#FAF9F5] p-2.5 sm:hidden">
              {filteredLeaves.map((leave, index) => {
                const from = getFromDate(leave);
                const to = getToDate(leave);
                const status = getStatus(leave);

                const canCancel =
                  typeof onCancelLeave === "function" &&
                  !isArchived &&
                  !["Cancelled", "Rejected"].includes(status);

                return (
                  <article
                    key={leave.id || `${from}-${index}`}
                    className="space-y-2.5 rounded-2xl border border-[#E6E4DD] bg-white p-3.5 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700">
                          <PauseCircle size={17} />
                        </span>

                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#20223A]">
                            {formatDate(from)}
                            {to && to !== from ? ` – ${formatDate(to)}` : ""}
                          </p>

                          <p className="mt-0.5 text-[10px] font-semibold text-slate-500">
                            Shift: {leave.shift || "All"}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${getStatusClass(
                          status
                        )}`}
                      >
                        {status}
                      </span>
                    </div>

                    <p className="break-words pl-11 text-xs leading-relaxed text-slate-600">
                      {leave.reason || leave.description || "—"}
                    </p>

                    {canCancel && (
                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          disabled={cancellingId === leave.id}
                          onClick={() => onCancelLeave(leave)}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-[11px] font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white disabled:opacity-50"
                        >
                          <Trash2 size={12} />

                          <span>
                            {cancellingId === leave.id
                              ? amritStaticT("Cancelling...")
                              : "Cancel Leave"}
                          </span>
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>)}</ResponsiveOnly>

            {/* Desktop Table */}
            <ResponsiveOnly at="sm" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[750px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#ECEAE2] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3.5">{amritStaticT("From Date")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("To Date")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("Shift")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("Reason")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("Status")}</th>
                    <th className="px-4 py-3.5 text-right">{amritStaticT("Action")}</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F1EFEA]">
                  {filteredLeaves.map((leave, index) => {
                    const from = getFromDate(leave);
                    const to = getToDate(leave);
                    const status = getStatus(leave);

                    const canCancel =
                      typeof onCancelLeave === "function" &&
                      !isArchived &&
                      !["Cancelled", "Rejected"].includes(status);

                    return (
                      <tr
                        key={leave.id || `${from}-${index}`}
                        className="transition-colors hover:bg-[#FAF9F5]"
                      >
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs font-bold text-[#20223A]">
                          {formatDate(from)}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 text-xs font-bold text-[#20223A]">
                          {formatDate(to)}
                        </td>

                        <td className="px-4 py-3.5 text-xs font-semibold text-slate-600">
                          {leave.shift || "All"}
                        </td>

                        <td className="max-w-[240px] px-4 py-3.5 text-xs text-slate-600">
                          <p className="truncate">
                            {leave.reason || leave.description || "—"}
                          </p>
                        </td>

                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${getStatusClass(
                              status
                            )}`}
                          >
                            {status}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-right">
                          {canCancel ? (
                            <button
                              type="button"
                              disabled={cancellingId === leave.id}
                              onClick={() => onCancelLeave(leave)}
                              className="rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white disabled:opacity-50"
                            >
                              {cancellingId === leave.id
                                ? amritStaticT("Cancelling...")
                                : amritStaticT("Cancel")}
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>)}</ResponsiveOnly>
          </>
        )}

        <div className="border-t border-[#F1EFEA] bg-[#FAF9F5] px-4 py-2.5 text-[11px] font-medium text-slate-500">{amritStaticT("Showing") + " "}{filteredLeaves.length}{" " + amritStaticT("of") + " "}{safeLeaves.length}{" " + amritStaticT("records")}</div>
      </section>

      {/* Add Leave Popup */}
      {showAddLeave && (
        <AddLeaveModal
          customer={customer}
          saving={saving}
          onClose={() => {
            if (!saving) {
              setShowAddLeave(false);
            }
          }}
          onSave={handleAddLeave}
        />
      )}
    </section>
  );
}
