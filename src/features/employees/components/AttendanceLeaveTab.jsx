import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  XCircle,
  Clock3,
  CalendarOff,
  Plus,
  X,
  ClipboardCheck,
  CalendarPlus,
  Loader2,
  Sparkles,
} from "lucide-react";

import { employeeService } from "../services/employeeService";
import { ErrorText } from "./shared";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function localToday() {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function getCalendarDays(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  const firstDay = new Date(year, monthNumber - 1, 1);
  const totalDays = new Date(year, monthNumber, 0).getDate();
  const mondayOffset = (firstDay.getDay() + 6) % 7;

  return [
    ...Array(mondayOffset).fill(null),
    ...Array.from({ length: totalDays }, (_, index) =>
      `${year}-${String(monthNumber).padStart(2, "0")}-${String(
        index + 1
      ).padStart(2, "0")}`
    ),
  ];
}

function getMonthName(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(year, monthNumber - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getApprovedLeaveDates(leaves) {
  const dates = new Set();

  leaves.forEach((leave) => {
    if (leave.status && leave.status !== "approved") return;
    if (!leave.start_date) return;

    const start = new Date(`${leave.start_date}T00:00:00`);
    const end = new Date(`${leave.end_date || leave.start_date}T00:00:00`);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return;

    for (
      const date = new Date(start);
      date <= end;
      date.setDate(date.getDate() + 1)
    ) {
      dates.add(
        [
          date.getFullYear(),
          String(date.getMonth() + 1).padStart(2, "0"),
          String(date.getDate()).padStart(2, "0"),
        ].join("-")
      );
    }
  });

  return dates;
}

const DAY_STYLES = {
  present:
    "border-emerald-200/80 bg-emerald-50/90 text-emerald-800 hover:bg-emerald-100",
  absent: "border-rose-200/80 bg-rose-50/90 text-rose-800 hover:bg-rose-100",
  leave: "border-amber-200/80 bg-amber-50/90 text-amber-800 hover:bg-amber-100",
  half_day:
    "border-orange-200/80 bg-orange-50/90 text-orange-800 hover:bg-orange-100",
  weekly_off:
    "border-slate-200/80 bg-slate-100/80 text-slate-600 hover:bg-slate-200/80",
  holiday:
    "border-indigo-200/80 bg-indigo-50/80 text-indigo-800 hover:bg-indigo-100",
  not_marked:
    "border-slate-200/70 bg-[#faf8f5]/60 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50",
};

const LEGEND = [
  ["Present", "bg-emerald-500"],
  ["Absent", "bg-rose-500"],
  ["Leave", "bg-amber-400"],
  ["Half Day", "bg-orange-400"],
  ["Weekly Off", "bg-slate-400"],
  ["Holiday", "bg-indigo-500"],
  ["Unmarked", "bg-slate-300"],
];

const ATTENDANCE_OPTIONS = [
  ["present", "Present"],
  ["absent", "Absent"],
  ["half_day", "Half Day"],
  ["weekly_off", "Weekly Off"],
  ["holiday", "Holiday"],
];

const inputClass =
  "mt-1 h-10 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 sm:text-sm";

export default function AttendanceLeaveTab({ employee, month, onMonthChange }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const initialDate = localToday();
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [activeModal, setActiveModal] = useState(null);

  const [selectedDate, setSelectedDate] = useState(
    initialDate.startsWith(month) ? initialDate : `${month}-01`
  );
  const [status, setStatus] = useState("present");
  const [notes, setNotes] = useState("");

  const [leaveType, setLeaveType] = useState("casual");
  const [leaveStart, setLeaveStart] = useState(initialDate);
  const [leaveEnd, setLeaveEnd] = useState(initialDate);
  const [reason, setReason] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [attendanceRows, leaveRows] = await Promise.all([
        employeeService.attendance(employee.id, month),
        employeeService.leaves(employee.id),
      ]);
      setAttendance(attendanceRows || []);
      setLeaves(leaveRows || []);
    } catch (err) {
      setError(err?.message || "Unable to load attendance and leave records.");
    }
  }, [employee.id, month]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!selectedDate.startsWith(month)) {
      setSelectedDate(`${month}-01`);
    }
  }, [month, selectedDate]);

  const calendarDays = useMemo(() => getCalendarDays(month), [month]);

  const attendanceMap = useMemo(() => {
    const map = {};
    attendance.forEach((row) => {
      map[row.attendance_date] = row;
    });
    return map;
  }, [attendance]);

  const approvedLeaveDates = useMemo(
    () => getApprovedLeaveDates(leaves),
    [leaves]
  );

  const getDayStatus = useCallback(
    (date) => {
      const record = attendanceMap[date];
      if (record) return record.status;
      if (approvedLeaveDates.has(date)) return "leave";
      return "not_marked";
    },
    [attendanceMap, approvedLeaveDates]
  );

  const counts = useMemo(() => {
    const result = {
      present: 0,
      absent: 0,
      half_day: 0,
      leave: 0,
      weekly_off: 0,
      holiday: 0,
    };

    calendarDays.forEach((date) => {
      if (!date) return;
      const dayStatus = getDayStatus(date);
      if (Object.prototype.hasOwnProperty.call(result, dayStatus)) {
        result[dayStatus] += 1;
      }
    });

    return result;
  }, [calendarDays, getDayStatus]);

  const totalMonthDays = calendarDays.filter(Boolean).length;
  const notMarked = calendarDays.filter(
    (date) => date && getDayStatus(date) === "not_marked"
  ).length;
  const markedDays = totalMonthDays - notMarked;
  const markedPercent =
    totalMonthDays > 0 ? Math.round((markedDays / totalMonthDays) * 100) : 0;

  const selectedRecord = attendanceMap[selectedDate];

  useEffect(() => {
    setStatus(selectedRecord?.status || "present");
    setNotes(selectedRecord?.notes || "");
  }, [selectedDate, selectedRecord]);

  async function saveAttendance(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await employeeService.saveAttendance({
        employee_id: employee.id,
        attendance_date: selectedDate,
        status,
        notes: notes.trim() || null,
      });

      await load();
      setSuccess("Attendance saved successfully.");
      setActiveModal(null);
    } catch (err) {
      setError(err?.message || "Unable to save attendance.");
    } finally {
      setBusy(false);
    }
  }

  async function saveLeave(event) {
    event.preventDefault();

    if (leaveEnd < leaveStart) {
      setError("Leave end date cannot be before start date.");
      return;
    }

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const start = new Date(`${leaveStart}T00:00:00`);
      const end = new Date(`${leaveEnd}T00:00:00`);
      const days = Math.round((end - start) / 86400000) + 1;

      await employeeService.saveLeave({
        employee_id: employee.id,
        leave_type: leaveType,
        start_date: leaveStart,
        end_date: leaveEnd,
        days,
        reason: reason.trim(),
        status: "approved",
      });

      setReason("");
      await load();
      setSuccess("Leave saved successfully.");
      setActiveModal(null);
    } catch (err) {
      setError(err?.message || "Unable to save leave.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3.5 pb-12">
      {/* FEEDBACK */}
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
            aria-label={amritStaticT("Dismiss message")}
            className="text-emerald-600 hover:text-emerald-800"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* 2-COLUMN SPLIT WORKSPACE (MATCHING SALARY HISTORY LAYOUT) */}
      <div className="grid grid-cols-1 items-start gap-3.5 lg:grid-cols-[330px_1fr] lg:gap-4">
        {/* LEFT COLUMN: LIGHT GREY SUMMARY CARD + STATEMENT */}
        <aside className="space-y-3">
          {/* Light Grey Hero Card */}
          <section className="rounded-2xl border border-slate-200/90 bg-slate-100/90 p-4 text-slate-900 shadow-2xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Present Days · {getMonthName(month)}
                </p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums tracking-tight text-slate-900">
                  {counts.present}{" "}
                  <span className="text-sm font-semibold text-slate-400">
                    / {totalMonthDays}{" " + amritStaticT("days")}</span>
                </p>
              </div>

              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-2xs ring-1 ring-slate-200/80">
                <CalendarDays size={16} />
              </span>
            </div>

            {/* Marking Progress Bar */}
            <div className="mt-3.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500">
                  {markedDays} marked · {notMarked} unmarked
                </span>
                <span className="font-bold tabular-nums text-indigo-600">
                  {markedPercent}%
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white ring-1 ring-inset ring-slate-200/70">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all"
                  style={{ width: `${markedPercent}%` }}
                />
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-slate-200/80 pt-3">
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setActiveModal("attendance");
                }}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
              >
                <ClipboardCheck size={14} />
                <span>Mark Day</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setError("");
                  setActiveModal("leave");
                }}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
              >
                <CalendarPlus size={14} className="text-indigo-600" />
                <span>Add Leave</span>
              </button>
            </div>
          </section>

          {/* Compact Attendance Statement Card */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
            <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Monthly Breakdown")}</h3>
              <span className="text-[11px] font-semibold text-slate-400">
                {month}
              </span>
            </div>

            <dl className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-1.5 text-slate-500">
                  <CheckCircle2 size={13} className="text-emerald-500" />
                  <span>Present</span>
                </dt>
                <dd className="font-bold tabular-nums text-emerald-600">
                  {counts.present}
                </dd>
              </div>

              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-1.5 text-slate-500">
                  <XCircle size={13} className="text-rose-500" />
                  <span>Absent</span>
                </dt>
                <dd className="font-bold tabular-nums text-rose-600">
                  {counts.absent}
                </dd>
              </div>

              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-1.5 text-slate-500">
                  <Clock3 size={13} className="text-orange-500" />
                  <span>Half Day</span>
                </dt>
                <dd className="font-bold tabular-nums text-orange-600">
                  {counts.half_day}
                </dd>
              </div>

              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-1.5 text-slate-500">
                  <CalendarOff size={13} className="text-amber-500" />
                  <span>Approved Leave</span>
                </dt>
                <dd className="font-bold tabular-nums text-amber-600">
                  {counts.leave}
                </dd>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-[#faf8f5] px-2.5 py-2 font-bold">
                <dt className="text-slate-700">Weekly Off & Holidays</dt>
                <dd className="tabular-nums text-indigo-600">
                  {counts.weekly_off + counts.holiday}
                </dd>
              </div>
            </dl>
          </section>
        </aside>

        {/* RIGHT COLUMN: INTERACTIVE MONTHLY CALENDAR */}
        <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
          {/* Calendar Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 px-3.5 py-3 sm:px-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {getMonthName(month)}
              </h3>
              <p className="text-[11px] text-slate-500">
                Tap any date cell to mark or update status
              </p>
            </div>

            <input
              type="month"
              aria-label={amritStaticT("Select month")}
              value={month}
              onChange={(event) => onMonthChange?.(event.target.value)}
              className="h-8 rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-2.5 text-xs font-semibold text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10"
            />
          </div>

          <div className="p-3 sm:p-4">
            {/* Colour Legend */}
            <div className="-mx-1 mb-3 flex gap-x-3 overflow-x-auto px-1 pb-1 text-[10px] font-medium text-slate-600 [scrollbar-width:none] sm:mb-3.5 sm:flex-wrap sm:gap-x-4 sm:gap-y-1.5 sm:overflow-visible sm:text-xs [&::-webkit-scrollbar]:hidden">
              {LEGEND.map(([label, color]) => (
                <span
                  key={label}
                  className="inline-flex shrink-0 items-center gap-1.5"
                >
                  <span className={`size-2 rounded-full ${color}`} />
                  {label}
                </span>
              ))}
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="py-1 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:py-1.5 sm:text-[11px]"
                >
                  {day}
                </div>
              ))}

              {calendarDays.map((date, index) => {
                if (!date) {
                  return <div key={`empty-${index}`} />;
                }

                const dayNumber = Number(date.slice(-2));
                const selected = selectedDate === date;
                const isToday = date === localToday();
                const dayStatus = getDayStatus(date);

                return (
                  <button
                    key={date}
                    type="button"
                    onClick={() => {
                      setSelectedDate(date);
                      setError("");
                      setActiveModal("attendance");
                    }}
                    aria-label={`${date}, ${dayStatus.replaceAll("_", " ")}`}
                    aria-pressed={selected}
                    className={`relative flex min-h-[44px] flex-col items-center justify-center rounded-xl border text-xs transition sm:min-h-[64px] sm:text-sm ${
                      DAY_STYLES[dayStatus] || DAY_STYLES.not_marked
                    } ${
                      selected
                        ? "z-10 ring-2 ring-indigo-600 ring-offset-1"
                        : ""
                    }`}
                  >
                    <span className="font-bold tabular-nums">{dayNumber}</span>

                    <span className="mt-0.5 hidden text-[10px] font-semibold capitalize sm:block">
                      {dayStatus === "not_marked"
                        ? "—"
                        : dayStatus.replaceAll("_", " ")}
                    </span>

                    {isToday && (
                      <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-indigo-600" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Date Inspector Bar */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-[#faf8f5] px-3 py-2.5 sm:mt-4">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500">{amritStaticT("Selected:")}</span>
                <strong className="font-bold text-slate-900">
                  {formatDate(selectedDate)}
                </strong>
                {selectedRecord?.notes && (
                  <span className="hidden truncate text-[11px] text-slate-400 sm:inline">
                    · {selectedRecord.notes}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold capitalize text-indigo-600 ring-1 ring-inset ring-indigo-200/60">
                  {getDayStatus(selectedDate).replaceAll("_", " ")}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setActiveModal("attendance");
                  }}
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >{amritStaticT("Edit")}</button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ACTION MODALS */}
      {activeModal && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center overflow-y-auto bg-[#161822]/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busy) {
              setActiveModal(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="attendance-action-title"
            className="max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl border border-slate-200/80 bg-[#faf8f5] shadow-2xl sm:max-w-lg sm:rounded-2xl"
          >
            {/* Dark Slate Modal Header */}
            <header className="sticky top-0 z-10 flex items-center justify-between bg-[#161822] px-4 py-3 text-white sm:px-5">
              <div className="flex items-center gap-2">
                <Sparkles size={15} className="text-amber-400" />
                <div>
                  <h3
                    id="attendance-action-title"
                    className="text-xs font-bold uppercase tracking-wider sm:text-sm"
                  >
                    {activeModal === "attendance"
                      ? amritStaticT("Mark Attendance")
                      : amritStaticT("Add Employee Leave")}
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    {activeModal === "attendance"
                      ? "Update daily attendance status"
                      : "Record leave type, reason and dates"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => !busy && setActiveModal(null)}
                disabled={busy}
                aria-label={amritStaticT("Close")}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-white/20 disabled:opacity-50"
              >
                <X size={15} />
              </button>
            </header>

            <div className="p-4">
              {activeModal === "attendance" ? (
                <form onSubmit={saveAttendance} className="space-y-3.5">
                  <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                    <label className="block">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Selected Date
                      </span>
                      <input
                        required
                        type="date"
                        value={selectedDate}
                        onChange={(event) =>
                          setSelectedDate(event.target.value)
                        }
                        className={inputClass}
                      />
                    </label>

                    <div>
                      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Attendance Status
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {ATTENDANCE_OPTIONS.map(([value, label]) => (
                          <button
                            key={value}
                            type="button"
                            onClick={() => setStatus(value)}
                            className={`h-8 rounded-xl border px-3 text-xs font-semibold transition ${
                              status === value
                                ? "border-indigo-600 bg-indigo-600 text-white shadow-2xs"
                                : "border-slate-200/90 bg-[#faf8f5]/70 text-slate-700 hover:border-indigo-300"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="block">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Notes (Optional)")}</span>
                      <input
                        value={notes}
                        onChange={(event) => setNotes(event.target.value)}
                        placeholder={amritStaticT("Late arrival, shift note...")}
                        className={inputClass}
                      />
                    </label>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setActiveModal(null)}
                      className="h-9 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >{amritStaticT("Cancel")}</button>

                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {busy && <Loader2 size={14} className="animate-spin" />}
                      <span>
                        {selectedRecord
                          ? amritStaticT("Update Attendance")
                          : amritStaticT("Save Attendance")}
                      </span>
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={saveLeave} className="space-y-3.5">
                  <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:grid-cols-2">
                    <label className="block">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Leave Type
                      </span>
                      <select
                        value={leaveType}
                        onChange={(event) => setLeaveType(event.target.value)}
                        className={inputClass}
                      >
                        <option value="casual">Casual Leave</option>
                        <option value="sick">Sick Leave</option>
                        <option value="unpaid">Unpaid Leave</option>
                        <option value="other">{amritStaticT("Other")}</option>
                      </select>
                    </label>

                    <label className="block">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Reason")}</span>
                      <input
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        placeholder={amritStaticT("Leave reason")}
                        className={inputClass}
                      />
                    </label>

                    <label className="block">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("From")}</span>
                      <input
                        required
                        type="date"
                        value={leaveStart}
                        onChange={(event) => setLeaveStart(event.target.value)}
                        className={inputClass}
                      />
                    </label>

                    <label className="block">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("To")}</span>
                      <input
                        required
                        type="date"
                        min={leaveStart}
                        value={leaveEnd}
                        onChange={(event) => setLeaveEnd(event.target.value)}
                        className={inputClass}
                      />
                    </label>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setActiveModal(null)}
                      className="h-9 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >{amritStaticT("Cancel")}</button>

                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {busy ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Plus size={14} />
                      )}
                      <span>{amritStaticT("Save Leave")}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
