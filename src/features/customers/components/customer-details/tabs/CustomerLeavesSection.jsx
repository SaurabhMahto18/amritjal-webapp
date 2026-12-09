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
    leave.status ||
      leave.leaveStatus ||
      leave.leave_status ||
      ""
  ).toLowerCase();

  if (["cancelled", "canceled"].includes(value)) return "Cancelled";
  if (["approved", "active"].includes(value)) return "Approved";
  if (value === "rejected") return "Rejected";
  if (value === "pending") return "Pending";

  return value
    ? value.charAt(0).toUpperCase() + value.slice(1)
    : "—";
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
      return "bg-emerald-50 text-emerald-700";

    case "cancelled":
      return "bg-rose-50 text-rose-700";

    case "rejected":
      return "bg-red-50 text-red-700";

    case "pending":
      return "bg-amber-50 text-amber-700";

    default:
      return "bg-slate-100 text-slate-600";
  }
};

/* ----------------------------------
   Add Leave Popup
---------------------------------- */

function AddLeaveModal({
  customer,
  saving,
  onClose,
  onSave,
}) {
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
    "w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !saving
        ) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-leave-title"
        className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
      >
        <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
          <div>
            <h2
              id="add-leave-title"
              className="text-base font-bold text-slate-900"
            >
              Add Customer Leave
            </h2>

            <p className="mt-0.5 text-xs text-slate-500">
              {customer?.name || "Customer"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close popup"
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </header>

        <form
          id="customer-leave-form"
          onSubmit={handleSubmit}
          className="space-y-3.5 overflow-y-auto p-4"
        >
          <div className="rounded-xl border border-teal-100 bg-teal-50/70 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-teal-700">
              Customer
            </p>

            <p className="mt-1 text-sm font-semibold text-slate-900">
              {customer?.name || "Unknown customer"}
            </p>

            {customer?.phone && (
              <p className="mt-0.5 text-xs text-slate-500">
                {customer.phone}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Pause Type
            </label>

            <select
              value={form.type}
              onChange={(event) =>
                updateField("type", event.target.value)
              }
              className={inputClass}
            >
              {LEAVE_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                From Date
              </label>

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
                      current.toDate < value
                        ? value
                        : current.toDate,
                  }));

                  setError("");
                }}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                To Date
              </label>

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

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Delivery Shift
            </label>

            <div className="grid grid-cols-3 gap-2">
              {SHIFTS.map((shift) => {
                const active = form.shift === shift.value;

                return (
                  <button
                    key={shift.value}
                    type="button"
                    onClick={() =>
                      updateField("shift", shift.value)
                    }
                    className={`min-h-10 rounded-xl border px-2 text-xs font-semibold transition ${
                      active
                        ? "border-teal-500 bg-teal-50 text-teal-700"
                        : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    {shift.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Reason / Notes
            </label>

            <textarea
              rows={3}
              maxLength={250}
              required
              value={form.reason}
              onChange={(event) =>
                updateField("reason", event.target.value)
              }
              placeholder="Example: Customer out of station..."
              className="w-full resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />

            <p className="mt-1 text-right text-[10px] text-slate-400">
              {form.reason.length}/250
            </p>
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-2.5 text-[11px] leading-relaxed text-amber-800">
            <AlertCircle size={15} className="mt-0.5 shrink-0" />

            <p>
              This records a delivery pause request. Make sure your
              delivery scheduling logic respects approved leave dates.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </form>

        <footer className="flex gap-2 border-t border-slate-100 bg-slate-50/70 p-3">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="min-h-10 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            form="customer-leave-form"
            disabled={saving}
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-teal-700 px-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Plus size={16} />
            )}

            {saving ? "Saving..." : "Save Leave"}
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
    teal: "bg-teal-50 text-teal-700",
    emerald: "bg-emerald-50 text-emerald-700",
    rose: "bg-rose-50 text-rose-700",
  };

  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 sm:rounded-2xl sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[10px] font-medium text-slate-500 sm:text-xs">
          {label}
        </p>

        <span className={`rounded-lg p-1.5 ${tones[tone]}`}>
          <Icon size={15} />
        </span>
      </div>

      <p className="mt-2 text-xl font-bold text-slate-900 tabular-nums">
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
      const reason = String(
        leave.reason || leave.description || ""
      );
      const shift = String(leave.shift || "");

      const searchValue = search.toLowerCase();

      const matchesSearch =
        !search ||
        reason.toLowerCase().includes(searchValue) ||
        shift.toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === "all" || status === statusFilter;

      const matchesFrom =
        !fromDate || (date && date >= fromDate);

      const matchesTo =
        !toDate || (date && date <= toDate);

      return (
        matchesSearch &&
        matchesStatus &&
        matchesFrom &&
        matchesTo
      );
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
    <div className="min-w-0 space-y-3 pb-20 sm:space-y-4 sm:pb-6">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <SummaryCard
          label="Total Leaves"
          value={safeLeaves.length}
          icon={CalendarOff}
          tone="teal"
        />

        <SummaryCard
          label="Approved"
          value={approvedCount}
          icon={CheckCircle2}
          tone="emerald"
        />

        <SummaryCard
          label="Pending"
          value={pendingCount}
          icon={Clock}
          tone="rose"
        />
      </div>

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 size={15} />
          {success}
        </div>
      )}

      {actionError && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-100 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
          <span>{actionError}</span>

          <button
            type="button"
            onClick={() => setActionError("")}
            aria-label="Dismiss error"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Filters */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-2 p-3">
          <div className="flex items-center gap-2">
            <Filter size={15} className="text-slate-500" />

            <span className="text-xs font-semibold text-slate-700">
              Leave History Filters
            </span>

            {hasActiveFilters && (
              <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[9px] font-semibold text-teal-700">
                Active
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-medium text-slate-500 hover:bg-slate-50"
              >
                <RotateCcw size={12} />
                Reset
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                setShowFilters((value) => !value)
              }
              aria-expanded={showFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50"
            >
              {showFilters ? "Hide" : "Show"}

              <ChevronDown
                size={13}
                className={`transition-transform ${
                  showFilters ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="grid grid-cols-2 gap-2.5 border-t border-slate-100 bg-slate-50/70 p-3">
            <div className="col-span-2">
              <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                Search
              </label>

              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search reason or shift..."
                  className="min-h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs outline-none focus:border-teal-400"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                Status
              </label>

              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value)
                }
                className="min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs outline-none focus:border-teal-400"
              >
                <option value="all">All Status</option>
                <option value="approved">Approved</option>
                <option value="pending">Pending</option>
                <option value="cancelled">Cancelled</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                From Date
              </label>

              <input
                type="date"
                value={fromDate}
                onChange={(event) =>
                  setFromDate(event.target.value)
                }
                className="min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs outline-none focus:border-teal-400"
              />
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                To Date
              </label>

              <input
                type="date"
                value={toDate}
                onChange={(event) =>
                  setToDate(event.target.value)
                }
                className="min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs outline-none focus:border-teal-400"
              />
            </div>
          </div>
        )}
      </section>

      {/* Leave History */}
      <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-3 sm:px-4">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900">
              Leave History
            </h3>

            <p className="mt-0.5 truncate text-[10px] text-slate-400">
              {customer?.name || "Customer"} · Delivery pause records
            </p>
          </div>

          <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[10px] font-semibold text-rose-700">
            {cancelledCount} Cancelled
          </span>
        </div>

        {loading ? (
          <div className="px-4 py-10 text-center text-sm text-slate-400">
            Loading leave history...
          </div>
        ) : error ? (
          <div className="px-4 py-10 text-center text-sm text-rose-500">
            {error}
          </div>
        ) : filteredLeaves.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <CalendarOff
              size={28}
              className="mx-auto mb-2 text-slate-300"
            />

            <p className="text-sm font-semibold text-slate-700">
              No leave records found
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Add a leave when a customer wants to pause deliveries.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="divide-y divide-slate-100 sm:hidden">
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
                    className="space-y-2.5 px-3 py-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                          <PauseCircle size={17} />
                        </span>

                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-800">
                            {formatDate(from)}
                            {to && to !== from
                              ? ` – ${formatDate(to)}`
                              : ""}
                          </p>

                          <p className="mt-1 text-[10px] text-slate-500">
                            Shift: {leave.shift || "All"}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-semibold ${getStatusClass(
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
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={cancellingId === leave.id}
                          onClick={() => onCancelLeave(leave)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-[10px] font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                        >
                          <Trash2 size={12} />

                          {cancellingId === leave.id
                            ? "Cancelling..."
                            : "Cancel Leave"}
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[750px] text-left text-sm">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">
                      From Date
                    </th>

                    <th className="px-4 py-3 font-semibold">
                      To Date
                    </th>

                    <th className="px-4 py-3 font-semibold">
                      Shift
                    </th>

                    <th className="px-4 py-3 font-semibold">
                      Reason
                    </th>

                    <th className="px-4 py-3 font-semibold">
                      Status
                    </th>

                    <th className="px-4 py-3 text-right font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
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
                        className="transition-colors hover:bg-slate-50/70"
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                          {formatDate(from)}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                          {formatDate(to)}
                        </td>

                        <td className="px-4 py-3 text-xs text-slate-600">
                          {leave.shift || "All"}
                        </td>

                        <td className="max-w-[240px] px-4 py-3 text-xs text-slate-600">
                          <p className="truncate">
                            {leave.reason || leave.description || "—"}
                          </p>
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${getStatusClass(
                              status
                            )}`}
                          >
                            {status}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-right">
                          {canCancel ? (
                            <button
                              type="button"
                              disabled={cancellingId === leave.id}
                              onClick={() => onCancelLeave(leave)}
                              className="rounded-lg border border-rose-200 px-3 py-1.5 text-[10px] font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                            >
                              {cancellingId === leave.id
                                ? "Cancelling..."
                                : "Cancel"}
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">
                              —
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div className="border-t border-slate-100 px-3 py-2.5 text-[10px] text-slate-400 sm:px-4">
          Showing {filteredLeaves.length} of {safeLeaves.length} records
        </div>
      </section>

      {/* Floating Add Leave Button */}
      {!isArchived && (
        <button
          type="button"
          disabled={saving || !customer?.id}
          onClick={() => {
            setSuccess("");
            setActionError("");
            setShowAddLeave(true);
          }}
          className="fixed bottom-5 right-4 z-40 inline-flex min-h-12 items-center gap-2 rounded-full bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-900/20 transition hover:-translate-y-0.5 hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 sm:bottom-7 sm:right-7"
        >
          <Plus size={18} strokeWidth={2.5} />
          Add Leave
        </button>
      )}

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
    </div>
  );
}